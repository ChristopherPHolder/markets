/**
 * The fixed vocabulary of the village: the stands at the show ground and what they sell.
 * Values are stable English slugs, stored in the database and used in URLs; their labels are
 * translated in `src/app/i18n/messages/*.ts`.
 */

/** What a stand is, as the village map groups them. */
export const SHOP_KINDS = [
  "saddlery",
  "rider",
  "horse-care",
  "feed",
  "stable",
  "lifestyle",
] as const;
export type ShopKind = (typeof SHOP_KINDS)[number];

/** Departments, across stands: what a product is. Also the filter on the village's shop. */
export const DEPARTMENTS = [
  "saddles",
  "bridles-bits",
  "girths-pads",
  "boots-bandages",
  "rugs",
  "fly-protection",
  "grooming",
  "helmets",
  "show-wear",
  "breeches",
  "riding-boots",
  "gloves-accessories",
  "feed-supplements",
  "first-aid",
  "stable-yard",
  "gifts-art",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const isDepartment = (value: unknown): value is Department =>
  typeof value === "string" && (DEPARTMENTS as ReadonlyArray<string>).includes(value);

/** A product's choices. Values are the stand's own (sizes like `17.5"` or `6'3"`, colours). */
export const OPTION_NAMES = [
  "size",
  "colour",
  "seat-size",
  "tree-width",
  "flap",
  "length",
  "weight",
] as const;
export type OptionName = (typeof OPTION_NAMES)[number];

/**
 * How an order reaches the buyer: collected at the stand, brought to their stable on the
 * show ground, or shipped to an address.
 */
export const DELIVERY_METHODS = ["collect", "stable", "ship"] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

/** Payment methods offered at checkout. The village takes no payments yet: all test mode. */
export const PAYMENT_METHODS = ["card", "paypal", "klarna", "ideal", "apple-pay"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PRODUCT_SORTS = ["featured", "price-asc", "price-desc", "newest"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

/** The most of one product a bag can hold. */
export const MAX_QUANTITY = 10;
/** The most lines a bag can hold. */
export const MAX_LINES = 40;
/** Longest monogram, in characters. */
export const MAX_MONOGRAM = 12;
