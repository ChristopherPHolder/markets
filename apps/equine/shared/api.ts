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
  NotFound,
  Post,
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

export class EquineApi extends HttpApi.make("equine")
  .add(SystemApi)
  .add(ListingsApi)
  .add(SellersApi)
  .prefix("/api") {}
