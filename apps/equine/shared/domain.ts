import { Schema } from "effect";
import { CURRENCIES } from "./currency";
import { LOCALES } from "./locales";
import {
  CATEGORIES,
  COLORS,
  CONDITIONS,
  DISCIPLINES,
  HORSE_ROLES,
  LEVELS,
  SALE_STATUSES,
  SELLER_TYPES,
  SEXES,
  SORTS,
  SUITABILITIES,
} from "./vocabulary";

/* ------------------------------------------------------------------------------------------------
 * Vocabulary
 * ---------------------------------------------------------------------------------------------- */

export const Category = Schema.Literals(CATEGORIES);
export const Sex = Schema.Literals(SEXES);
export const Color = Schema.Literals(COLORS);
export const Discipline = Schema.Literals(DISCIPLINES);
export const Level = Schema.Literals(LEVELS);
export const Suitability = Schema.Literals(SUITABILITIES);
export const SaleStatus = Schema.Literals(SALE_STATUSES);
export const SellerType = Schema.Literals(SELLER_TYPES);
export const Condition = Schema.Literals(CONDITIONS);
export const Currency = Schema.Literals(CURRENCIES);
export const Locale = Schema.Literals(LOCALES);
export const Sort = Schema.Literals(SORTS);
export const HorseRole = Schema.Literals(HORSE_ROLES);

/** ISO 3166-1 alpha-2 country code. */
export const CountryCode = Schema.String.pipe(Schema.check(Schema.isPattern(/^[A-Z]{2}$/)));

/* ------------------------------------------------------------------------------------------------
 * Sellers
 * ---------------------------------------------------------------------------------------------- */

/** A seller as shown next to their listings. */
export const SellerSummary = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  type: SellerType,
  country: Schema.NullOr(Schema.String),
  avatar: Schema.NullOr(Schema.String),
  /** Identity checked by the site. */
  verified: Schema.Boolean,
  /** Languages the seller answers messages in. */
  languages: Schema.Array(Schema.String),
  listingCount: Schema.Number,
  createdAt: Schema.String,
});
export type SellerSummary = typeof SellerSummary.Type;

/* ------------------------------------------------------------------------------------------------
 * Listings
 * ---------------------------------------------------------------------------------------------- */

/** Credit for a photo that isn't the seller's own (the demo listings' freely licensed photos). */
export const PhotoCredit = Schema.Struct({
  author: Schema.String,
  license: Schema.String,
  source: Schema.String,
});
export type PhotoCredit = typeof PhotoCredit.Type;

/** What a listing card needs. Horse fields are null for tack, transport and property. */
export const ListingSummary = Schema.Struct({
  id: Schema.Number,
  slug: Schema.String,
  category: Category,
  title: Schema.String,
  /** The seller's price in their currency; null when the price is on request. */
  price: Schema.NullOr(Schema.Number),
  currency: Currency,
  country: Schema.String,
  region: Schema.NullOr(Schema.String),
  image: Schema.NullOr(Schema.String),
  imageCount: Schema.Number,
  hasVideo: Schema.Boolean,
  saleStatus: SaleStatus,
  featured: Schema.Boolean,
  /** A sample listing that shows how the site works; nothing is actually for sale. */
  demo: Schema.Boolean,
  breed: Schema.NullOr(Schema.String),
  sex: Schema.NullOr(Sex),
  birthYear: Schema.NullOr(Schema.Number),
  heightCm: Schema.NullOr(Schema.Number),
  color: Schema.NullOr(Color),
  disciplines: Schema.Array(Discipline),
  condition: Schema.NullOr(Condition),
  createdAt: Schema.String,
});
export type ListingSummary = typeof ListingSummary.Type;

/** A full listing, for its page. */
export const Listing = Schema.Struct({
  ...ListingSummary.fields,
  description: Schema.String,
  /** The language the seller wrote the title and description in. */
  language: Locale,
  city: Schema.NullOr(Schema.String),
  horseName: Schema.NullOr(Schema.String),
  studbook: Schema.NullOr(Schema.String),
  level: Schema.NullOr(Level),
  suitability: Schema.Array(Suitability),
  sire: Schema.NullOr(Schema.String),
  dam: Schema.NullOr(Schema.String),
  damSire: Schema.NullOr(Schema.String),
  /** Whether X-rays / a vet check are available to buyers (null: not stated). */
  xrays: Schema.NullOr(Schema.Boolean),
  vetCheck: Schema.NullOr(Schema.Boolean),
  images: Schema.Array(Schema.String),
  /** YouTube or Vimeo links. */
  videos: Schema.Array(Schema.String),
  photoCredits: Schema.Array(PhotoCredit),
  views: Schema.Number,
  updatedAt: Schema.String,
  seller: SellerSummary,
  /** The horse's profile in the seller's store, if the listing is for one of their horses. */
  horseSlug: Schema.NullOr(Schema.String),
});
export type Listing = typeof Listing.Type;

const Flag = Schema.Literals(["true"]);

/** Search filters (all optional), as accepted by the search endpoint and found in the URL. */
export const ListingQuery = Schema.Struct({
  q: Schema.optional(Schema.String),
  category: Schema.optional(Category),
  breed: Schema.optional(Schema.String),
  discipline: Schema.optional(Discipline),
  sex: Schema.optional(Sex),
  color: Schema.optional(Color),
  level: Schema.optional(Level),
  suitability: Schema.optional(Suitability),
  country: Schema.optional(CountryCode),
  condition: Schema.optional(Condition),
  seller: Schema.optional(Schema.String),
  /** Age in years. */
  ageMin: Schema.optional(Schema.FiniteFromString),
  ageMax: Schema.optional(Schema.FiniteFromString),
  /** Height in centimetres. */
  heightMin: Schema.optional(Schema.FiniteFromString),
  heightMax: Schema.optional(Schema.FiniteFromString),
  /** Price range, in `currency` (default EUR). Listings on request never match a range. */
  priceMin: Schema.optional(Schema.FiniteFromString),
  priceMax: Schema.optional(Schema.FiniteFromString),
  currency: Schema.optional(Currency),
  video: Schema.optional(Flag),
  xrays: Schema.optional(Flag),
  /** Include sold listings (hidden by default). */
  sold: Schema.optional(Flag),
  sort: Schema.optional(Sort),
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

export const FacetCount = Schema.Struct({ value: Schema.String, count: Schema.Number });
export type FacetCount = typeof FacetCount.Type;

/** How many published listings each filter option has; labels are translated by the app. */
export const Facets = Schema.Struct({
  categories: Schema.Array(FacetCount),
  breeds: Schema.Array(FacetCount),
  disciplines: Schema.Array(FacetCount),
  countries: Schema.Array(FacetCount),
});
export type Facets = typeof Facets.Type;

/* ------------------------------------------------------------------------------------------------
 * Stores: a seller's page, their horses, results and news
 * ---------------------------------------------------------------------------------------------- */

/** A seller in the directory of stores. */
export const StoreCard = Schema.Struct({
  ...SellerSummary.fields,
  tagline: Schema.NullOr(Schema.String),
  /** The language the seller wrote their tagline and about text in. */
  bioLanguage: Locale,
  cover: Schema.NullOr(Schema.String),
  region: Schema.NullOr(Schema.String),
  horseCount: Schema.Number,
  /** A sample store that shows how the site works; the seller is fictional. */
  demo: Schema.Boolean,
});
export type StoreCard = typeof StoreCard.Type;

/** A seller's store page. */
export const Store = Schema.Struct({
  ...StoreCard.fields,
  bio: Schema.NullOr(Schema.String),
  coverCredit: Schema.NullOr(PhotoCredit),
  city: Schema.NullOr(Schema.String),
  founded: Schema.NullOr(Schema.Number),
  website: Schema.NullOr(Schema.String),
  resultCount: Schema.Number,
  postCount: Schema.Number,
});
export type Store = typeof Store.Type;

export const SellerQuery = Schema.Struct({
  q: Schema.optional(Schema.String),
  type: Schema.optional(SellerType),
  country: Schema.optional(CountryCode),
  page: Schema.optional(Schema.FiniteFromString),
});
export type SellerQuery = typeof SellerQuery.Type;

export const StorePage = Schema.Struct({
  items: Schema.Array(StoreCard),
  total: Schema.Number,
  page: Schema.Number,
  pages: Schema.Number,
});
export type StorePage = typeof StorePage.Type;

/** One line of a horse's competition record. */
export const HorseResult = Schema.Struct({
  date: Schema.String,
  event: Schema.String,
  country: Schema.NullOr(Schema.String),
  discipline: Discipline,
  /** The class or level as the show names it ("1.35 m", "Grand Prix"). */
  className: Schema.NullOr(Schema.String),
  /** 1 for a win; null when not placed. */
  placing: Schema.NullOr(Schema.Number),
  score: Schema.NullOr(Schema.String),
});
export type HorseResult = typeof HorseResult.Type;

/** A result in a store's list, across all of its horses. */
export const StoreResult = Schema.Struct({
  ...HorseResult.fields,
  horseSlug: Schema.String,
  horseName: Schema.String,
});
export type StoreResult = typeof StoreResult.Type;

/** The listing of a horse that is for sale. */
export const HorseOffer = Schema.Struct({
  slug: Schema.String,
  price: Schema.NullOr(Schema.Number),
  currency: Currency,
  saleStatus: SaleStatus,
});
export type HorseOffer = typeof HorseOffer.Type;

/** A horse in a store's list. */
export const HorseSummary = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  role: HorseRole,
  breed: Schema.NullOr(Schema.String),
  sex: Schema.NullOr(Sex),
  birthYear: Schema.NullOr(Schema.Number),
  heightCm: Schema.NullOr(Schema.Number),
  color: Schema.NullOr(Color),
  disciplines: Schema.Array(Discipline),
  image: Schema.NullOr(Schema.String),
  /** Its listing, when it is for sale (or reserved). */
  offer: Schema.NullOr(HorseOffer),
  resultCount: Schema.Number,
  /** Wins in its record. */
  wins: Schema.Number,
});
export type HorseSummary = typeof HorseSummary.Type;

/** A horse's profile page. */
export const Horse = Schema.Struct({
  ...HorseSummary.fields,
  studbook: Schema.NullOr(Schema.String),
  sire: Schema.NullOr(Schema.String),
  dam: Schema.NullOr(Schema.String),
  damSire: Schema.NullOr(Schema.String),
  description: Schema.String,
  language: Locale,
  images: Schema.Array(Schema.String),
  photoCredits: Schema.Array(PhotoCredit),
  results: Schema.Array(HorseResult),
  seller: SellerSummary,
});
export type Horse = typeof Horse.Type;

/** A news post in a store's list. */
export const PostSummary = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  excerpt: Schema.String,
  language: Locale,
  image: Schema.NullOr(Schema.String),
  publishedAt: Schema.String,
  /** The horse the post is about. */
  horse: Schema.NullOr(Schema.Struct({ slug: Schema.String, name: Schema.String })),
});
export type PostSummary = typeof PostSummary.Type;

export const Post = Schema.Struct({
  ...PostSummary.fields,
  body: Schema.String,
  photoCredits: Schema.Array(PhotoCredit),
  seller: SellerSummary,
});
export type Post = typeof Post.Type;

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
