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
  SEMEN,
  SORTS,
  SUITABILITIES,
  TRAITS,
  LIVING,
  VEHICLE_FEATURES,
  VEHICLE_TYPES,
} from "./vocabulary";
import {
  DELIVERY_METHODS,
  DEPARTMENTS,
  OPTION_NAMES,
  PAYMENT_METHODS,
  PRODUCT_SORTS,
  SHOP_KINDS,
} from "./village";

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
export const Trait = Schema.Literals(TRAITS);
export const VehicleType = Schema.Literals(VEHICLE_TYPES);
export const Living = Schema.Literals(LIVING);
export const VehicleFeature = Schema.Literals(VEHICLE_FEATURES);
export const Semen = Schema.Literals(SEMEN);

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

/** What a listing card needs. Horse fields are null for transport, and the other way round. */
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
  /** The highest class the horse has jumped at shows, in cm (130 = 1.30 m). */
  levelCompetedCm: Schema.NullOr(Schema.Number),
  sire: Schema.NullOr(Schema.String),
  damSire: Schema.NullOr(Schema.String),
  /** The price is plus VAT (a business seller). */
  plusVat: Schema.Boolean,
  condition: Schema.NullOr(Condition),
  vehicleType: Schema.NullOr(VehicleType),
  horseCapacity: Schema.NullOr(Schema.Number),
  vehicleYear: Schema.NullOr(Schema.Number),
  mileageKm: Schema.NullOr(Schema.Number),
  living: Schema.NullOr(Living),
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
  /** The height it is schooled over at home, in cm. */
  levelSchooledCm: Schema.NullOr(Schema.Number),
  dam: Schema.NullOr(Schema.String),
  sireSire: Schema.NullOr(Schema.String),
  sireDam: Schema.NullOr(Schema.String),
  damDam: Schema.NullOr(Schema.String),
  /** The dam line ("stam"), e.g. "Holsteiner Stamm 776". */
  damLine: Schema.NullOr(Schema.String),
  breeder: Schema.NullOr(Schema.String),
  traits: Schema.Array(Trait),
  /** Whether X-rays / a vet check are available to buyers (null: not stated). */
  xrays: Schema.NullOr(Schema.Boolean),
  vetCheck: Schema.NullOr(Schema.Boolean),
  /** Whether a trial ride is possible (null: not stated). */
  trial: Schema.NullOr(Schema.Boolean),
  gvwKg: Schema.NullOr(Schema.Number),
  payloadKg: Schema.NullOr(Schema.Number),
  make: Schema.NullOr(Schema.String),
  builder: Schema.NullOr(Schema.String),
  berths: Schema.NullOr(Schema.Number),
  features: Schema.Array(VehicleFeature),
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
  /** Sire's name, or part of it. */
  sire: Schema.optional(Schema.String),
  /** The level competed, in cm. */
  levelMin: Schema.optional(Schema.FiniteFromString),
  levelMax: Schema.optional(Schema.FiniteFromString),
  trait: Schema.optional(Trait),
  trial: Schema.optional(Flag),
  vehicleType: Schema.optional(VehicleType),
  /** At least this many horses. */
  capacityMin: Schema.optional(Schema.FiniteFromString),
  living: Schema.optional(Living),
  yearMin: Schema.optional(Schema.FiniteFromString),
  mileageMax: Schema.optional(Schema.FiniteFromString),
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
  /** Horses by the level they have competed at, in cm. */
  levels: Schema.Array(FacetCount),
  /** The most common sires among the horses for sale. */
  sires: Schema.Array(FacetCount),
  vehicleTypes: Schema.Array(FacetCount),
  /** Horses for sale aged YOUNG_MAX_AGE or under. */
  young: Schema.Number,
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
  sire: Schema.NullOr(Schema.String),
  damSire: Schema.NullOr(Schema.String),
  /** The highest class it has jumped, in cm. */
  levelCm: Schema.NullOr(Schema.Number),
  /** A stallion's stud fee; null when not at stud or on request. */
  studFee: Schema.NullOr(Schema.Number),
  studCurrency: Schema.NullOr(Currency),
  semen: Schema.Array(Semen),
  resultCount: Schema.Number,
  /** Wins in its record. */
  wins: Schema.Number,
});
export type HorseSummary = typeof HorseSummary.Type;

/** A horse's profile page. */
export const Horse = Schema.Struct({
  ...HorseSummary.fields,
  studbook: Schema.NullOr(Schema.String),
  dam: Schema.NullOr(Schema.String),
  sireSire: Schema.NullOr(Schema.String),
  sireDam: Schema.NullOr(Schema.String),
  damDam: Schema.NullOr(Schema.String),
  damLine: Schema.NullOr(Schema.String),
  description: Schema.String,
  language: Locale,
  images: Schema.Array(Schema.String),
  photoCredits: Schema.Array(PhotoCredit),
  results: Schema.Array(HorseResult),
  seller: SellerSummary,
});
export type Horse = typeof Horse.Type;

/** A stallion at stud, across the stables: for the stallions page. */
export const Stallion = Schema.Struct({
  ...HorseSummary.fields,
  studbook: Schema.NullOr(Schema.String),
  stable: Schema.Struct({
    slug: Schema.String,
    name: Schema.String,
    country: Schema.NullOr(Schema.String),
    avatar: Schema.NullOr(Schema.String),
  }),
});
export type Stallion = typeof Stallion.Type;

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
 * The village: stands at the show ground, their products, the bag and orders.
 * Prices are in euros, the village's currency; the app shows an estimate in the visitor's.
 * ---------------------------------------------------------------------------------------------- */

export const ShopKind = Schema.Literals(SHOP_KINDS);
export const Department = Schema.Literals(DEPARTMENTS);
export const OptionName = Schema.Literals(OPTION_NAMES);
export const DeliveryMethod = Schema.Literals(DELIVERY_METHODS);
export const PaymentMethod = Schema.Literals(PAYMENT_METHODS);
export const ProductSort = Schema.Literals(PRODUCT_SORTS);

/** How a stand delivers: its prices are in euros. */
export const ShopDelivery = Schema.Struct({
  /** Shipping to an address, per order from this stand. */
  shippingFee: Schema.Number,
  /** Orders from this stand of at least this much ship free; null: never free. */
  freeShippingOver: Schema.NullOr(Schema.Number),
  /** Working days to dispatch and deliver an address order. */
  shipDaysMin: Schema.Number,
  shipDaysMax: Schema.Number,
  /** Countries the stand ships to (ISO codes); empty means worldwide. */
  shipsTo: Schema.Array(Schema.String),
  /** Days to return an unused item; 0: no returns. */
  returnDays: Schema.Number,
});
export type ShopDelivery = typeof ShopDelivery.Type;

/** A stand in the village's list. */
export const ShopCard = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  kind: ShopKind,
  tagline: Schema.String,
  /** The language the stand wrote its tagline and about text in. */
  language: Locale,
  country: Schema.String,
  city: Schema.NullOr(Schema.String),
  logo: Schema.NullOr(Schema.String),
  cover: Schema.NullOr(Schema.String),
  /** Where it stands on the show ground, e.g. "B 14". */
  stand: Schema.String,
  verified: Schema.Boolean,
  rating: Schema.NullOr(Schema.Number),
  reviewCount: Schema.Number,
  productCount: Schema.Number,
  /** Departments it sells in, most products first. */
  departments: Schema.Array(Department),
  /** A few product photos, for its card. */
  previews: Schema.Array(Schema.String),
  /** A sample stand that shows how the village works; nothing is really sold. */
  demo: Schema.Boolean,
});
export type ShopCard = typeof ShopCard.Type;

/** A stand's page. */
export const Shop = Schema.Struct({
  ...ShopCard.fields,
  about: Schema.String,
  coverCredit: Schema.NullOr(PhotoCredit),
  languages: Schema.Array(Schema.String),
  founded: Schema.NullOr(Schema.Number),
  website: Schema.NullOr(Schema.String),
  delivery: ShopDelivery,
});
export type Shop = typeof Shop.Type;

/** A product's choice: its name and the values to pick from. */
export const ProductOption = Schema.Struct({
  name: OptionName,
  values: Schema.Array(Schema.String),
});
export type ProductOption = typeof ProductOption.Type;

/** A product on a card. */
export const ProductSummary = Schema.Struct({
  slug: Schema.String,
  name: Schema.String,
  department: Department,
  /** In euros. */
  price: Schema.Number,
  /** The price before a reduction, in euros; null when not reduced. */
  wasPrice: Schema.NullOr(Schema.Number),
  image: Schema.NullOr(Schema.String),
  /** Its second photo (another colour or angle), shown when the card is hovered. */
  altImage: Schema.NullOr(Schema.String),
  /** Units in stock; null: made to order. */
  stock: Schema.NullOr(Schema.Number),
  featured: Schema.Boolean,
  shop: Schema.Struct({ slug: Schema.String, name: Schema.String, stand: Schema.String }),
  /** The colours it comes in, as the stand names them, for swatches on its card. */
  colours: Schema.Array(Schema.String),
});
export type ProductSummary = typeof ProductSummary.Type;

/** A product's page. */
export const Product = Schema.Struct({
  ...ProductSummary.fields,
  description: Schema.String,
  /** The language the stand wrote the name and description in. */
  language: Locale,
  images: Schema.Array(Schema.String),
  photoCredits: Schema.Array(PhotoCredit),
  options: Schema.Array(ProductOption),
  /** A monogram can be added, for this much (euros); null: no personalisation. */
  monogramFee: Schema.NullOr(Schema.Number),
  /** Working days to make a made-to-order product before it ships. */
  makeDays: Schema.NullOr(Schema.Number),
  shopDelivery: ShopDelivery,
});
export type Product = typeof Product.Type;

export const ProductQuery = Schema.Struct({
  q: Schema.optional(Schema.String),
  department: Schema.optional(Department),
  shop: Schema.optional(Schema.String),
  sort: Schema.optional(ProductSort),
  page: Schema.optional(Schema.FiniteFromString),
});
export type ProductQuery = typeof ProductQuery.Type;

export const ProductPage = Schema.Struct({
  items: Schema.Array(ProductSummary),
  total: Schema.Number,
  page: Schema.Number,
  pages: Schema.Number,
});
export type ProductPage = typeof ProductPage.Type;

/** A department of the village, with how many products it has and a photo of one. */
export const DepartmentCount = Schema.Struct({
  department: Department,
  count: Schema.Number,
  image: Schema.NullOr(Schema.String),
});
export type DepartmentCount = typeof DepartmentCount.Type;

/** The village's front page: its stands, departments and a few picks. */
export const VillageOverview = Schema.Struct({
  shops: Schema.Array(ShopCard),
  departments: Schema.Array(DepartmentCount),
  picks: Schema.Array(ProductSummary),
});
export type VillageOverview = typeof VillageOverview.Type;

/** One line of the bag, as the browser keeps it. */
export const BagLine = Schema.Struct({
  shop: Schema.String,
  product: Schema.String,
  /** The chosen value of each of the product's options, by option name. */
  options: Schema.Record(Schema.String, Schema.String),
  monogram: Schema.optional(Schema.String),
  quantity: Schema.Number,
});
export type BagLine = typeof BagLine.Type;

/** Asks the server to price a bag: lines plus how it is delivered and where to. */
export const QuoteRequest = Schema.Struct({
  lines: Schema.Array(BagLine),
  delivery: DeliveryMethod,
  /** For shipping: the country it ships to. */
  country: Schema.optional(Schema.String),
});
export type QuoteRequest = typeof QuoteRequest.Type;

/** Why a bag line can't be bought as it is. */
export const LineProblem = Schema.Literals([
  "unavailable",
  "option",
  "monogram",
  "stock",
  "ships-to",
]);
export type LineProblem = typeof LineProblem.Type;

/** A priced bag line. */
export const QuoteLine = Schema.Struct({
  ...BagLine.fields,
  /** Null when the product no longer exists. */
  name: Schema.NullOr(Schema.String),
  image: Schema.NullOr(Schema.String),
  unitPrice: Schema.Number,
  /** Unit price plus monogram, times quantity. */
  total: Schema.Number,
  problem: Schema.NullOr(LineProblem),
});
export type QuoteLine = typeof QuoteLine.Type;

/** A stand's part of a priced bag: its lines and how they reach the buyer. */
export const QuoteGroup = Schema.Struct({
  shop: Schema.Struct({
    slug: Schema.String,
    name: Schema.String,
    stand: Schema.String,
    logo: Schema.NullOr(Schema.String),
  }),
  lines: Schema.Array(QuoteLine),
  subtotal: Schema.Number,
  shipping: Schema.Number,
  /** How much more ships this stand's part free; null when it already does or never can. */
  freeShippingGap: Schema.NullOr(Schema.Number),
  /** Expected delivery window (ISO dates), for shipping and made-to-order items. */
  readyFrom: Schema.String,
  readyBy: Schema.String,
});
export type QuoteGroup = typeof QuoteGroup.Type;

export const Quote = Schema.Struct({
  groups: Schema.Array(QuoteGroup),
  delivery: DeliveryMethod,
  country: Schema.NullOr(Schema.String),
  itemCount: Schema.Number,
  subtotal: Schema.Number,
  shipping: Schema.Number,
  /** Prices include VAT. */
  total: Schema.Number,
  /** Whether every line can be bought. */
  ok: Schema.Boolean,
});
export type Quote = typeof Quote.Type;

/** Places an order. In test mode: nothing is charged and no personal data is stored. */
export const OrderRequest = Schema.Struct({
  ...QuoteRequest.fields,
  payment: PaymentMethod,
});
export type OrderRequest = typeof OrderRequest.Type;

export const Order = Schema.Struct({
  ...Quote.fields,
  /** e.g. "EQ-7K3QX9". */
  number: Schema.String,
  payment: PaymentMethod,
  placedAt: Schema.String,
});
export type Order = typeof Order.Type;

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
