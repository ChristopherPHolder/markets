import { hashPassword, newSessionToken, sessionId, verifyPassword } from "@markets/platform/crypto";
import { sniffImage } from "@markets/platform/images";
import { Mailer, requestOrigin } from "@markets/platform/mailer";
import { Effect, Layer, Option, Redacted } from "effect";
import { HttpServerRequest } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import {
  Authentication,
  CurrentUser,
  MAX_UPLOAD_BYTES,
  ResetLinkInvalid,
  sessionCookie,
  TooManyAttempts,
  UPLOADS_PATH,
  WrongPassword,
} from "../shared/account";
import { EquineApi } from "../shared/api";
import { Conflict, InvalidInput, NotFound, Unauthorized } from "../shared/domain";
import { loadMessages } from "../src/app/i18n/load";
import { passwordResetEmail } from "./emails";
import {
  AccountsRepo,
  ATTEMPT_WINDOW_MINUTES,
  MAX_FAILED_SIGN_INS,
  MAX_RESETS_PER_EMAIL,
  MAX_RESETS_PER_IP,
  SESSION_DAYS,
} from "./repos/accounts";

const cookieOptions = { path: "/", sameSite: "lax", httpOnly: true, secure: true } as const;

/** Checked when the email has no account, so a wrong email takes as long as a wrong password. */
const DUMMY_HASH =
  "pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

/** Most photos one seller can keep. */
const MAX_UPLOADS_PER_SELLER = 600;

const promise = <A>(f: () => Promise<A>) => Effect.promise(f);

const currentToken = Effect.map(
  HttpServerRequest.HttpServerRequest,
  (request) => request.cookies[sessionCookie.key],
);

export const AuthLive = HttpApiBuilder.group(EquineApi, "auth", (handlers) =>
  Effect.gen(function* () {
    const accounts = yield* AccountsRepo;
    const mailer = yield* Mailer;

    const startSession = Effect.fn("auth.startSession")(function* (userId: string) {
      const token = newSessionToken();
      yield* accounts.createSession(yield* promise(() => sessionId(token)), userId);
      yield* HttpApiBuilder.securitySetCookie(sessionCookie, token, {
        ...cookieOptions,
        maxAge: `${SESSION_DAYS} days`,
      });
    });

    return handlers
      .handle("signUp", ({ payload }) =>
        Effect.gen(function* () {
          const existing = yield* accounts.findByEmail(payload.email);
          if (Option.isSome(existing)) {
            return yield* new Conflict({ message: "An account with this email already exists" });
          }
          const user = yield* accounts.create({
            name: payload.name,
            email: payload.email,
            passwordHash: yield* promise(() => hashPassword(payload.password)),
          });
          yield* startSession(user.id);
          return user.account;
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("signIn", ({ payload }) =>
        Effect.gen(function* () {
          if ((yield* accounts.recentFailures(payload.email)) >= MAX_FAILED_SIGN_INS) {
            return yield* new TooManyAttempts({
              message: `Too many attempts. Try again in ${ATTEMPT_WINDOW_MINUTES} minutes.`,
            });
          }
          const found = yield* accounts.findByEmail(payload.email);
          const hash = Option.match(found, {
            onNone: () => DUMMY_HASH,
            onSome: (a) => a.passwordHash ?? DUMMY_HASH,
          });
          const valid = yield* promise(() => verifyPassword(payload.password, hash));
          if (!valid || Option.isNone(found) || !found.value.passwordHash) {
            yield* accounts.recordFailure(payload.email);
            return yield* new Unauthorized({ message: "Wrong email or password" });
          }
          yield* accounts.clearFailures(payload.email);
          yield* startSession(found.value.user.id);
          return found.value.user.account;
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("signOut", () =>
        Effect.gen(function* () {
          const token = yield* currentToken;
          if (token) yield* accounts.deleteSession(yield* promise(() => sessionId(token)));
          yield* HttpApiBuilder.securitySetCookie(sessionCookie, "", {
            ...cookieOptions,
            maxAge: 0,
          });
        }).pipe(Effect.orDie),
      )
      .handle("forgotPassword", ({ payload }) =>
        Effect.gen(function* () {
          const email = payload.email.trim().toLowerCase();
          // Cloudflare sets this on every request; without it (tests), only the email counts.
          const ip = (yield* HttpServerRequest.HttpServerRequest).headers["cf-connecting-ip"];
          const allowed = yield* accounts.allowResetRequest([
            { key: `email:${email}`, limit: MAX_RESETS_PER_EMAIL },
            ...(ip ? [{ key: `ip:${ip}`, limit: MAX_RESETS_PER_IP }] : []),
          ]);
          if (!allowed) {
            return yield* new TooManyAttempts({
              message: "Too many reset requests. Try again in an hour.",
            });
          }
          // The answer is the same whether or not the email has an account.
          const found = yield* accounts.findByEmail(email);
          if (Option.isNone(found) || !found.value.passwordHash) return;
          const { user } = found.value;
          const token = newSessionToken();
          yield* accounts.createPasswordReset(yield* promise(() => sessionId(token)), user.id);
          const link = `${yield* requestOrigin}/${payload.locale}/reset-password?token=${encodeURIComponent(token)}`;
          const messages = yield* promise(() => loadMessages(payload.locale));
          yield* mailer.send(
            passwordResetEmail(payload.locale, messages.account.resetEmail, user.account, link),
          );
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("resetPassword", ({ payload }) =>
        Effect.gen(function* () {
          const userId = yield* accounts.consumePasswordReset(
            yield* promise(() => sessionId(payload.token)),
          );
          if (Option.isNone(userId)) {
            return yield* new ResetLinkInvalid({
              message: "This link has expired or was already used. Ask for a new one.",
            });
          }
          const hash = yield* promise(() => hashPassword(payload.password));
          // Signs out every session, wherever it is, then signs in here.
          yield* accounts.setPassword(userId.value, hash, null);
          yield* startSession(userId.value);
          return (yield* accounts.sessionUser(userId.value)).pipe(Option.getOrThrow).account;
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("me", () =>
        Effect.gen(function* () {
          const token = yield* currentToken;
          if (!token) return null;
          const user = yield* accounts.userForSession(yield* promise(() => sessionId(token)));
          return Option.match(user, { onNone: () => null, onSome: (u) => u.account });
        }).pipe(Effect.orDie),
      );
  }),
);

/** Resolves the session cookie to the seller, for every endpoint behind `Authentication`. */
export const AuthenticationLive = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const accounts = yield* AccountsRepo;
    const unauthorized = new Unauthorized({ message: "Sign in to continue" });
    return {
      session: (httpEffect, { credential }) =>
        Effect.gen(function* () {
          const token = Redacted.value(credential);
          if (!token) return yield* unauthorized;
          const user = yield* accounts
            .userForSession(yield* promise(() => sessionId(token)))
            .pipe(Effect.orDie);
          if (Option.isNone(user)) return yield* unauthorized;
          return yield* Effect.provideService(httpEffect, CurrentUser, user.value);
        }),
    };
  }),
);

/** Fails with NotFound unless the change touched a row the seller owns. */
const owned =
  (message: string) =>
  <E, R>(effect: Effect.Effect<boolean, E, R>) =>
    effect.pipe(
      Effect.orDie,
      Effect.flatMap((ok) => (ok ? Effect.void : Effect.fail(new NotFound({ message })))),
    );

const found =
  (message: string) =>
  <A, E, R>(effect: Effect.Effect<Option.Option<A>, E, R>) =>
    effect.pipe(
      Effect.orDie,
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.fail(new NotFound({ message })),
          onSome: Effect.succeed,
        }),
      ),
    );

const LISTING = "Listing not found";
const HORSE = "Horse not found";
const POST = "Post not found";
const PRODUCT = "Product not found";

export const AccountLive = HttpApiBuilder.group(EquineApi, "account", (handlers) =>
  Effect.gen(function* () {
    const accounts = yield* AccountsRepo;
    const me = Effect.gen(function* () {
      return yield* CurrentUser;
    });

    const checkHorse = (userId: string, horseId: number | null) =>
      accounts.ownsHorse(userId, horseId).pipe(
        Effect.orDie,
        Effect.flatMap((ok) =>
          ok ? Effect.void : Effect.fail(new InvalidInput({ message: "Not one of your horses" })),
        ),
      );

    return handlers
      .handle("dashboard", () => me.pipe(Effect.flatMap(accounts.dashboard), Effect.orDie))
      .handle("changePassword", ({ payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          // Guessing the current password counts against the same lockout as signing in.
          if ((yield* accounts.recentFailures(u.account.email)) >= MAX_FAILED_SIGN_INS) {
            return yield* new TooManyAttempts({
              message: `Too many attempts. Try again in ${ATTEMPT_WINDOW_MINUTES} minutes.`,
            });
          }
          const hash = yield* accounts.passwordHash(u.id);
          const valid =
            hash !== null && (yield* promise(() => verifyPassword(payload.current, hash)));
          if (!valid) {
            yield* accounts.recordFailure(u.account.email);
            return yield* new WrongPassword({ message: "Your current password isn't right" });
          }
          const token = yield* currentToken;
          const keep = token ? yield* promise(() => sessionId(token)) : null;
          // Signs out every other session and keeps this one.
          yield* accounts.setPassword(u.id, yield* promise(() => hashPassword(payload.next)), keep);
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("listing", ({ params }) =>
        me.pipe(Effect.flatMap((u) => accounts.listing(u.id, params.id).pipe(found(LISTING)))),
      )
      .handle("createListing", ({ payload }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.createListing(u.id, payload)),
          Effect.orDie,
        ),
      )
      .handle("updateListing", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.updateListing(u.id, params.id, payload).pipe(found(LISTING)),
          ),
        ),
      )
      .handle("listingState", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.listingState(u.id, params.id, payload).pipe(owned(LISTING)),
          ),
        ),
      )
      .handle("deleteListing", ({ params }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.deleteListing(u.id, params.id).pipe(owned(LISTING))),
        ),
      )
      .handle("store", () =>
        me.pipe(
          Effect.flatMap((u) => accounts.store(u.id)),
          Effect.orDie,
        ),
      )
      .handle("updateStore", ({ payload }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.updateStore(u.id, payload)),
          Effect.orDie,
        ),
      )
      .handle("horse", ({ params }) =>
        me.pipe(Effect.flatMap((u) => accounts.horse(u.id, params.id).pipe(found(HORSE)))),
      )
      .handle("createHorse", ({ payload }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.createHorse(u.id, payload)),
          Effect.orDie,
        ),
      )
      .handle("updateHorse", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.updateHorse(u.id, params.id, payload).pipe(found(HORSE))),
        ),
      )
      .handle("horseState", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.horseState(u.id, params.id, payload.status).pipe(owned(HORSE)),
          ),
        ),
      )
      .handle("deleteHorse", ({ params }) =>
        me.pipe(Effect.flatMap((u) => accounts.deleteHorse(u.id, params.id).pipe(owned(HORSE)))),
      )
      .handle("post", ({ params }) =>
        me.pipe(Effect.flatMap((u) => accounts.post(u.id, params.id).pipe(found(POST)))),
      )
      .handle("createPost", ({ payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          yield* checkHorse(u.id, payload.horseId);
          return yield* accounts.createPost(u.id, payload).pipe(Effect.orDie);
        }),
      )
      .handle("updatePost", ({ params, payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          yield* checkHorse(u.id, payload.horseId);
          return yield* accounts.updatePost(u.id, params.id, payload).pipe(found(POST));
        }),
      )
      .handle("postState", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.postState(u.id, params.id, payload.status).pipe(owned(POST)),
          ),
        ),
      )
      .handle("deletePost", ({ params }) =>
        me.pipe(Effect.flatMap((u) => accounts.deletePost(u.id, params.id).pipe(owned(POST)))),
      )
      .handle("shop", () =>
        me.pipe(
          Effect.flatMap((u) => accounts.shop(u.id)),
          Effect.map(Option.getOrNull),
          Effect.orDie,
        ),
      )
      .handle("saveShop", ({ payload }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.saveShop(u.id, payload)),
          Effect.orDie,
        ),
      )
      .handle("deleteShop", () =>
        me.pipe(Effect.flatMap((u) => accounts.deleteShop(u.id).pipe(owned("Stand not found")))),
      )
      .handle("product", ({ params }) =>
        me.pipe(Effect.flatMap((u) => accounts.product(u.id, params.id).pipe(found(PRODUCT)))),
      )
      .handle("createProduct", ({ payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.createProduct(u.id, payload).pipe(found("Open your stand first")),
          ),
        ),
      )
      .handle("updateProduct", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.updateProduct(u.id, params.id, payload).pipe(found(PRODUCT)),
          ),
        ),
      )
      .handle("productState", ({ params, payload }) =>
        me.pipe(
          Effect.flatMap((u) =>
            accounts.productState(u.id, params.id, payload.status).pipe(owned(PRODUCT)),
          ),
        ),
      )
      .handle("deleteProduct", ({ params }) =>
        me.pipe(
          Effect.flatMap((u) => accounts.deleteProduct(u.id, params.id).pipe(owned(PRODUCT))),
        ),
      )
      .handle("upload", ({ payload }) =>
        Effect.gen(function* () {
          const u = yield* me;
          if (payload.byteLength === 0 || payload.byteLength > MAX_UPLOAD_BYTES) {
            return yield* new InvalidInput({ message: "Photos must be smaller than 600 KB" });
          }
          const image = sniffImage(payload);
          if (!image) {
            return yield* new InvalidInput({ message: "Upload a JPEG, PNG or WebP photo" });
          }
          if ((yield* accounts.uploadCount(u.id).pipe(Effect.orDie)) >= MAX_UPLOADS_PER_SELLER) {
            return yield* new InvalidInput({ message: "You have uploaded too many photos" });
          }
          const id = yield* accounts.saveUpload(u.id, payload, image.type).pipe(Effect.orDie);
          return { url: UPLOADS_PATH + id };
        }),
      );
  }),
);

/** `GET /api/uploads/<id>`: a seller's photo, straight from D1. Ids are never reused. */
export async function handleUpload(id: string, db: D1Database): Promise<Response> {
  if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) return new Response("Not found", { status: 404 });
  const row = await db
    .prepare("SELECT content_type, bytes FROM uploads WHERE id = ?")
    .bind(id)
    .first<{ content_type: string; bytes: ArrayBuffer | ArrayLike<number> }>();
  if (!row) return new Response("Not found", { status: 404 });
  const bytes =
    row.bytes instanceof ArrayBuffer ? new Uint8Array(row.bytes) : Uint8Array.from(row.bytes);
  return new Response(bytes, {
    headers: {
      "content-type": row.content_type,
      "content-length": String(bytes.byteLength),
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}

/**
 * Cross-site request forgery: a request that changes something must come from a page of this
 * site. Browsers send `Origin` with every POST, PUT and DELETE; anything else is refused.
 */
export function crossSite(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD" || request.method === "OPTIONS") {
    return false;
  }
  const origin = request.headers.get("origin");
  return origin !== new URL(request.url).origin;
}
