import { sessionId } from "@markets/platform/crypto";
import { Mailer, requestOrigin } from "@markets/platform/mailer";
import { Effect, Option } from "effect";
import { HttpServerRequest } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { CurrentUser, sessionCookie, TooManyAttempts } from "../shared/account";
import { EquineApi } from "../shared/api";
import {
  MAX_COMPARE,
  MAX_MESSAGES_PER_EMAIL,
  MAX_MESSAGES_PER_IP,
  RATE_WINDOW_MINUTES,
  type SavedSearch,
} from "../shared/buyers";
import type { ListingQuery } from "../shared/domain";
import { InvalidInput, NotFound } from "../shared/domain";
import { messageEmail, replyToGuestEmail } from "./emails";
import { AccountsRepo } from "./repos/accounts";
import { BuyersRepo, bestResult, parseSavedQuery } from "./repos/buyers";
import { ListingsRepo } from "./repos/listings";

const promise = <A>(f: () => Promise<A>) => Effect.promise(f);

/** The visitor's IP address, as Cloudflare gives it. */
const clientIp = Effect.map(
  HttpServerRequest.HttpServerRequest,
  (request) => request.headers["cf-connecting-ip"] ?? "unknown",
);

/** "12,40,7" → [12, 40, 7]: whole numbers only, no repeats, at most MAX_COMPARE. */
export const compareIds = (ids: string): ReadonlyArray<number> =>
  [...new Set(ids.split(",").map((id) => Number(id.trim())))]
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, MAX_COMPARE);

const THREAD = "Conversation not found";
const SEARCH = "Saved search not found";

/** Where a conversation lives on the site. The emails link to the English pages. */
const threadUrl = (origin: string, id: number) => `${origin}/en/account/messages/${id}`;

/** Horses side by side: each listing with the record of its horse in the seller's store. */
export const compare = Effect.fn("compare")(function* (ids: string) {
  const listings = yield* ListingsRepo;
  const buyers = yield* BuyersRepo;
  const found = yield* listings.byIds(compareIds(ids));
  const records = yield* buyers.records(
    found.flatMap((f) => (f.horseId === null || f.horseId === undefined ? [] : [f.horseId])),
  );
  return found.map(({ listing, horseId }) => {
    const results =
      (horseId === null || horseId === undefined ? undefined : records.get(horseId)) ?? [];
    return { ...listing, resultCount: results.length, bestResult: bestResult(results) };
  });
});

/** Enquiries and the browser's watchlist: for everyone, signed in or not. */
export const BuyersLive = HttpApiBuilder.group(EquineApi, "buyers", (handlers) =>
  Effect.gen(function* () {
    const buyers = yield* BuyersRepo;
    const accounts = yield* AccountsRepo;
    const mailer = yield* Mailer;

    /** The signed-in user of this public endpoint, if there is one. */
    const optionalUser = Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest;
      const token = request.cookies[sessionCookie.key];
      if (!token) return null;
      const user = yield* accounts.userForSession(yield* promise(() => sessionId(token)));
      return Option.getOrNull(user);
    });

    return handlers
      .handle("enquire", ({ payload }) =>
        Effect.gen(function* () {
          // A bot filled in the field people never see: tell it the message went, and drop it.
          if (payload.website?.trim()) return { demo: false, threadId: null };

          const user = yield* optionalUser;
          // Signed-in buyers write as their account, whatever the form says.
          const email = user ? user.account.email : payload.email.trim();
          const ip = yield* clientIp;
          const keys = [
            `ip:${yield* promise(() => sessionId(ip))}`,
            `email:${email.toLowerCase()}`,
          ];
          const [byIp, byEmail] = yield* Effect.all(keys.map(buyers.recentMessages));
          if (byIp! >= MAX_MESSAGES_PER_IP || byEmail! >= MAX_MESSAGES_PER_EMAIL) {
            return yield* new TooManyAttempts({
              message: `Too many messages. Try again in ${RATE_WINDOW_MINUTES} minutes.`,
            });
          }

          const found = yield* buyers.subject(payload.kind, payload.slug, payload.parent);
          if (Option.isNone(found)) return yield* new NotFound({ message: "Not found" });
          const subject = found.value;
          if (user && subject.sellerId === user.id) {
            return yield* new InvalidInput({ message: "You can't send an enquiry to yourself" });
          }

          yield* buyers.recordMessage(keys);
          const id = yield* buyers.enquire(
            subject,
            { id: user?.id ?? null, name: payload.name, email, phone: payload.phone },
            payload.message,
          );
          // Demo sellers are fictional; real ones hear about it by email when email is set up.
          if (!subject.demo && subject.sellerEmail) {
            yield* mailer.send(
              messageEmail({
                to: { name: subject.sellerName, email: subject.sellerEmail },
                from: payload.name.trim(),
                subject: subject.title,
                message: payload.message.trim(),
                threadUrl: threadUrl(yield* requestOrigin, id),
                firstMessage: true,
              }),
            );
          }
          return { demo: subject.demo, threadId: user ? id : null };
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("watchlist", ({ payload }) => buyers.resolve(payload.items).pipe(Effect.orDie));
  }),
);

/** A signed-in user's messages, watchlist and saved searches. */
export const BuyerLive = HttpApiBuilder.group(EquineApi, "buyer", (handlers) =>
  Effect.gen(function* () {
    const buyers = yield* BuyersRepo;
    const listings = yield* ListingsRepo;
    const mailer = yield* Mailer;
    const me = Effect.gen(function* () {
      return yield* CurrentUser;
    });
    const notFound = (message: string) => Effect.fail(new NotFound({ message }));

    const withCounts = Effect.fn("withCounts")(function* (row: {
      readonly id: number;
      readonly category: SavedSearch["category"];
      readonly name: string;
      readonly query: string;
      readonly createdAt: string;
      readonly lastSeenAt: string;
    }) {
      const parsed = parseSavedQuery(row.category, row.query);
      const query: ListingQuery = Option.match(parsed, {
        onNone: () => ({ category: row.category }),
        onSome: (p) => p.query,
      });
      const counts = yield* listings.countWithNew(query, row.lastSeenAt);
      return { ...row, ...counts } satisfies SavedSearch;
    });

    const thread = (userId: string, id: number) =>
      buyers
        .thread(userId, id)
        .pipe(
          Effect.orDie,
          Effect.flatMap(Option.match({ onNone: () => notFound(THREAD), onSome: Effect.succeed })),
        );

    return handlers
      .handle("inbox", () =>
        me.pipe(
          Effect.flatMap((u) => buyers.inbox(u.id)),
          Effect.orDie,
        ),
      )
      .handle("unread", () =>
        me.pipe(
          Effect.flatMap((u) => buyers.unread(u.id)),
          Effect.orDie,
        ),
      )
      .handle("thread", ({ params }) => me.pipe(Effect.flatMap((u) => thread(u.id, params.id))))
      .handle("reply", ({ params, payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          const sent = yield* buyers.reply(u.id, params.id, payload.message).pipe(Effect.orDie);
          if (Option.isNone(sent)) return yield* notFound(THREAD);
          const who = Option.getOrNull(yield* buyers.contacts(params.id).pipe(Effect.orDie));
          if (who && !who.demo) {
            const origin = yield* requestOrigin;
            const message = payload.message.trim();
            if (sent.value.role === "buyer" && who.sellerEmail) {
              yield* mailer.send(
                messageEmail({
                  to: { name: who.sellerName ?? "", email: who.sellerEmail },
                  from: who.buyerName,
                  subject: who.subjectTitle,
                  message,
                  threadUrl: threadUrl(origin, params.id),
                  firstMessage: false,
                }),
              );
            } else if (sent.value.role === "seller") {
              const to = { name: who.buyerName, email: who.buyerEmail };
              const seller = who.sellerName ?? "";
              yield* mailer.send(
                who.buyerId
                  ? messageEmail({
                      to,
                      from: seller,
                      subject: who.subjectTitle,
                      message,
                      threadUrl: threadUrl(origin, params.id),
                      firstMessage: false,
                    })
                  : replyToGuestEmail({
                      to,
                      seller,
                      subject: who.subjectTitle,
                      message,
                      subjectUrl: `${origin}/en/${who.subjectPath}`,
                    }),
              );
            }
          }
          return yield* thread(u.id, params.id);
        }),
      )
      .handle("watchlist", () =>
        me.pipe(
          Effect.flatMap((u) => buyers.watchlist(u.id)),
          Effect.orDie,
        ),
      )
      .handle("watch", ({ payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          const result = yield* buyers.watch(u.id, payload).pipe(Effect.orDie);
          if (result === "missing") return yield* notFound("Not found");
          if (result === "full") {
            return yield* new InvalidInput({ message: "Your watchlist is full" });
          }
        }),
      )
      .handle("unwatch", ({ payload }) =>
        me.pipe(
          Effect.flatMap((u) => buyers.unwatch(u.id, payload)),
          Effect.orDie,
        ),
      )
      .handle("mergeWatchlist", ({ payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          yield* buyers.mergeWatchlist(u.id, payload.items);
          return yield* buyers.watchlist(u.id);
        }).pipe(Effect.orDie),
      )
      .handle("searches", () =>
        Effect.gen(function* () {
          const u = yield* me;
          const rows = yield* buyers.searches(u.id);
          return yield* Effect.forEach(rows, withCounts, { concurrency: "unbounded" });
        }).pipe(Effect.orDie),
      )
      .handle("saveSearch", ({ payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          const parsed = parseSavedQuery(payload.category, payload.query);
          if (Option.isNone(parsed)) {
            return yield* new InvalidInput({ message: "This search can't be saved" });
          }
          const row = yield* buyers
            .saveSearch(u.id, payload, parsed.value.normalized)
            .pipe(Effect.orDie);
          if (Option.isNone(row)) {
            return yield* new InvalidInput({ message: "You have saved too many searches" });
          }
          return yield* withCounts(row.value).pipe(Effect.orDie);
        }),
      )
      .handle("renameSearch", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) => buyers.renameSearch(u.id, params.id, payload.name)),
          Effect.orDie,
          Effect.flatMap((ok) => (ok ? Effect.void : notFound(SEARCH))),
        ),
      )
      .handle("seenSearch", ({ params }) =>
        me.pipe(
          Effect.flatMap((u) => buyers.seenSearch(u.id, params.id)),
          Effect.orDie,
          Effect.flatMap((ok) => (ok ? Effect.void : notFound(SEARCH))),
        ),
      )
      .handle("deleteSearch", ({ params }) =>
        me.pipe(
          Effect.flatMap((u) => buyers.deleteSearch(u.id, params.id)),
          Effect.orDie,
          Effect.flatMap((ok) => (ok ? Effect.void : notFound(SEARCH))),
        ),
      );
  }),
);
