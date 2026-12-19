import { Context, Schema } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";
import {
  Category,
  Color,
  Condition,
  CountryCode,
  Currency,
  Department,
  HorseRole,
  Living,
  Locale,
  ProductOption,
  SaleStatus,
  SellerType,
  Semen,
  Sex,
  ShopKind,
  Suitability,
  Trait,
  Unauthorized,
  VehicleFeature,
  VehicleType,
} from "./domain";

/**
 * Accounts and what sellers make with them: listings, their store, its horses and news, and
 * a stand in the village. Equine sells nothing itself: every one of these belongs to the
 * seller who made it, and only they can change it.
 */

/** Most photos on one listing, horse or product. */
export const MAX_PHOTOS = 12;
/** Largest photo the upload endpoint takes. The browser resizes to 1600 px JPEG first. */
export const MAX_UPLOAD_BYTES = 600 * 1024;
/** Where uploaded photos are served from: `/api/uploads/<id>`. */
export const UPLOADS_PATH = "/api/uploads/";

/* ------------------------------------------------------------------------------------------------
 * Sessions
 * ---------------------------------------------------------------------------------------------- */

/** The signed-in seller. Never carries the password hash. */
export const Account = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  email: Schema.String,
  sellerType: SellerType,
  avatar: Schema.NullOr(Schema.String),
});
export type Account = typeof Account.Type;

const Email = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(200), Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)),
);
const Password = Schema.String.pipe(Schema.check(Schema.isMinLength(8), Schema.isMaxLength(200)));

export const SignUpInput = Schema.Struct({
  /** The seller's name or their stable's: it becomes the store's name and address. */
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(80))),
  email: Email,
  password: Password,
});
export type SignUpInput = typeof SignUpInput.Type;

export const SignInInput = Schema.Struct({
  email: Schema.String.pipe(Schema.check(Schema.isMaxLength(200))),
  password: Schema.String.pipe(Schema.check(Schema.isMaxLength(200))),
});
export type SignInInput = typeof SignInInput.Type;

/** The httpOnly cookie that holds the session token. */
export const sessionCookie = HttpApiSecurity.apiKey({ key: "eq_session", in: "cookie" });

/** The signed-in seller's id and account, for handlers behind `Authentication`. */
export class CurrentUser extends Context.Service<
  CurrentUser,
  { readonly id: string; readonly account: Account }
>()("CurrentUser") {}

/** Requires a valid session cookie; 401 otherwise. */
export class Authentication extends HttpApiMiddleware.Service<
  Authentication,
  { provides: CurrentUser }
>()("Authentication", { error: Unauthorized, security: { session: sessionCookie } }) {}

/** Asks for a password reset link, emailed in the language of the page that asked. */
export const ForgotPasswordInput = Schema.Struct({
  email: Email,
  locale: Locale,
});
export type ForgotPasswordInput = typeof ForgotPasswordInput.Type;

/** Sets a new password with the token from a reset link. */
export const ResetPasswordInput = Schema.Struct({
  token: Schema.String.pipe(Schema.check(Schema.isMinLength(1), Schema.isMaxLength(200))),
  password: Password,
});
export type ResetPasswordInput = typeof ResetPasswordInput.Type;

/** A signed-in seller's new password, with their current one. */
export const ChangePasswordInput = Schema.Struct({
  current: Schema.String.pipe(Schema.check(Schema.isMaxLength(200))),
  next: Password,
});
export type ChangePasswordInput = typeof ChangePasswordInput.Type;

/** A reset link that was already used, has expired, or never existed. */
export class ResetLinkInvalid extends Schema.TaggedError<ResetLinkInvalid>()(
  "ResetLinkInvalid",
  { message: Schema.String },
  { httpApiStatus: 410 },
) {}

/** The current password given to change it is wrong. */
export class WrongPassword extends Schema.TaggedError<WrongPassword>()(
  "WrongPassword",
  { message: Schema.String },
  { httpApiStatus: 400 },
) {}

export class TooManyAttempts extends Schema.TaggedError<TooManyAttempts>()(
  "TooManyAttempts",
  { message: Schema.String },
  { httpApiStatus: 429 },
) {}

/* ------------------------------------------------------------------------------------------------
 * Field types
 * ---------------------------------------------------------------------------------------------- */

export const Status = Schema.Literals(["draft", "published"]);
export type Status = typeof Status.Type;

const text = (max: number) => Schema.String.pipe(Schema.check(Schema.isMaxLength(max)));
const required = (max: number) =>
  Schema.String.pipe(Schema.check(Schema.isMinLength(1), Schema.isMaxLength(max)));
const optionalText = (max: number) => Schema.NullOr(text(max));
const between = (minimum: number, maximum: number) =>
  Schema.Number.pipe(Schema.check(Schema.isBetween({ minimum, maximum })));
const optionalNumber = (minimum: number, maximum: number) =>
  Schema.NullOr(between(minimum, maximum));

/** A photo: one the seller uploaded, or an https URL (the demo data's Wikimedia photos). */
export const ImageUrl = Schema.String.pipe(
  Schema.check(
    Schema.isMaxLength(500),
    Schema.isPattern(/^(\/api\/uploads\/[A-Za-z0-9-]+|https:\/\/[^\s"'<>]+)$/),
  ),
);
const Images = Schema.Array(ImageUrl).pipe(Schema.check(Schema.isMaxLength(MAX_PHOTOS)));
const Countries = Schema.Array(CountryCode).pipe(Schema.check(Schema.isMaxLength(250)));
const Languages = Schema.Array(Locale).pipe(Schema.check(Schema.isMaxLength(9)));

/* ------------------------------------------------------------------------------------------------
 * Listings: a jumper or a vehicle
 * ---------------------------------------------------------------------------------------------- */

export const ListingInput = Schema.Struct({
  category: Category,
  title: required(120),
  description: text(8000),
  /** The language the seller writes in. */
  language: Locale,
  /** Null: price on request. */
  price: optionalNumber(0, 100_000_000),
  currency: Currency,
  plusVat: Schema.Boolean,
  country: CountryCode,
  region: optionalText(80),
  city: optionalText(80),
  // A jumper
  horseName: optionalText(80),
  breed: optionalText(60),
  studbook: optionalText(80),
  sex: Schema.NullOr(Sex),
  birthYear: optionalNumber(1980, 2100),
  heightCm: optionalNumber(80, 210),
  color: Schema.NullOr(Color),
  levelCompetedCm: optionalNumber(0, 200),
  levelSchooledCm: optionalNumber(0, 200),
  sire: optionalText(80),
  dam: optionalText(80),
  damSire: optionalText(80),
  sireSire: optionalText(80),
  sireDam: optionalText(80),
  damDam: optionalText(80),
  damLine: optionalText(80),
  breeder: optionalText(120),
  traits: Schema.Array(Trait),
  suitability: Schema.Array(Suitability),
  trial: Schema.NullOr(Schema.Boolean),
  xrays: Schema.NullOr(Schema.Boolean),
  vetCheck: Schema.NullOr(Schema.Boolean),
  // A vehicle
  vehicleType: Schema.NullOr(VehicleType),
  make: optionalText(80),
  builder: optionalText(80),
  vehicleYear: optionalNumber(1950, 2100),
  mileageKm: optionalNumber(0, 5_000_000),
  horseCapacity: optionalNumber(1, 30),
  gvwKg: optionalNumber(0, 60_000),
  payloadKg: optionalNumber(0, 60_000),
  living: Schema.NullOr(Living),
  berths: optionalNumber(0, 20),
  features: Schema.Array(VehicleFeature),
  condition: Schema.NullOr(Condition),
  images: Images,
  status: Status,
});
export type ListingInput = typeof ListingInput.Type;

/** A listing as its seller edits it. */
export const EditableListing = Schema.Struct({
  ...ListingInput.fields,
  id: Schema.Number,
  slug: Schema.String,
  saleStatus: SaleStatus,
});
export type EditableListing = typeof EditableListing.Type;

/** A row of the dashboard. */
export const MyListing = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  category: Category,
  title: Schema.String,
  image: Schema.NullOr(Schema.String),
  price: Schema.NullOr(Schema.Number),
  currency: Currency,
  status: Status,
  saleStatus: SaleStatus,
  updatedAt: Schema.String,
});
export type MyListing = typeof MyListing.Type;

export const ListingState = Schema.Struct({
  status: Schema.optional(Status),
  saleStatus: Schema.optional(SaleStatus),
});
export type ListingState = typeof ListingState.Type;

export const StatusInput = Schema.Struct({ status: Status });
export type StatusInput = typeof StatusInput.Type;

/** What a save returns: enough to link to it. */
export const Saved = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  status: Status,
});
export type Saved = typeof Saved.Type;

/* ------------------------------------------------------------------------------------------------
 * The store, its horses and news
 * ---------------------------------------------------------------------------------------------- */

export const StoreInput = Schema.Struct({
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(80))),
  tagline: optionalText(140),
  bio: optionalText(6000),
  /** The language the tagline and about text are written in. */
  bioLanguage: Locale,
  cover: Schema.NullOr(ImageUrl),
  avatar: Schema.NullOr(ImageUrl),
  sellerType: SellerType,
  country: Schema.NullOr(CountryCode),
  region: optionalText(80),
  city: optionalText(80),
  languages: Languages,
  founded: optionalNumber(1500, 2100),
  website: Schema.NullOr(
    Schema.String.pipe(
      Schema.check(Schema.isMaxLength(200), Schema.isPattern(/^https?:\/\/[^\s"'<>]+$/)),
    ),
  ),
});
export type StoreInput = typeof StoreInput.Type;

export const ResultInput = Schema.Struct({
  /** YYYY-MM-DD */
  date: Schema.String.pipe(Schema.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/))),
  event: required(120),
  country: Schema.NullOr(CountryCode),
  className: optionalText(60),
  placing: optionalNumber(1, 999),
  score: optionalText(60),
});
export type ResultInput = typeof ResultInput.Type;

export const HorseInput = Schema.Struct({
  name: required(80),
  role: HorseRole,
  breed: optionalText(60),
  studbook: optionalText(80),
  sex: Schema.NullOr(Sex),
  birthYear: optionalNumber(1980, 2100),
  heightCm: optionalNumber(80, 210),
  color: Schema.NullOr(Color),
  levelCm: optionalNumber(0, 200),
  sire: optionalText(80),
  dam: optionalText(80),
  damSire: optionalText(80),
  sireSire: optionalText(80),
  sireDam: optionalText(80),
  damDam: optionalText(80),
  damLine: optionalText(80),
  /** A stallion's fee; null: on request. */
  studFee: optionalNumber(0, 1_000_000),
  studCurrency: Schema.NullOr(Currency),
  semen: Schema.Array(Semen),
  description: text(8000),
  language: Locale,
  images: Images,
  results: Schema.Array(ResultInput).pipe(Schema.check(Schema.isMaxLength(200))),
  status: Status,
});
export type HorseInput = typeof HorseInput.Type;

export const EditableHorse = Schema.Struct({
  ...HorseInput.fields,
  id: Schema.Number,
  slug: Schema.String,
});
export type EditableHorse = typeof EditableHorse.Type;

export const MyHorse = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  name: Schema.String,
  role: HorseRole,
  image: Schema.NullOr(Schema.String),
  status: Status,
  resultCount: Schema.Number,
});
export type MyHorse = typeof MyHorse.Type;

export const PostInput = Schema.Struct({
  title: required(140),
  body: required(20_000),
  language: Locale,
  image: Schema.NullOr(ImageUrl),
  /** One of the seller's horses the post is about. */
  horseId: Schema.NullOr(Schema.Number),
  status: Status,
});
export type PostInput = typeof PostInput.Type;

export const EditablePost = Schema.Struct({
  ...PostInput.fields,
  id: Schema.Number,
  slug: Schema.String,
  publishedAt: Schema.String,
});
export type EditablePost = typeof EditablePost.Type;

export const MyPost = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  title: Schema.String,
  image: Schema.NullOr(Schema.String),
  status: Status,
  publishedAt: Schema.String,
});
export type MyPost = typeof MyPost.Type;

/* ------------------------------------------------------------------------------------------------
 * A stand in the village, and its products
 * ---------------------------------------------------------------------------------------------- */

export const ShopInput = Schema.Struct({
  name: Schema.String.pipe(Schema.check(Schema.isMinLength(2), Schema.isMaxLength(80))),
  kind: ShopKind,
  tagline: text(140),
  about: text(6000),
  language: Locale,
  cover: Schema.NullOr(ImageUrl),
  logo: Schema.NullOr(ImageUrl),
  country: CountryCode,
  city: optionalText(80),
  languages: Languages,
  /** In euros, per order. */
  shippingFee: between(0, 10_000),
  freeShippingOver: optionalNumber(0, 1_000_000),
  shipDaysMin: between(0, 120),
  shipDaysMax: between(0, 120),
  /** Empty: worldwide. */
  shipsTo: Countries,
  returnDays: between(0, 365),
  status: Status,
});
export type ShopInput = typeof ShopInput.Type;

export const EditableShop = Schema.Struct({
  ...ShopInput.fields,
  slug: Schema.String,
  /** Its place on the show ground, given when it opens. */
  stand: Schema.String,
});
export type EditableShop = typeof EditableShop.Type;

export const ProductInput = Schema.Struct({
  name: required(120),
  description: text(8000),
  language: Locale,
  department: Department,
  /** In euros, VAT included. */
  price: between(0, 1_000_000),
  wasPrice: optionalNumber(0, 1_000_000),
  images: Images,
  options: Schema.Array(ProductOption).pipe(Schema.check(Schema.isMaxLength(7))),
  monogramFee: optionalNumber(0, 10_000),
  /** Null: made to order, in `makeDays`. */
  stock: optionalNumber(0, 100_000),
  makeDays: optionalNumber(0, 365),
  status: Status,
});
export type ProductInput = typeof ProductInput.Type;

export const EditableProduct = Schema.Struct({
  ...ProductInput.fields,
  id: Schema.Number,
  slug: Schema.String,
});
export type EditableProduct = typeof EditableProduct.Type;

export const MyProduct = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  name: Schema.String,
  image: Schema.NullOr(Schema.String),
  price: Schema.Number,
  stock: Schema.NullOr(Schema.Number),
  status: Status,
});
export type MyProduct = typeof MyProduct.Type;

export const MyShop = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  stand: Schema.String,
  cover: Schema.NullOr(Schema.String),
  status: Status,
});
export type MyShop = typeof MyShop.Type;

/** Everything the seller has, for the dashboard. */
export const Dashboard = Schema.Struct({
  account: Account,
  listings: Schema.Array(MyListing),
  horses: Schema.Array(MyHorse),
  posts: Schema.Array(MyPost),
  shop: Schema.NullOr(MyShop),
  products: Schema.Array(MyProduct),
});
export type Dashboard = typeof Dashboard.Type;

export const Upload = Schema.Struct({ url: Schema.String });
export type Upload = typeof Upload.Type;
