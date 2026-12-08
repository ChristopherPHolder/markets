import { Schema } from "effect";

/* ------------------------------------------------------------------------------------------------
 * Vocabulary
 * ---------------------------------------------------------------------------------------------- */

/** What kind of classified it is (the site's "Tipo de anuncio"). */
export const ListingType = Schema.Literals(["embarcaciones-venta", "motores", "articulos-marinos"]);
export type ListingType = typeof ListingType.Type;

/** Category slug, e.g. `lancha`, `yate`, `velero`, `moto-acuatica`, `menores`, `motor`. */
export const Category = Schema.String;
export type Category = typeof Category.Type;

export const Currency = Schema.Literals(["MXN", "USD"]);
export type Currency = typeof Currency.Type;

export const Condition = Schema.Literals(["nuevo", "usado"]);
export type Condition = typeof Condition.Type;

export const AccountType = Schema.Literals(["particular", "empresarial", "broker", "distribuidor"]);
export type AccountType = typeof AccountType.Type;

/** Badge on a listing card: "En venta" or "Vendido". */
export const SaleStatus = Schema.Literals(["en-venta", "vendido"]);
export type SaleStatus = typeof SaleStatus.Type;

export const ListingSort = Schema.Literals([
  "relevant",
  "newest",
  "price-asc",
  "price-desc",
  "year-desc",
]);
export type ListingSort = typeof ListingSort.Type;

/* ------------------------------------------------------------------------------------------------
 * Users
 * ---------------------------------------------------------------------------------------------- */

export const Socials = Schema.Struct({
  facebook: Schema.NullOr(Schema.String),
  instagram: Schema.NullOr(Schema.String),
  tiktok: Schema.NullOr(Schema.String),
  website: Schema.NullOr(Schema.String),
});
export type Socials = typeof Socials.Type;

/** Public profile of a seller, broker or distributor. */
export const UserProfile = Schema.Struct({
  id: Schema.String,
  slug: Schema.String,
  name: Schema.String,
  accountType: AccountType,
  avatar: Schema.NullOr(Schema.String),
  description: Schema.NullOr(Schema.String),
  socials: Socials,
  featured: Schema.Boolean,
  /** Whether the seller accepts contact via WhatsApp (the number itself is never exposed). */
  whatsapp: Schema.Boolean,
  listingCount: Schema.Number,
  createdAt: Schema.String,
});
export type UserProfile = typeof UserProfile.Type;

/** The signed-in user, as seen by themselves. */
export const SessionUser = Schema.Struct({
  id: Schema.String,
  slug: Schema.String,
  name: Schema.String,
  email: Schema.String,
  accountType: AccountType,
  avatar: Schema.NullOr(Schema.String),
  phone: Schema.NullOr(Schema.String),
  whatsapp: Schema.Boolean,
});
export type SessionUser = typeof SessionUser.Type;

/* ------------------------------------------------------------------------------------------------
 * Listings
 * ---------------------------------------------------------------------------------------------- */

export const SellerSummary = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  avatar: Schema.NullOr(Schema.String),
});
export type SellerSummary = typeof SellerSummary.Type;

/** What a listing card needs. */
export const ListingSummary = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  title: Schema.String,
  price: Schema.NullOr(Schema.Number),
  currency: Schema.NullOr(Currency),
  listingType: ListingType,
  category: Category,
  condition: Schema.NullOr(Condition),
  state: Schema.NullOr(Schema.String),
  year: Schema.NullOr(Schema.Number),
  image: Schema.NullOr(Schema.String),
  imageCount: Schema.Number,
  featured: Schema.Boolean,
  saleStatus: Schema.NullOr(SaleStatus),
  createdAt: Schema.String,
  sellerSummary: SellerSummary,
});
export type ListingSummary = typeof ListingSummary.Type;

/** A listing card plus the specs shown side by side on the compare page. */
export const ListingSpecs = Schema.Struct({
  ...ListingSummary.fields,
  brand: Schema.NullOr(Schema.String),
  model: Schema.NullOr(Schema.String),
  lengthFt: Schema.NullOr(Schema.Number),
  fuel: Schema.NullOr(Schema.String),
  engineBrand: Schema.NullOr(Schema.String),
  engineHours: Schema.NullOr(Schema.Number),
  horsepower: Schema.NullOr(Schema.String),
});
export type ListingSpecs = typeof ListingSpecs.Type;

export const ListingSeller = Schema.Struct({
  id: Schema.String,
  slug: Schema.String,
  name: Schema.String,
  accountType: AccountType,
  avatar: Schema.NullOr(Schema.String),
  whatsapp: Schema.Boolean,
  createdAt: Schema.String,
});
export type ListingSeller = typeof ListingSeller.Type;

/** A full listing, for its detail page. */
export const Listing = Schema.Struct({
  ...ListingSummary.fields,
  description: Schema.String,
  brand: Schema.NullOr(Schema.String),
  model: Schema.NullOr(Schema.String),
  boatType: Schema.NullOr(Schema.String),
  city: Schema.NullOr(Schema.String),
  lengthFt: Schema.NullOr(Schema.Number),
  fuel: Schema.NullOr(Schema.String),
  engineBrand: Schema.NullOr(Schema.String),
  engineHours: Schema.NullOr(Schema.Number),
  horsepower: Schema.NullOr(Schema.String),
  equipment: Schema.Array(Schema.String),
  images: Schema.Array(Schema.String),
  /** Downloadable spec sheets ("Ficha técnica"): PDF or image URLs. */
  attachments: Schema.Array(Schema.String),
  extra: Schema.Record(Schema.String, Schema.String),
  views: Schema.Number,
  seller: ListingSeller,
});
export type Listing = typeof Listing.Type;

/** Search filters (all optional), as accepted by the search endpoint and the URL. */
export const ListingQuery = Schema.Struct({
  q: Schema.optional(Schema.String),
  type: Schema.optional(ListingType),
  category: Schema.optional(Schema.String),
  brand: Schema.optional(Schema.String),
  boatType: Schema.optional(Schema.String),
  state: Schema.optional(Schema.String),
  condition: Schema.optional(Condition),
  /** "en-venta" or "vendido" (the original's `tipo-de-oferta`). */
  saleStatus: Schema.optional(SaleStatus),
  currency: Schema.optional(Currency),
  seller: Schema.optional(Schema.String),
  featured: Schema.optional(Schema.Literals(["true", "false"])),
  priceMin: Schema.optional(Schema.FiniteFromString),
  priceMax: Schema.optional(Schema.FiniteFromString),
  yearMin: Schema.optional(Schema.FiniteFromString),
  yearMax: Schema.optional(Schema.FiniteFromString),
  lengthMin: Schema.optional(Schema.FiniteFromString),
  lengthMax: Schema.optional(Schema.FiniteFromString),
  /** Motors: "2 Tiempos", "4 Tiempos"... */
  motorType: Schema.optional(Schema.String),
  /** Motors and boats: horsepower range. */
  hpMin: Schema.optional(Schema.FiniteFromString),
  hpMax: Schema.optional(Schema.FiniteFromString),
  /** Engine hours range. */
  hoursMin: Schema.optional(Schema.FiniteFromString),
  hoursMax: Schema.optional(Schema.FiniteFromString),
  /** Marine articles: "Refacciones", "Electrónica/GPS/Navegación"... */
  articleCategory: Schema.optional(Schema.String),
  sort: Schema.optional(ListingSort),
  page: Schema.optional(Schema.FiniteFromString),
  perPage: Schema.optional(Schema.FiniteFromString),
});
export type ListingQuery = typeof ListingQuery.Type;

export const ListingPage = Schema.Struct({
  items: Schema.Array(ListingSummary),
  total: Schema.Number,
  page: Schema.Number,
  perPage: Schema.Number,
  pages: Schema.Number,
});
export type ListingPage = typeof ListingPage.Type;

export const FacetOption = Schema.Struct({
  value: Schema.String,
  label: Schema.String,
  count: Schema.Number,
});
export type FacetOption = typeof FacetOption.Type;

/** Option lists (with counts) for the search filters. */
export const Facets = Schema.Struct({
  types: Schema.Array(FacetOption),
  categories: Schema.Array(FacetOption),
  brands: Schema.Array(FacetOption),
  boatTypes: Schema.Array(FacetOption),
  states: Schema.Array(FacetOption),
  conditions: Schema.Array(FacetOption),
  currencies: Schema.Array(FacetOption),
  motorTypes: Schema.Array(FacetOption),
  articleCategories: Schema.Array(FacetOption),
});
export type Facets = typeof Facets.Type;

/** What a seller submits to create or edit a listing. */
/** Images are photos uploaded to /media/ (or imported https URLs); nothing else is rendered. */
const ImageUrl = Schema.String.pipe(
  Schema.check(Schema.isPattern(/^(\/media\/|https:\/\/)[^\s"'<>]+$/)),
);
const OptionalText = (max: number) =>
  Schema.NullOr(Schema.String.pipe(Schema.check(Schema.isMaxLength(max))));

export const ListingStatus = Schema.Literals(["published", "draft"]);
export type ListingStatus = typeof ListingStatus.Type;

/** What a seller submits from the panel to create or edit a listing. */
export const ListingInput = Schema.Struct({
  title: Schema.String.pipe(Schema.check(Schema.isMinLength(3), Schema.isMaxLength(140))),
  description: Schema.String.pipe(Schema.check(Schema.isMaxLength(10_000))),
  listingType: ListingType,
  category: Schema.String.pipe(Schema.check(Schema.isMinLength(1), Schema.isMaxLength(60))),
  price: Schema.NullOr(Schema.Number.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(0)))),
  currency: Schema.NullOr(Currency),
  condition: Schema.NullOr(Condition),
  brand: OptionalText(80),
  model: OptionalText(80),
  boatType: OptionalText(80),
  state: OptionalText(80),
  city: OptionalText(80),
  year: Schema.NullOr(
    Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 1900, maximum: 2100 }))),
  ),
  lengthFt: Schema.NullOr(
    Schema.Number.pipe(Schema.check(Schema.isBetween({ minimum: 1, maximum: 300 }))),
  ),
  fuel: OptionalText(40),
  engineBrand: OptionalText(80),
  engineHours: Schema.NullOr(Schema.Number.pipe(Schema.check(Schema.isGreaterThanOrEqualTo(0)))),
  horsepower: OptionalText(80),
  equipment: Schema.Array(Schema.String.pipe(Schema.check(Schema.isMaxLength(80)))).pipe(
    Schema.check(Schema.isMaxLength(60)),
  ),
  images: Schema.Array(ImageUrl).pipe(Schema.check(Schema.isMaxLength(30))),
  thumbnail: Schema.NullOr(ImageUrl),
  status: ListingStatus,
  saleStatus: Schema.NullOr(SaleStatus),
});
export type ListingInput = typeof ListingInput.Type;

/** A row of the seller's own listings in the panel (drafts included). */
export const PanelListing = Schema.Struct({
  ...ListingSummary.fields,
  status: ListingStatus,
  views: Schema.Number,
  updatedAt: Schema.String,
});
export type PanelListing = typeof PanelListing.Type;

/** A seller's listing loaded for editing. */
export const EditableListing = Schema.Struct({
  ...Listing.fields,
  status: ListingStatus,
  thumbnail: Schema.NullOr(Schema.String),
});
export type EditableListing = typeof EditableListing.Type;

export const SavedListing = Schema.Struct({ id: Schema.Number, slug: Schema.String });
export type SavedListing = typeof SavedListing.Type;

const SocialUrl = Schema.NullOr(
  Schema.String.pipe(
    Schema.check(Schema.isMaxLength(200), Schema.isPattern(/^https:\/\/[^\s"'<>]+$/)),
  ),
);

/** The signed-in seller's own account details, shown in the panel's profile form. */
export const ProfileSettings = Schema.Struct({
  name: Schema.String,
  email: Schema.String,
  accountType: AccountType,
  avatar: Schema.NullOr(Schema.String),
  description: Schema.NullOr(Schema.String),
  phone: Schema.NullOr(Schema.String),
  whatsapp: Schema.Boolean,
  marketing: Schema.Boolean,
  socials: Socials,
});
export type ProfileSettings = typeof ProfileSettings.Type;

export const ProfileInput = Schema.Struct({
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(120))),
  accountType: AccountType,
  avatar: Schema.NullOr(ImageUrl),
  description: OptionalText(2_000),
  phone: OptionalText(30),
  whatsapp: Schema.Boolean,
  marketing: Schema.Boolean,
  socials: Schema.Struct({
    facebook: SocialUrl,
    instagram: SocialUrl,
    tiktok: SocialUrl,
    website: SocialUrl,
  }),
});
export type ProfileInput = typeof ProfileInput.Type;

export const PasswordInput = Schema.Struct({
  current: Schema.String,
  next: Schema.String.pipe(Schema.check(Schema.isMinLength(8), Schema.isMaxLength(200))),
});
export type PasswordInput = typeof PasswordInput.Type;

/* ------------------------------------------------------------------------------------------------
 * Blog
 * ---------------------------------------------------------------------------------------------- */

export const PostSummary = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  author: Schema.String,
  publishedAt: Schema.String,
  excerpt: Schema.String,
  image: Schema.NullOr(Schema.String),
  categories: Schema.Array(Schema.String),
  tags: Schema.Array(Schema.String),
});
export type PostSummary = typeof PostSummary.Type;

export const Post = Schema.Struct({
  ...PostSummary.fields,
  contentHtml: Schema.String,
});
export type Post = typeof Post.Type;

/* ------------------------------------------------------------------------------------------------
 * Messages
 * ---------------------------------------------------------------------------------------------- */

const Email = Schema.String.pipe(Schema.check(Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)));

/** A buyer's message to the seller of a listing. */
export const ListingMessageInput = Schema.Struct({
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(120))),
  email: Email,
  phone: Schema.NullOr(Schema.String),
  message: Schema.String.pipe(Schema.check(Schema.isMinLength(5), Schema.isMaxLength(5_000))),
});
export type ListingMessageInput = typeof ListingMessageInput.Type;

/** A message from the site's contact form. */
export const ContactInput = Schema.Struct({
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(120))),
  email: Email,
  phone: Schema.NullOr(Schema.String),
  subject: Schema.NullOr(Schema.String),
  message: Schema.String.pipe(Schema.check(Schema.isMinLength(5), Schema.isMaxLength(5_000))),
});
export type ContactInput = typeof ContactInput.Type;

export const InboxMessage = Schema.Struct({
  id: Schema.String,
  listingId: Schema.Number,
  listingTitle: Schema.String,
  listingSlug: Schema.String,
  name: Schema.String,
  email: Schema.String,
  phone: Schema.NullOr(Schema.String),
  message: Schema.String,
  createdAt: Schema.String,
});
export type InboxMessage = typeof InboxMessage.Type;

/* ------------------------------------------------------------------------------------------------
 * Auth
 * ---------------------------------------------------------------------------------------------- */

export const RegisterInput = Schema.Struct({
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(120))),
  email: Email,
  password: Schema.String.pipe(Schema.check(Schema.isMinLength(8), Schema.isMaxLength(200))),
  phone: Schema.NullOr(Schema.String),
  whatsapp: Schema.Boolean,
  accountType: AccountType,
  acceptTerms: Schema.Literal(true),
  marketing: Schema.Boolean,
});
export type RegisterInput = typeof RegisterInput.Type;

export const LoginInput = Schema.Struct({
  email: Schema.String,
  password: Schema.String,
});
export type LoginInput = typeof LoginInput.Type;

/** "¿Olvidaste la contraseña?": email a reset link if an account exists. */
export const ForgotPasswordInput = Schema.Struct({ email: Email });
export type ForgotPasswordInput = typeof ForgotPasswordInput.Type;

/** Set a new password with the token from the reset link. */
export const ResetPasswordInput = Schema.Struct({
  token: Schema.String.pipe(Schema.check(Schema.isMinLength(1), Schema.isMaxLength(200))),
  password: Schema.String.pipe(Schema.check(Schema.isMinLength(8), Schema.isMaxLength(200))),
});
export type ResetPasswordInput = typeof ResetPasswordInput.Type;

/* ------------------------------------------------------------------------------------------------
 * Errors
 * ---------------------------------------------------------------------------------------------- */

export class NotFound extends Schema.TaggedError<NotFound>()(
  "NotFound",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}

export class Unauthorized extends Schema.TaggedError<Unauthorized>()(
  "Unauthorized",
  { message: Schema.String },
  { httpApiStatus: 401 },
) {}

export class Forbidden extends Schema.TaggedError<Forbidden>()(
  "Forbidden",
  { message: Schema.String },
  { httpApiStatus: 403 },
) {}

export class Conflict extends Schema.TaggedError<Conflict>()(
  "Conflict",
  { message: Schema.String },
  { httpApiStatus: 409 },
) {}

export class InvalidInput extends Schema.TaggedError<InvalidInput>()(
  "InvalidInput",
  { message: Schema.String },
  { httpApiStatus: 400 },
) {}
