import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import {
  Account,
  Authentication,
  Dashboard,
  EditableHorse,
  EditableListing,
  EditablePost,
  EditableProduct,
  EditableShop,
  HorseInput,
  ListingInput,
  ListingState,
  PostInput,
  ProductInput,
  Saved,
  ShopInput,
  SignInInput,
  SignUpInput,
  StatusInput,
  StoreInput,
  TooManyAttempts,
  Upload,
} from "./account";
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
  Conflict,
  Unauthorized,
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

/** Signing up, in and out. */
export class AuthApi extends HttpApiGroup.make("auth")
  .add(
    HttpApiEndpoint.post("signUp", "/auth/sign-up", {
      payload: SignUpInput,
      success: Account,
      error: Conflict,
    }),
  )
  .add(
    HttpApiEndpoint.post("signIn", "/auth/sign-in", {
      payload: SignInInput,
      success: Account,
      error: [Unauthorized, TooManyAttempts],
    }),
  )
  .add(HttpApiEndpoint.post("signOut", "/auth/sign-out", { success: HttpApiSchema.NoContent }))
  .add(
    // The signed-in seller, or null. Never 401, so every page can ask.
    HttpApiEndpoint.get("me", "/auth/me", { success: Schema.NullOr(Account) }),
  ) {}

const id = { id: Schema.FiniteFromString };

/**
 * A seller's own things. Every endpoint needs a session and only reads or changes what that
 * seller owns: anyone else's id is a 404.
 */
export class AccountApi extends HttpApiGroup.make("account")
  .add(HttpApiEndpoint.get("dashboard", "/account", { success: Dashboard }))
  // Listings
  .add(
    HttpApiEndpoint.get("listing", "/account/listings/:id", {
      params: id,
      success: EditableListing,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.post("createListing", "/account/listings", {
      payload: ListingInput,
      success: Saved,
      error: InvalidInput,
    }),
  )
  .add(
    HttpApiEndpoint.put("updateListing", "/account/listings/:id", {
      params: id,
      payload: ListingInput,
      success: Saved,
      error: [NotFound, InvalidInput],
    }),
  )
  .add(
    HttpApiEndpoint.put("listingState", "/account/listings/:id/state", {
      params: id,
      payload: ListingState,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.delete("deleteListing", "/account/listings/:id", {
      params: id,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  // The store
  .add(HttpApiEndpoint.get("store", "/account/store", { success: StoreInput }))
  .add(
    HttpApiEndpoint.put("updateStore", "/account/store", {
      payload: StoreInput,
      success: StoreInput,
    }),
  )
  // Horses
  .add(
    HttpApiEndpoint.get("horse", "/account/horses/:id", {
      params: id,
      success: EditableHorse,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.post("createHorse", "/account/horses", { payload: HorseInput, success: Saved }),
  )
  .add(
    HttpApiEndpoint.put("updateHorse", "/account/horses/:id", {
      params: id,
      payload: HorseInput,
      success: Saved,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.put("horseState", "/account/horses/:id/state", {
      params: id,
      payload: StatusInput,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.delete("deleteHorse", "/account/horses/:id", {
      params: id,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  // News
  .add(
    HttpApiEndpoint.get("post", "/account/posts/:id", {
      params: id,
      success: EditablePost,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.post("createPost", "/account/posts", {
      payload: PostInput,
      success: Saved,
      error: InvalidInput,
    }),
  )
  .add(
    HttpApiEndpoint.put("updatePost", "/account/posts/:id", {
      params: id,
      payload: PostInput,
      success: Saved,
      error: [NotFound, InvalidInput],
    }),
  )
  .add(
    HttpApiEndpoint.put("postState", "/account/posts/:id/state", {
      params: id,
      payload: StatusInput,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.delete("deletePost", "/account/posts/:id", {
      params: id,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  // The stand
  .add(HttpApiEndpoint.get("shop", "/account/shop", { success: Schema.NullOr(EditableShop) }))
  .add(
    // Opens the stand, or updates it.
    HttpApiEndpoint.put("saveShop", "/account/shop", {
      payload: ShopInput,
      success: EditableShop,
      error: InvalidInput,
    }),
  )
  .add(
    HttpApiEndpoint.delete("deleteShop", "/account/shop", {
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.get("product", "/account/products/:id", {
      params: id,
      success: EditableProduct,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.post("createProduct", "/account/products", {
      payload: ProductInput,
      success: Saved,
      error: [NotFound, InvalidInput],
    }),
  )
  .add(
    HttpApiEndpoint.put("updateProduct", "/account/products/:id", {
      params: id,
      payload: ProductInput,
      success: Saved,
      error: [NotFound, InvalidInput],
    }),
  )
  .add(
    HttpApiEndpoint.put("productState", "/account/products/:id/state", {
      params: id,
      payload: StatusInput,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    HttpApiEndpoint.delete("deleteProduct", "/account/products/:id", {
      params: id,
      success: HttpApiSchema.NoContent,
      error: NotFound,
    }),
  )
  .add(
    // The raw bytes of a photo the browser has resized (JPEG, WebP or PNG).
    HttpApiEndpoint.post("upload", "/account/uploads", {
      payload: Schema.Uint8Array.pipe(HttpApiSchema.asUint8Array({ contentType: "image/jpeg" })),
      success: Upload,
      error: InvalidInput,
    }),
  )
  .middleware(Authentication) {}

export class EquineApi extends HttpApi.make("equine")
  .add(SystemApi)
  .add(ListingsApi)
  .add(SellersApi)
  .add(VillageApi)
  .add(AuthApi)
  .add(AccountApi)
  .prefix("/api") {}
