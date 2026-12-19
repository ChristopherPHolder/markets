import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { MarketsApi } from "../shared/api";
import { NotFound } from "../shared/domain";
import { AuthenticationLive, AuthLive } from "./auth/live";
import { DatabaseLive } from "@markets/platform/db";
import { contactEmail, listingMessageEmail } from "./emails";
import { Mailer, type MailEnv, requestOrigin } from "@markets/platform/mailer";
import { Media, type MediaEnv } from "./media";
import { PanelLive } from "./panel";
import { SellerListingsRepo } from "./repos/seller-listings";
import { AccountsRepo } from "./repos/accounts";
import { InboxRepo, whatsappUrl } from "./repos/inbox";
import { ListingsRepo } from "./repos/listings";
import { MessagesRepo } from "./repos/messages";
import { PostsRepo } from "./repos/posts";
import { UsersRepo } from "./repos/users";

const orNotFound =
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

const SystemLive = HttpApiBuilder.group(MarketsApi, "system", (handlers) =>
  handlers.handle("health", () =>
    Effect.sync(() => ({ status: "ok" as const, timestamp: new Date().toISOString() })),
  ),
);

const ListingsLive = HttpApiBuilder.group(MarketsApi, "listings", (handlers) =>
  Effect.gen(function* () {
    const listings = yield* ListingsRepo;
    const inbox = yield* InboxRepo;
    const mailer = yield* Mailer;
    const notFound = () => new NotFound({ message: "Publicación no encontrada" });
    return handlers
      .handle("search", ({ query }) => listings.search(query).pipe(Effect.orDie))
      .handle("facets", () => listings.facets().pipe(Effect.orDie))
      .handle("bySlugs", ({ query }) =>
        listings.bySlugs((query.slugs ?? "").split(",")).pipe(Effect.orDie),
      )
      .handle("get", ({ params }) =>
        listings.findBySlug(params.slug).pipe(
          orNotFound("Publicación no encontrada"),
          Effect.tap((listing) => listings.recordView(listing.id).pipe(Effect.ignore)),
        ),
      )
      .handle("related", ({ params }) =>
        listings.findBySlug(params.slug).pipe(
          orNotFound("Publicación no encontrada"),
          Effect.flatMap((listing) => listings.related(listing)),
          Effect.orDie,
        ),
      )
      .handle("message", ({ params, payload }) =>
        Effect.gen(function* () {
          const target = yield* inbox.sellerContact(params.slug).pipe(Effect.orDie);
          if (Option.isNone(target)) return yield* Effect.fail(notFound());
          yield* inbox.send(target.value, payload).pipe(Effect.orDie);
          const { email, sellerName, title, slug } = target.value;
          if (email) {
            const origin = yield* requestOrigin;
            yield* mailer.send(
              listingMessageEmail(
                { name: sellerName, email },
                { title, url: `${origin}/clasificado/${slug}` },
                payload,
                `${origin}/panel/mensajes`,
              ),
            );
          }
        }),
      )
      .handle("whatsapp", ({ params }) =>
        Effect.gen(function* () {
          const target = yield* inbox.sellerContact(params.slug).pipe(Effect.orDie);
          if (Option.isNone(target) || !target.value.whatsapp || !target.value.phone) {
            return yield* Effect.fail(new NotFound({ message: "El vendedor no tiene WhatsApp" }));
          }
          return {
            url: whatsappUrl(
              target.value.phone,
              `Hola, me interesa tu publicación "${target.value.title}" en Mexico Marino.`,
            ),
          };
        }),
      );
  }),
);

const UsersLive = HttpApiBuilder.group(MarketsApi, "users", (handlers) =>
  Effect.gen(function* () {
    const users = yield* UsersRepo;
    return handlers
      .handle("list", ({ query }) =>
        users
          .list({
            type: query.type,
            featured: query.featured === undefined ? undefined : query.featured === "true",
          })
          .pipe(Effect.orDie),
      )
      .handle("get", ({ params }) =>
        users.findBySlug(params.slug).pipe(orNotFound("Usuario no encontrado")),
      );
  }),
);

const PostsLive = HttpApiBuilder.group(MarketsApi, "posts", (handlers) =>
  Effect.gen(function* () {
    const posts = yield* PostsRepo;
    return handlers
      .handle("list", ({ query }) => posts.list(query).pipe(Effect.orDie))
      .handle("get", ({ params }) =>
        posts.findBySlug(params.slug).pipe(orNotFound("Artículo no encontrado")),
      );
  }),
);

const ContactLive = HttpApiBuilder.group(MarketsApi, "contact", (handlers) =>
  Effect.gen(function* () {
    const messages = yield* MessagesRepo;
    const mailer = yield* Mailer;
    return handlers.handle("send", ({ payload }) =>
      Effect.gen(function* () {
        yield* messages.createContact(payload).pipe(Effect.orDie);
        if (mailer.contactAddress) yield* mailer.send(contactEmail(mailer.contactAddress, payload));
      }),
    );
  }),
);

const ReposLive = Layer.mergeAll(
  ListingsRepo.layer,
  UsersRepo.layer,
  PostsRepo.layer,
  InboxRepo.layer,
  MessagesRepo.layer,
  AccountsRepo.layer,
  SellerListingsRepo.layer,
);

const makeHandler = (env: Env) =>
  HttpRouter.toWebHandler(
    HttpApiBuilder.layer(MarketsApi).pipe(
      Layer.provide([
        SystemLive,
        ListingsLive,
        UsersLive,
        PostsLive,
        ContactLive,
        AuthLive,
        PanelLive,
      ]),
      Layer.provide(AuthenticationLive),
      Layer.provide(ReposLive),
      Layer.provide([
        DatabaseLive(env.DB),
        Media.layer((env as Env & MediaEnv).MEDIA),
        Mailer.layer(env as Env & MailEnv, "Mexico Marino"),
      ]),
      Layer.provide(HttpServer.layerServices),
    ),
    { disableLogger: true },
  ).handler;

// Bindings are stable for the lifetime of an isolate, so build the handler once per `env`.
const handlers = new WeakMap<Env, ReturnType<typeof makeHandler>>();

/** Handle an `/api/*` request with the Effect HttpApi. */
export function handleApi(request: Request, env: Env): Promise<Response> {
  let handler = handlers.get(env);
  if (!handler) {
    handler = makeHandler(env);
    handlers.set(env, handler);
  }
  return handler(request);
}
