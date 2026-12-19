import { Schema } from "effect";
import { Category, Currency, HorseResult, Listing, SaleStatus } from "./domain";

/**
 * Buyer tools: enquiries to sellers, the watchlist, comparing horses and saved searches.
 * Equine sells nothing itself: an enquiry goes to the stable, dealer or stand that listed the
 * horse, vehicle or product, and the sale is between the buyer and them.
 */

/** Longest message a buyer or a seller can send. */
export const MAX_MESSAGE = 2000;
/** Most horses side by side on the compare page. */
export const MAX_COMPARE = 4;
/** Most items one watchlist keeps. */
export const MAX_WATCHLIST = 200;
/** Most saved searches per account. */
export const MAX_SAVED_SEARCHES = 30;
/** Messages one email or one IP address can send in `RATE_WINDOW_MINUTES`. */
export const MAX_MESSAGES_PER_EMAIL = 5;
export const MAX_MESSAGES_PER_IP = 10;
export const RATE_WINDOW_MINUTES = 60;

const text = (max: number) => Schema.String.pipe(Schema.check(Schema.isMaxLength(max)));
const required = (max: number) =>
  Schema.String.pipe(Schema.check(Schema.isMaxLength(max), Schema.isPattern(/\S/)));
const Email = Schema.String.pipe(
  Schema.check(Schema.isMaxLength(200), Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)),
);

/* ------------------------------------------------------------------------------------------------
 * Enquiries
 * ---------------------------------------------------------------------------------------------- */

/** What an enquiry is about: a listing, a horse in a store (at stud, say) or a village stand. */
export const EnquiryKind = Schema.Literals(["listing", "horse", "shop"]);
export type EnquiryKind = typeof EnquiryKind.Type;

export const EnquiryInput = Schema.Struct({
  kind: EnquiryKind,
  /** The listing's, horse's or stand's slug. */
  slug: text(200),
  /** For a horse: its stable's slug. */
  parent: Schema.optional(text(200)),
  name: required(80),
  email: Email,
  phone: Schema.NullOr(text(40)),
  message: required(MAX_MESSAGE),
  /** A field people never see and leave empty; spam bots fill it in. */
  website: Schema.optional(text(500)),
});
export type EnquiryInput = typeof EnquiryInput.Type;

export const EnquirySent = Schema.Struct({
  /** The seller is a fictional demo seller: the message is kept but nobody will read it. */
  demo: Schema.Boolean,
  /** The conversation, when the buyer is signed in and can follow it in their account. */
  threadId: Schema.NullOr(Schema.Number),
});
export type EnquirySent = typeof EnquirySent.Type;

export const EnquiryRole = Schema.Literals(["seller", "buyer"]);
export type EnquiryRole = typeof EnquiryRole.Type;

/** A conversation in the inbox: the seller's (received) or the buyer's (sent). */
export const EnquirySummary = Schema.Struct({
  id: Schema.Number,
  kind: EnquiryKind,
  /** The signed-in person's side of it. */
  role: EnquiryRole,
  subjectTitle: Schema.String,
  /** Where the listing, horse or stand lives, after the language: "listing/<slug>". */
  subjectPath: Schema.String,
  image: Schema.NullOr(Schema.String),
  /** The buyer's name for the seller; the seller's name for the buyer. */
  otherName: Schema.String,
  demo: Schema.Boolean,
  lastMessage: Schema.String,
  lastAuthor: EnquiryRole,
  lastMessageAt: Schema.String,
  /** Messages from the other side since this side last opened the conversation. */
  unread: Schema.Number,
});
export type EnquirySummary = typeof EnquirySummary.Type;

export const EnquiryMessage = Schema.Struct({
  id: Schema.Number,
  author: EnquiryRole,
  body: Schema.String,
  createdAt: Schema.String,
});
export type EnquiryMessage = typeof EnquiryMessage.Type;

export const EnquiryThread = Schema.Struct({
  ...EnquirySummary.fields,
  sellerName: Schema.String,
  sellerSlug: Schema.NullOr(Schema.String),
  buyerName: Schema.String,
  /** The buyer's contact details, for the seller only. */
  buyerEmail: Schema.NullOr(Schema.String),
  buyerPhone: Schema.NullOr(Schema.String),
  /** The buyer wrote without an account: a seller's reply also goes to their email. */
  guest: Schema.Boolean,
  messages: Schema.Array(EnquiryMessage),
});
export type EnquiryThread = typeof EnquiryThread.Type;

export const Inbox = Schema.Struct({
  /** Enquiries buyers sent the signed-in seller. */
  received: Schema.Array(EnquirySummary),
  /** Enquiries the signed-in buyer sent. */
  sent: Schema.Array(EnquirySummary),
});
export type Inbox = typeof Inbox.Type;

/** Unread messages, for the badges in the header and the account. */
export const Unread = Schema.Struct({
  received: Schema.Number,
  sent: Schema.Number,
});
export type Unread = typeof Unread.Type;

export const ReplyInput = Schema.Struct({ message: required(MAX_MESSAGE) });
export type ReplyInput = typeof ReplyInput.Type;

/* ------------------------------------------------------------------------------------------------
 * The watchlist
 * ---------------------------------------------------------------------------------------------- */

export const WatchKind = Schema.Literals(["listing", "horse", "product"]);
export type WatchKind = typeof WatchKind.Type;

/**
 * An item on the watchlist: a listing (its slug), a horse in a store (the stable's slug and
 * the horse's) or a product (the stand's slug and the product's).
 */
export const WatchRef = Schema.Struct({
  kind: WatchKind,
  /** The stable or the stand; empty for a listing. */
  parent: text(200),
  slug: text(200),
});
export type WatchRef = typeof WatchRef.Type;

/** A watched item and what it was like when saved. */
export const WatchEntry = Schema.Struct({
  ...WatchRef.fields,
  /** In euros; null when on request or not for sale. */
  savedPrice: Schema.NullOr(Schema.Number),
  savedStatus: Schema.NullOr(SaleStatus),
  savedAt: Schema.String,
});
export type WatchEntry = typeof WatchEntry.Type;

export const WatchTab = Schema.Literals(["horses", "transport", "products"]);
export type WatchTab = typeof WatchTab.Type;

/** A watched item as it is now, for the watchlist page. */
export const WatchItem = Schema.Struct({
  ...WatchEntry.fields,
  /** False when it has been taken down. */
  found: Schema.Boolean,
  tab: WatchTab,
  title: Schema.String,
  /** The seller, stable or stand. */
  owner: Schema.String,
  image: Schema.NullOr(Schema.String),
  /** Its page, after the language: "listing/<slug>". */
  path: Schema.String,
  price: Schema.NullOr(Schema.Number),
  currency: Currency,
  /** The price now, in euros, to compare with `savedPrice`. */
  priceEur: Schema.NullOr(Schema.Number),
  /** Null for a horse that isn't for sale. A product out of stock is sold. */
  status: Schema.NullOr(SaleStatus),
  demo: Schema.Boolean,
});
export type WatchItem = typeof WatchItem.Type;

export const WatchEntries = Schema.Struct({
  items: Schema.Array(WatchEntry).pipe(Schema.check(Schema.isMaxLength(MAX_WATCHLIST))),
});
export type WatchEntries = typeof WatchEntries.Type;

/* ------------------------------------------------------------------------------------------------
 * Comparing horses
 * ---------------------------------------------------------------------------------------------- */

/** A horse for sale on the compare page: its listing, with its record from the store. */
export const CompareItem = Schema.Struct({
  ...Listing.fields,
  resultCount: Schema.Number,
  /** Its best placing, highest class first. */
  bestResult: Schema.NullOr(HorseResult),
});
export type CompareItem = typeof CompareItem.Type;

/* ------------------------------------------------------------------------------------------------
 * Saved searches
 * ---------------------------------------------------------------------------------------------- */

export const SearchCategory = Category;

export const SavedSearchInput = Schema.Struct({
  category: SearchCategory,
  name: required(120),
  /** The search page's query string, without page and sort: "levelMin=135&breed=holsteiner". */
  query: text(1000),
});
export type SavedSearchInput = typeof SavedSearchInput.Type;

export const RenameInput = Schema.Struct({ name: required(120) });
export type RenameInput = typeof RenameInput.Type;

export const SavedSearch = Schema.Struct({
  id: Schema.Number,
  category: SearchCategory,
  name: Schema.String,
  query: Schema.String,
  createdAt: Schema.String,
  lastSeenAt: Schema.String,
  /** Listings it finds now. */
  total: Schema.Number,
  /** Of those, listed since the buyer last ran it. */
  newCount: Schema.Number,
});
export type SavedSearch = typeof SavedSearch.Type;
