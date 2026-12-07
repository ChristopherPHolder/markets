import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import {
  AccountType,
  Conflict,
  ContactInput,
  Facets,
  Listing,
  ListingPage,
  ListingQuery,
  ListingMessageInput,
  ListingSpecs,
  ListingSummary,
  LoginInput,
  NotFound,
  Post,
  PostSummary,
  RegisterInput,
  SessionUser,
  Unauthorized,
  UserProfile,
} from "./domain";

/**
 * The API contract shared by the Worker (implementation) and the Angular app
 * (typed client). Add endpoints here first, then implement them in `worker/`.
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
  .add(
    HttpApiEndpoint.get("search", "/listings", {
      query: ListingQuery,
      success: ListingPage,
    }),
  )
  .add(HttpApiEndpoint.get("facets", "/listings/facets", { success: Facets }))
  .add(
    // Published listings for comma-separated slugs (favorites, compare), in the given order.
    HttpApiEndpoint.get("bySlugs", "/listings/by-slugs", {
      query: { slugs: Schema.optional(Schema.String) },
      success: Schema.Array(ListingSpecs),
    }),
  )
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
  )
  .add(
    HttpApiEndpoint.post("message", "/listings/:slug/messages", {
      params: { slug: Schema.String },
      payload: ListingMessageInput,
      success: HttpApiSchema.Created,
      error: NotFound,
    }),
  )
  .add(
    // The seller's WhatsApp link, fetched on click so the number never sits in the page HTML.
    HttpApiEndpoint.get("whatsapp", "/listings/:slug/whatsapp", {
      params: { slug: Schema.String },
      success: Schema.Struct({ url: Schema.String }),
      error: NotFound,
    }),
  ) {}

export class UsersApi extends HttpApiGroup.make("users")
  .add(
    HttpApiEndpoint.get("list", "/users", {
      query: {
        type: Schema.optional(AccountType),
        featured: Schema.optional(Schema.Literals(["true", "false"])),
      },
      success: Schema.Array(UserProfile),
    }),
  )
  .add(
    HttpApiEndpoint.get("get", "/users/:slug", {
      params: { slug: Schema.String },
      success: UserProfile,
      error: NotFound,
    }),
  ) {}

export class PostsApi extends HttpApiGroup.make("posts")
  .add(
    HttpApiEndpoint.get("list", "/posts", {
      query: {
        category: Schema.optional(Schema.String),
        tag: Schema.optional(Schema.String),
      },
      success: Schema.Array(PostSummary),
    }),
  )
  .add(
    HttpApiEndpoint.get("get", "/posts/:slug", {
      params: { slug: Schema.String },
      success: Post,
      error: NotFound,
    }),
  ) {}

export class ContactApi extends HttpApiGroup.make("contact").add(
  HttpApiEndpoint.post("send", "/contact", {
    payload: ContactInput,
    success: HttpApiSchema.NoContent,
  }),
) {}

export class AuthApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.post("register", "/auth/register", {
      payload: RegisterInput,
      success: SessionUser,
      error: Conflict,
    }),
  )
  .add(
    HttpApiEndpoint.post("login", "/auth/login", {
      payload: LoginInput,
      success: SessionUser,
      error: Unauthorized,
    }),
  )
  .add(HttpApiEndpoint.post("logout", "/auth/logout", { success: HttpApiSchema.NoContent }))
  .add(
    // The signed-in user, or null. Never 401, so pages can ask without handling an error.
    HttpApiEndpoint.get("me", "/auth/me", { success: Schema.NullOr(SessionUser) }),
  ) {}

export class MarketsApi extends HttpApi.make("markets")
  .add(SystemApi)
  .add(ListingsApi)
  .add(UsersApi)
  .add(PostsApi)
  .add(ContactApi)
  .add(AuthApi)
  .prefix("/api") {}
