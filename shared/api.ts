import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import {
  AccountType,
  Conflict,
  ContactInput,
  EditableListing,
  InboxMessage,
  Facets,
  ForgotPasswordInput,
  Listing,
  ListingPage,
  ListingQuery,
  ListingInput,
  ListingMessageInput,
  ListingSpecs,
  ListingSummary,
  LoginInput,
  NotFound,
  PanelListing,
  PasswordInput,
  ProfileInput,
  ProfileSettings,
  Post,
  PostSummary,
  RegisterInput,
  ResetPasswordInput,
  SaleStatus,
  SavedListing,
  SessionUser,
  Unauthorized,
  UserProfile,
  InvalidInput,
} from "./domain";
import { Authentication } from "./auth";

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
    // Always 204, whether or not the email has an account, so it can't be used to probe.
    HttpApiEndpoint.post("forgotPassword", "/auth/forgot-password", {
      payload: ForgotPasswordInput,
      success: HttpApiSchema.NoContent,
    }),
  )
  .add(
    // Sets the new password, signs out every session and signs in here.
    HttpApiEndpoint.post("resetPassword", "/auth/reset-password", {
      payload: ResetPasswordInput,
      success: SessionUser,
      error: InvalidInput,
    }),
  )
  .add(
    // The signed-in user, or null. Never 401, so pages can ask without handling an error.
    HttpApiEndpoint.get("me", "/auth/me", { success: Schema.NullOr(SessionUser) }),
  ) {}

/** Largest photo accepted by the upload endpoint (the panel resizes before uploading). */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const ListingId = Schema.FiniteFromString;

/** The seller panel. Every endpoint requires a session and only touches the user's own data. */
export class PanelApi extends HttpApiGroup.make("panel")
  .add(HttpApiEndpoint.get("listings", "/panel/listings", { success: Schema.Array(PanelListing) }))
  .add(
    HttpApiEndpoint.get("listing", "/panel/listings/:id", {
      params: { id: ListingId },
      success: EditableListing,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.post("create", "/panel/listings", {
      payload: ListingInput,
      success: SavedListing,
    }),
  )
  .add(
    HttpApiEndpoint.put("update", "/panel/listings/:id", {
      params: { id: ListingId },
      payload: ListingInput,
      success: SavedListing,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.delete("remove", "/panel/listings/:id", {
      params: { id: ListingId },
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.put("saleStatus", "/panel/listings/:id/sale-status", {
      params: { id: ListingId },
      payload: Schema.Struct({ saleStatus: Schema.NullOr(SaleStatus) }),
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    // The raw image bytes (WebP, JPEG or PNG). Returns the URL to store on the listing.
    HttpApiEndpoint.post("upload", "/panel/images", {
      payload: Schema.Uint8Array.pipe(HttpApiSchema.asUint8Array({ contentType: "image/webp" })),
      success: Schema.Struct({ url: Schema.String }),
      error: InvalidInput,
    }),
  )
  .add(HttpApiEndpoint.get("messages", "/panel/messages", { success: Schema.Array(InboxMessage) }))
  .add(
    HttpApiEndpoint.delete("deleteMessage", "/panel/messages/:id", {
      params: { id: Schema.String },
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(HttpApiEndpoint.get("profile", "/panel/profile", { success: ProfileSettings }))
  .add(
    HttpApiEndpoint.put("updateProfile", "/panel/profile", {
      payload: ProfileInput,
      success: ProfileSettings,
    }),
  )
  .add(
    HttpApiEndpoint.put("changePassword", "/panel/password", {
      payload: PasswordInput,
      success: HttpApiSchema.NoContent,
      error: InvalidInput,
    }),
  )
  .middleware(Authentication) {}

export class MarketsApi extends HttpApi.make("markets")
  .add(SystemApi)
  .add(ListingsApi)
  .add(UsersApi)
  .add(PostsApi)
  .add(ContactApi)
  .add(AuthApi)
  .add(PanelApi)
  .prefix("/api") {}
