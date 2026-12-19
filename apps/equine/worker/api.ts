import { DatabaseLive } from "@markets/platform/db";
import { Mailer, type MailEnv } from "@markets/platform/mailer";
import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { UPLOADS_PATH } from "../shared/account";
import { EquineApi } from "../shared/api";
import { InvalidInput, NotFound, type QuoteRequest } from "../shared/domain";
import { MAX_LINES } from "../shared/village";
import { AccountLive, AuthenticationLive, AuthLive, crossSite, handleUpload } from "./account";
import { BuyerLive, BuyersLive, compare } from "./buyers";
import { BuyersRepo } from "./repos/buyers";
import { orderNumber, priceBag } from "./pricing";
import { AccountsRepo } from "./repos/accounts";
import { ListingsRepo } from "./repos/listings";
import { SellersRepo } from "./repos/sellers";
import { VillageRepo } from "./repos/village";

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

const SystemLive = HttpApiBuilder.group(EquineApi, "system", (handlers) =>
  handlers.handle("health", () =>
    Effect.sync(() => ({ status: "ok" as const, timestamp: new Date().toISOString() })),
  ),
);

const ListingsLive = HttpApiBuilder.group(EquineApi, "listings", (handlers) =>
  Effect.gen(function* () {
    const listings = yield* ListingsRepo;
    const buyers = yield* BuyersRepo;
    return handlers
      .handle("search", ({ query }) => listings.search(query).pipe(Effect.orDie))
      .handle("facets", () => listings.facets().pipe(Effect.orDie))
      .handle("compare", ({ query }) =>
        compare(query.ids).pipe(
          Effect.provideService(ListingsRepo, listings),
          Effect.provideService(BuyersRepo, buyers),
          Effect.orDie,
        ),
      )
      .handle("get", ({ params }) =>
        listings.findBySlug(params.slug).pipe(
          orNotFound("Listing not found"),
          Effect.tap((listing) => listings.recordView(listing.id).pipe(Effect.ignore)),
        ),
      )
      .handle("related", ({ params }) =>
        listings.findBySlug(params.slug).pipe(
          orNotFound("Listing not found"),
          Effect.flatMap((listing) => listings.related(listing).pipe(Effect.orDie)),
        ),
      );
  }),
);

const SellersLive = HttpApiBuilder.group(EquineApi, "sellers", (handlers) =>
  Effect.gen(function* () {
    const sellers = yield* SellersRepo;
    const store = (slug: string) => sellers.findStore(slug).pipe(orNotFound("Seller not found"));
    return handlers
      .handle("list", ({ query }) => sellers.list(query).pipe(Effect.orDie))
      .handle("stallions", () => sellers.stallions().pipe(Effect.orDie))
      .handle("get", ({ params }) => store(params.slug).pipe(Effect.map((found) => found.store)))
      .handle("horses", ({ params }) =>
        store(params.slug).pipe(Effect.flatMap((s) => sellers.horses(s.id).pipe(Effect.orDie))),
      )
      .handle("horse", ({ params }) =>
        store(params.slug).pipe(
          Effect.flatMap((s) => sellers.horse(s, params.horse).pipe(orNotFound("Horse not found"))),
        ),
      )
      .handle("results", ({ params }) =>
        store(params.slug).pipe(Effect.flatMap((s) => sellers.results(s.id).pipe(Effect.orDie))),
      )
      .handle("posts", ({ params }) =>
        store(params.slug).pipe(Effect.flatMap((s) => sellers.posts(s.id).pipe(Effect.orDie))),
      )
      .handle("post", ({ params }) =>
        store(params.slug).pipe(
          Effect.flatMap((s) => sellers.post(s, params.post).pipe(orNotFound("Post not found"))),
        ),
      );
  }),
);

const VillageLive = HttpApiBuilder.group(EquineApi, "village", (handlers) =>
  Effect.gen(function* () {
    const village = yield* VillageRepo;

    /** Prices a bag from the database's prices. */
    const quote = Effect.fn("quote")(function* (request: QuoteRequest) {
      if (request.lines.length === 0 || request.lines.length > MAX_LINES) {
        return yield* new InvalidInput({ message: `A bag holds 1 to ${MAX_LINES} lines` });
      }
      const products = yield* village.forBag(request.lines).pipe(Effect.orDie);
      return priceBag(request.lines, products, request.delivery, request.country, new Date());
    });

    return handlers
      .handle("overview", () => village.overview().pipe(Effect.orDie))
      .handle("shop", ({ params }) =>
        village.findShop(params.slug).pipe(orNotFound("Stand not found")),
      )
      .handle("products", ({ query }) => village.products(query).pipe(Effect.orDie))
      .handle("product", ({ params }) =>
        village.product(params.slug, params.product).pipe(orNotFound("Product not found")),
      )
      .handle("quote", ({ payload }) => quote(payload))
      .handle("order", ({ payload }) =>
        quote(payload).pipe(
          Effect.flatMap((priced) =>
            priced.ok
              ? Effect.succeed({
                  ...priced,
                  number: orderNumber(),
                  payment: payload.payment,
                  placedAt: new Date().toISOString(),
                })
              : Effect.fail(new InvalidInput({ message: "Some of the bag can't be bought" })),
          ),
        ),
      );
  }),
);

const makeHandler = (env: Env) =>
  HttpRouter.toWebHandler(
    HttpApiBuilder.layer(EquineApi).pipe(
      Layer.provide([
        SystemLive,
        ListingsLive,
        SellersLive,
        VillageLive,
        AuthLive,
        AccountLive,
        BuyersLive,
        BuyerLive,
      ]),
      Layer.provide(AuthenticationLive),
      Layer.provide([
        ListingsRepo.layer,
        SellersRepo.layer,
        VillageRepo.layer,
        AccountsRepo.layer,
        BuyersRepo.layer,
        // Password resets and enquiry notifications (see "Email" in the README).
        Mailer.layer(env as Env & MailEnv, "Equine"),
      ]),
      Layer.provide(DatabaseLive(env.DB)),
      Layer.provide(HttpServer.layerServices),
    ),
    { disableLogger: true },
  ).handler;

// Bindings are stable for the lifetime of an isolate, so build the handler once per `env`.
const handlers = new WeakMap<Env, ReturnType<typeof makeHandler>>();

/** Handle an `/api/*` request with the Effect HttpApi. */
export async function handleApi(request: Request, env: Env): Promise<Response> {
  if (crossSite(request)) return new Response("Cross-site request refused", { status: 403 });
  const { pathname } = new URL(request.url);
  if (request.method === "GET" && pathname.startsWith(UPLOADS_PATH)) {
    return handleUpload(pathname.slice(UPLOADS_PATH.length), env.DB);
  }
  let handler = handlers.get(env);
  if (!handler) {
    handler = makeHandler(env);
    handlers.set(env, handler);
  }
  return handler(request);
}
