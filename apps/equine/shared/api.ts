import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import {
  Facets,
  Horse,
  HorseSummary,
  Listing,
  ListingPage,
  ListingQuery,
  ListingSummary,
  InvalidInput,
  NotFound,
  Order,
  OrderRequest,
  Post,
  Product,
  ProductPage,
  ProductQuery,
  Quote,
  QuoteRequest,
  Shop,
  Stallion,
  VillageOverview,
  PostSummary,
  SellerQuery,
  Store,
  StorePage,
  StoreResult,
} from "./domain";

/**
 * The API contract shared by the Worker (implementation) and the Angular app (typed client).
 * Add endpoints here first, then implement them in `worker/`.
 */
export const Health = Schema.Struct({
  status: Schema.Literal("ok"),
  timestamp: Schema.String,
});
export type Health = typeof Health.Type;

export class SystemApi extends HttpApiGroup.make("system").add(
  HttpApiEndpoint.get("health", "/health", { success: Health }),
) {}

export class ListingsApi extends HttpApiGroup.make("listings")
  .add(HttpApiEndpoint.get("search", "/listings", { query: ListingQuery, success: ListingPage }))
  .add(HttpApiEndpoint.get("facets", "/listings/facets", { success: Facets }))
  .add(
    HttpApiEndpoint.get("get", "/listings/:slug", {
      params: { slug: Schema.String },
      success: Listing,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("related", "/listings/:slug/related", {
      params: { slug: Schema.String },
      success: Schema.Array(ListingSummary),
      error: NotFound,
    }),
  ) {}

const seller = { slug: Schema.String };

/** Sellers' stores: the directory, a store, its horses, their results, and its news. */
export class SellersApi extends HttpApiGroup.make("sellers")
  .add(HttpApiEndpoint.get("list", "/sellers", { query: SellerQuery, success: StorePage }))
  .add(HttpApiEndpoint.get("stallions", "/stallions", { success: Schema.Array(Stallion) }))
  .add(
    HttpApiEndpoint.get("get", "/sellers/:slug", {
      params: seller,
      success: Store,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("horses", "/sellers/:slug/horses", {
      params: seller,
      success: Schema.Array(HorseSummary),
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("horse", "/sellers/:slug/horses/:horse", {
      params: { ...seller, horse: Schema.String },
      success: Horse,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("results", "/sellers/:slug/results", {
      params: seller,
      success: Schema.Array(StoreResult),
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("posts", "/sellers/:slug/posts", {
      params: seller,
      success: Schema.Array(PostSummary),
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("post", "/sellers/:slug/posts/:post", {
      params: { ...seller, post: Schema.String },
      success: Post,
      error: NotFound,
    }),
  ) {}

/** The village: its stands, their products, pricing a bag and placing an order (test mode). */
export class VillageApi extends HttpApiGroup.make("village")
  .add(HttpApiEndpoint.get("overview", "/village", { success: VillageOverview }))
  .add(
    HttpApiEndpoint.get("shop", "/village/shops/:slug", {
      params: { slug: Schema.String },
      success: Shop,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("products", "/village/products", {
      query: ProductQuery,
      success: ProductPage,
    }),
  )
  .add(
    HttpApiEndpoint.get("product", "/village/shops/:slug/products/:product", {
      params: { slug: Schema.String, product: Schema.String },
      success: Product,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.post("quote", "/village/quote", {
      payload: QuoteRequest,
      success: Quote,
      error: InvalidInput,
    }),
  )
  .add(
    HttpApiEndpoint.post("order", "/village/orders", {
      payload: OrderRequest,
      success: Order,
      error: InvalidInput,
    }),
  ) {}

export class EquineApi extends HttpApi.make("equine")
  .add(SystemApi)
  .add(ListingsApi)
  .add(SellersApi)
  .add(VillageApi)
  .prefix("/api") {}
