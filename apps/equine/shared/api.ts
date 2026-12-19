import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { Facets, Listing, ListingPage, ListingQuery, ListingSummary, NotFound } from "./domain";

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

export class EquineApi extends HttpApi.make("equine")
  .add(SystemApi)
  .add(ListingsApi)
  .prefix("/api") {}
