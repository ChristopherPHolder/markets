import { parseJson, toBool } from "@markets/platform/db";
import { Context, Effect, Layer, Option, Schema } from "effect";
import { SqlClient, type Statement } from "effect/sql";
import {
  type EnquiryKind,
  type EnquiryMessage,
  type EnquiryRole,
  type EnquirySummary,
  type EnquiryThread,
  type Inbox,
  MAX_SAVED_SEARCHES,
  MAX_WATCHLIST,
  RATE_WINDOW_MINUTES,
  type SavedSearchInput,
  type Unread,
  type WatchEntry,
  type WatchItem,
  type WatchKind,
  type WatchRef,
  type WatchTab,
} from "../../shared/buyers";
import type { Currency } from "../../shared/currency";
import { type HorseResult, ListingQuery } from "../../shared/domain";
import type { Category, SaleStatus } from "../../shared/vocabulary";

const now = () => new Date().toISOString();

/* ------------------------------------------------------------------------------------------------
 * Enquiries
 * ---------------------------------------------------------------------------------------------- */

/** What a buyer writes about, and who gets it. */
export interface Subject {
  readonly key: string;
  readonly kind: EnquiryKind;
  readonly listingId: number | null;
  readonly horseId: number | null;
  readonly shopId: number | null;
  readonly title: string;
  readonly path: string;
  /** Null for a demo stand, which nobody runs. */
  readonly sellerId: string | null;
  readonly sellerName: string;
  readonly sellerEmail: string | null;
  /** The seller is fictional: nobody will read the message. */
  readonly demo: boolean;
}

export interface Buyer {
  /** Signed in: their account. */
  readonly id: string | null;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
}

interface SummaryRow {
  readonly id: number;
  readonly kind: EnquiryKind;
  readonly subjectTitle: string;
  readonly subjectPath: string;
  readonly sellerId: string | null;
  readonly buyerId: string | null;
  readonly buyerName: string;
  readonly sellerName: string | null;
  readonly demo: number;
  readonly lastMessageAt: string;
  readonly lastMessage: string | null;
  readonly lastAuthor: EnquiryRole | null;
  readonly unreadSeller: number;
  readonly unreadBuyer: number;
  readonly listingImages: string | null;
  readonly listingThumb: string | null;
  readonly horseImages: string | null;
  readonly shopCover: string | null;
  readonly shopLogo: string | null;
  readonly shopName: string | null;
}

const EXCERPT = 160;

const toSummary = (row: SummaryRow, role: EnquiryRole): EnquirySummary => ({
  id: row.id,
  kind: row.kind,
  role,
  subjectTitle: row.subjectTitle,
  subjectPath: row.subjectPath,
  image:
    row.listingThumb ??
    parseJson<string[]>(row.listingImages, [])[0] ??
    parseJson<string[]>(row.horseImages, [])[0] ??
    row.shopLogo ??
    row.shopCover ??
    null,
  otherName: role === "seller" ? row.buyerName : (row.sellerName ?? row.shopName ?? ""),
  demo: toBool(row.demo),
  lastMessage: (row.lastMessage ?? "").slice(0, EXCERPT),
  lastAuthor: row.lastAuthor ?? "buyer",
  lastMessageAt: row.lastMessageAt,
  unread: role === "seller" ? row.unreadSeller : row.unreadBuyer,
});

/* ------------------------------------------------------------------------------------------------
 * The watchlist
 * ---------------------------------------------------------------------------------------------- */

const refKey = (ref: WatchRef) => `${ref.kind}:${ref.parent}/${ref.slug}`;

/** A watched item as it is now, before it is merged with what it was like when saved. */
type Current = Omit<WatchItem, keyof WatchEntry>;

const tabOf = (kind: WatchKind, category: Category | null): WatchTab =>
  kind === "product" ? "products" : category === "transport" ? "transport" : "horses";

/** A results class as a height in cm, for ranking a horse's results: "1.45 m" → 145. */
export const classHeight = (className: string | null): number => {
  if (!className) return 0;
  if (/grand prix/i.test(className)) return 160;
  const metres = /(\d)[.,](\d{2})\s*m/.exec(className);
  if (metres) return Number(metres[1]) * 100 + Number(metres[2]);
  const cm = /(\d{2,3})\s*cm/.exec(className);
  return cm ? Number(cm[1]) : 0;
};

/** The best placing: highest class first, then the better place, then the latest. */
export const bestResult = (results: ReadonlyArray<HorseResult>): HorseResult | null =>
  results
    .filter((r) => r.placing !== null)
    .toSorted(
      (a, b) =>
        classHeight(b.className) - classHeight(a.className) ||
        a.placing! - b.placing! ||
        b.date.localeCompare(a.date),
    )[0] ?? null;

/** Keys a saved search's query string may hold; page and sort aren't part of a search. */
const SEARCH_KEYS = new Set(
  Object.keys(ListingQuery.fields).filter(
    (key) => !["category", "page", "perPage", "sort"].includes(key),
  ),
);

const decodeQuery = Schema.decodeUnknownOption(ListingQuery);

/**
 * A saved search's query string as a search, or none when it holds anything a search
 * doesn't take. Its parameters come back sorted, so the same search is saved the same way.
 */
export const parseSavedQuery = (
  category: Category,
  queryString: string,
): Option.Option<{ readonly query: ListingQuery; readonly normalized: string }> => {
  const params = new URLSearchParams(queryString);
  const entries: Array<[string, string]> = [];
  for (const [key, value] of params) {
    if (!SEARCH_KEYS.has(key)) continue;
    if (value.trim() === "") continue;
    entries.push([key, value.trim()]);
  }
  entries.sort(([a], [b]) => a.localeCompare(b));
  return decodeQuery({ ...Object.fromEntries(entries), category }).pipe(
    Option.map((query) => ({ query, normalized: new URLSearchParams(entries).toString() })),
  );
};

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  /* --------------------------------------------------------------------------- enquiries */

  const subject = Effect.fn("BuyersRepo.subject")(function* (
    kind: EnquiryKind,
    slug: string,
    parent: string | undefined,
  ) {
    if (kind === "listing") {
      const rows = yield* sql<{
        readonly id: number;
        readonly title: string;
        readonly demo: number;
        readonly userId: string;
        readonly userDemo: number;
        readonly email: string | null;
        readonly name: string;
      }>`
        SELECT l.id, l.title, l.demo, l.user_id, u.demo AS user_demo, u.email, u.name
        FROM listings l JOIN users u ON u.id = l.user_id
        WHERE l.slug = ${slug} AND l.status = 'published'`;
      return Option.fromNullishOr(rows[0]).pipe(
        Option.map((r): Subject => ({
          key: `listing:${r.id}`,
          kind,
          listingId: r.id,
          horseId: null,
          shopId: null,
          title: r.title,
          path: `listing/${slug}`,
          sellerId: r.userId,
          sellerName: r.name,
          sellerEmail: r.email,
          demo: toBool(r.demo) || toBool(r.userDemo),
        })),
      );
    }
    if (kind === "horse") {
      const rows = yield* sql<{
        readonly id: number;
        readonly name: string;
        readonly userId: string;
        readonly userDemo: number;
        readonly email: string | null;
        readonly sellerName: string;
      }>`
        SELECT h.id, h.name, h.user_id, u.demo AS user_demo, u.email, u.name AS seller_name
        FROM horses h JOIN users u ON u.id = h.user_id
        WHERE u.slug = ${parent ?? ""} AND h.slug = ${slug} AND h.status = 'published'`;
      return Option.fromNullishOr(rows[0]).pipe(
        Option.map((r): Subject => ({
          key: `horse:${r.id}`,
          kind,
          listingId: null,
          horseId: r.id,
          shopId: null,
          title: r.name,
          path: `stables/${parent}/horses/${slug}`,
          sellerId: r.userId,
          sellerName: r.sellerName,
          sellerEmail: r.email,
          demo: toBool(r.userDemo),
        })),
      );
    }
    const rows = yield* sql<{
      readonly id: number;
      readonly name: string;
      readonly demo: number;
      readonly userId: string | null;
      readonly userDemo: number | null;
      readonly email: string | null;
    }>`
      SELECT s.id, s.name, s.demo, s.user_id, u.demo AS user_demo, u.email
      FROM shops s LEFT JOIN users u ON u.id = s.user_id
      WHERE s.slug = ${slug} AND s.status = 'published'`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((r): Subject => ({
        key: `shop:${r.id}`,
        kind,
        listingId: null,
        horseId: null,
        shopId: r.id,
        title: r.name,
        path: `village/stands/${slug}`,
        sellerId: r.userId,
        sellerName: r.name,
        sellerEmail: r.email,
        demo: toBool(r.demo) || r.userId === null || toBool(r.userDemo),
      })),
    );
  });

  /** Messages sent under each key (an IP's hash, an email) in the current window. */
  const recentMessages = Effect.fn("BuyersRepo.recentMessages")(function* (key: string) {
    const since = new Date(Date.now() - RATE_WINDOW_MINUTES * 60_000).toISOString();
    const rows = yield* sql<{ readonly n: number }>`
      SELECT COUNT(*) AS n FROM message_events WHERE key = ${key} AND at > ${since}`;
    return rows[0]?.n ?? 0;
  });

  const recordMessage = Effect.fn("BuyersRepo.recordMessage")(function* (
    keys: ReadonlyArray<string>,
  ) {
    const at = now();
    // Old events are only needed for the window: drop them as new ones come in.
    const old = new Date(Date.now() - 24 * 3_600_000).toISOString();
    yield* sql`DELETE FROM message_events WHERE at < ${old}`;
    for (const key of keys) yield* sql`INSERT INTO message_events (key, at) VALUES (${key}, ${at})`;
  });

  /** Adds the buyer's message to their conversation about the subject, starting it if new. */
  const enquire = Effect.fn("BuyersRepo.enquire")(function* (
    s: Subject,
    buyer: Buyer,
    message: string,
  ) {
    const at = now();
    const buyerKey = buyer.id ?? `email:${buyer.email.trim().toLowerCase()}`;
    const rows = yield* sql<{ readonly id: number }>`
      INSERT INTO enquiries (subject_key, kind, listing_id, horse_id, shop_id, subject_title,
        subject_path, seller_id, demo, buyer_key, buyer_id, buyer_name, buyer_email, buyer_phone,
        buyer_read_at, last_message_at)
      VALUES (${s.key}, ${s.kind}, ${s.listingId}, ${s.horseId}, ${s.shopId}, ${s.title},
        ${s.path}, ${s.sellerId}, ${s.demo ? 1 : 0}, ${buyerKey}, ${buyer.id}, ${buyer.name.trim()},
        ${buyer.email.trim()}, ${buyer.phone?.trim() || null}, ${at}, ${at})
      ON CONFLICT (subject_key, buyer_key) DO UPDATE SET
        subject_title = excluded.subject_title,
        buyer_name = excluded.buyer_name,
        buyer_email = excluded.buyer_email,
        buyer_phone = COALESCE(excluded.buyer_phone, buyer_phone),
        buyer_read_at = excluded.buyer_read_at,
        last_message_at = excluded.last_message_at
      RETURNING id`;
    const id = rows[0]!.id;
    yield* sql`
      INSERT INTO enquiry_messages (enquiry_id, author, body, created_at)
      VALUES (${id}, 'buyer', ${message.trim()}, ${at})`;
    return id;
  });

  const summaryRows = (where: Statement.Fragment) => sql<SummaryRow>`
    SELECT e.id, e.kind, e.subject_title, e.subject_path, e.seller_id, e.buyer_id, e.buyer_name,
      e.demo, e.last_message_at,
      u.name AS seller_name, s.name AS shop_name, s.cover AS shop_cover, s.logo AS shop_logo,
      l.images AS listing_images, l.thumbnail AS listing_thumb, h.images AS horse_images,
      (SELECT m.body FROM enquiry_messages m WHERE m.enquiry_id = e.id
        ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message,
      (SELECT m.author FROM enquiry_messages m WHERE m.enquiry_id = e.id
        ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_author,
      (SELECT COUNT(*) FROM enquiry_messages m WHERE m.enquiry_id = e.id AND m.author = 'buyer'
        AND m.created_at > COALESCE(e.seller_read_at, '')) AS unread_seller,
      (SELECT COUNT(*) FROM enquiry_messages m WHERE m.enquiry_id = e.id AND m.author = 'seller'
        AND m.created_at > COALESCE(e.buyer_read_at, '')) AS unread_buyer
    FROM enquiries e
      LEFT JOIN users u ON u.id = e.seller_id
      LEFT JOIN listings l ON l.id = e.listing_id
      LEFT JOIN horses h ON h.id = e.horse_id
      LEFT JOIN shops s ON s.id = e.shop_id
    WHERE ${where}
    ORDER BY e.last_message_at DESC, e.id DESC`;

  const inbox = Effect.fn("BuyersRepo.inbox")(function* (userId: string) {
    const [received, sent] = yield* Effect.all(
      [
        summaryRows(sql.and([sql`e.seller_id = ${userId}`])),
        summaryRows(sql.and([sql`e.buyer_id = ${userId}`])),
      ],
      { concurrency: "unbounded" },
    );
    return {
      received: received.map((row) => toSummary(row, "seller")),
      sent: sent.map((row) => toSummary(row, "buyer")),
    } satisfies Inbox;
  });

  const unread = Effect.fn("BuyersRepo.unread")(function* (userId: string) {
    const rows = yield* sql<{ readonly received: number | null; readonly sent: number | null }>`
      SELECT
        (SELECT COUNT(*) FROM enquiry_messages m JOIN enquiries e ON e.id = m.enquiry_id
          WHERE e.seller_id = ${userId} AND m.author = 'buyer'
            AND m.created_at > COALESCE(e.seller_read_at, '')) AS received,
        (SELECT COUNT(*) FROM enquiry_messages m JOIN enquiries e ON e.id = m.enquiry_id
          WHERE e.buyer_id = ${userId} AND m.author = 'seller'
            AND m.created_at > COALESCE(e.buyer_read_at, '')) AS sent`;
    return { received: rows[0]?.received ?? 0, sent: rows[0]?.sent ?? 0 } satisfies Unread;
  });

  /** The conversation, if the user is its seller or its (signed-in) buyer, and their side. */
  const role = Effect.fn("BuyersRepo.role")(function* (userId: string, id: number) {
    const rows = yield* sql<{ readonly sellerId: string | null; readonly buyerId: string | null }>`
      SELECT seller_id, buyer_id FROM enquiries WHERE id = ${id}`;
    const row = rows[0];
    if (!row) return Option.none<EnquiryRole>();
    if (row.sellerId === userId) return Option.some<EnquiryRole>("seller");
    if (row.buyerId === userId) return Option.some<EnquiryRole>("buyer");
    return Option.none<EnquiryRole>();
  });

  /** The conversation for one of its two sides; opening it marks it read for that side. */
  const thread = Effect.fn("BuyersRepo.thread")(function* (userId: string, id: number) {
    const side = yield* role(userId, id);
    if (Option.isNone(side)) return Option.none<EnquiryThread>();
    const r = side.value;
    yield* r === "seller"
      ? sql`UPDATE enquiries SET seller_read_at = ${now()} WHERE id = ${id}`
      : sql`UPDATE enquiries SET buyer_read_at = ${now()} WHERE id = ${id}`;
    const [rows, details, messages] = yield* Effect.all(
      [
        summaryRows(sql.and([sql`e.id = ${id}`])),
        sql<{
          readonly buyerEmail: string;
          readonly buyerPhone: string | null;
          readonly sellerSlug: string | null;
        }>`
          SELECT e.buyer_email, e.buyer_phone, u.slug AS seller_slug
          FROM enquiries e LEFT JOIN users u ON u.id = e.seller_id WHERE e.id = ${id}`,
        sql<EnquiryMessage>`
          SELECT id, author, body, created_at FROM enquiry_messages
          WHERE enquiry_id = ${id} ORDER BY created_at, id`,
      ],
      { concurrency: "unbounded" },
    );
    const row = rows[0]!;
    const detail = details[0]!;
    const summary = toSummary(row, r);
    return Option.some<EnquiryThread>({
      ...summary,
      sellerName: row.sellerName ?? row.shopName ?? "",
      sellerSlug: detail.sellerSlug,
      buyerName: row.buyerName,
      buyerEmail: r === "seller" ? detail.buyerEmail : null,
      buyerPhone: r === "seller" ? detail.buyerPhone : null,
      guest: row.buyerId === null,
      messages,
    });
  });

  /**
   * Adds a message from one side. Returns who should hear about it: the other side's email
   * (none for demo sellers) and name.
   */
  const reply = Effect.fn("BuyersRepo.reply")(function* (
    userId: string,
    id: number,
    message: string,
  ) {
    const side = yield* role(userId, id);
    if (Option.isNone(side)) return Option.none<{ role: EnquiryRole }>();
    const at = now();
    yield* sql`
      INSERT INTO enquiry_messages (enquiry_id, author, body, created_at)
      VALUES (${id}, ${side.value}, ${message.trim()}, ${at})`;
    yield* side.value === "seller"
      ? sql`UPDATE enquiries SET last_message_at = ${at}, seller_read_at = ${at} WHERE id = ${id}`
      : sql`UPDATE enquiries SET last_message_at = ${at}, buyer_read_at = ${at} WHERE id = ${id}`;
    return Option.some({ role: side.value });
  });

  /** Who to tell about a new message: the other side's name and email. */
  const contacts = Effect.fn("BuyersRepo.contacts")(function* (id: number) {
    const rows = yield* sql<{
      readonly subjectTitle: string;
      readonly subjectPath: string;
      readonly demo: number;
      readonly buyerName: string;
      readonly buyerEmail: string;
      readonly buyerId: string | null;
      readonly sellerName: string | null;
      readonly sellerEmail: string | null;
    }>`
      SELECT e.subject_title, e.subject_path, e.demo, e.buyer_name, e.buyer_email, e.buyer_id,
        u.name AS seller_name, u.email AS seller_email
      FROM enquiries e LEFT JOIN users u ON u.id = e.seller_id WHERE e.id = ${id}`;
    return Option.fromNullishOr(rows[0]);
  });

  /* --------------------------------------------------------------------------- watchlist */

  /** The watched items as they are now. Items taken down come back with `found: false`. */
  const resolve = Effect.fn("BuyersRepo.resolve")(function* (entries: ReadonlyArray<WatchEntry>) {
    const listings = entries.filter((e) => e.kind === "listing").map((e) => e.slug);
    const horses = entries.filter((e) => e.kind === "horse").map((e) => `${e.parent}/${e.slug}`);
    const products = entries
      .filter((e) => e.kind === "product")
      .map((e) => `${e.parent}/${e.slug}`);
    const none = Effect.succeed([] as const);
    const [listingRows, horseRows, productRows] = yield* Effect.all(
      [
        listings.length
          ? sql<{
              readonly slug: string;
              readonly title: string;
              readonly category: Category;
              readonly images: string;
              readonly thumbnail: string | null;
              readonly price: number | null;
              readonly currency: Currency;
              readonly priceEur: number | null;
              readonly saleStatus: SaleStatus;
              readonly demo: number;
              readonly owner: string;
            }>`
              SELECT l.slug, l.title, l.category, l.images, l.thumbnail, l.price, l.currency,
                l.price_eur, l.sale_status, l.demo, u.name AS owner
              FROM listings l JOIN users u ON u.id = l.user_id
              WHERE l.slug IN ${sql.in(listings)} AND l.status = 'published'`
          : none,
        horses.length
          ? sql<{
              readonly key: string;
              readonly name: string;
              readonly images: string;
              readonly owner: string;
              readonly demo: number;
              readonly price: number | null;
              readonly currency: Currency | null;
              readonly priceEur: number | null;
              readonly saleStatus: SaleStatus | null;
            }>`
              SELECT u.slug || '/' || h.slug AS key, h.name, h.images, u.name AS owner,
                u.demo, o.price, o.currency, o.price_eur, o.sale_status
              FROM horses h JOIN users u ON u.id = h.user_id
                LEFT JOIN listings o ON o.id = (
                  SELECT x.id FROM listings x WHERE x.horse_id = h.id AND x.status = 'published'
                  ORDER BY x.sale_status = 'sold', x.created_at DESC LIMIT 1)
              WHERE u.slug || '/' || h.slug IN ${sql.in(horses)} AND h.status = 'published'`
          : none,
        products.length
          ? sql<{
              readonly key: string;
              readonly name: string;
              readonly images: string;
              readonly owner: string;
              readonly demo: number;
              readonly price: number;
              readonly stock: number | null;
            }>`
              SELECT s.slug || '/' || p.slug AS key, p.name, p.images, s.name AS owner, s.demo,
                p.price, p.stock
              FROM products p JOIN shops s ON s.id = p.shop_id
              WHERE s.slug || '/' || p.slug IN ${sql.in(products)}
                AND p.status = 'published' AND s.status = 'published'`
          : none,
      ],
      { concurrency: "unbounded" },
    );
    const current = new Map<string, Current>();
    for (const r of listingRows) {
      current.set(refKey({ kind: "listing", parent: "", slug: r.slug }), {
        found: true,
        tab: tabOf("listing", r.category),
        title: r.title,
        owner: r.owner,
        image: r.thumbnail ?? parseJson<string[]>(r.images, [])[0] ?? null,
        path: `listing/${r.slug}`,
        price: r.price,
        currency: r.currency,
        priceEur: r.priceEur,
        status: r.saleStatus,
        demo: toBool(r.demo),
      });
    }
    for (const r of horseRows) {
      const [parent, slug] = r.key.split("/") as [string, string];
      current.set(refKey({ kind: "horse", parent, slug }), {
        found: true,
        tab: "horses",
        title: r.name,
        owner: r.owner,
        image: parseJson<string[]>(r.images, [])[0] ?? null,
        path: `stables/${parent}/horses/${slug}`,
        price: r.price,
        currency: r.currency ?? "EUR",
        priceEur: r.priceEur,
        status: r.saleStatus,
        demo: toBool(r.demo),
      });
    }
    for (const r of productRows) {
      const [parent, slug] = r.key.split("/") as [string, string];
      current.set(refKey({ kind: "product", parent, slug }), {
        found: true,
        tab: "products",
        title: r.name,
        owner: r.owner,
        image: parseJson<string[]>(r.images, [])[0] ?? null,
        path: `village/stands/${parent}/${slug}`,
        price: r.price,
        currency: "EUR",
        priceEur: r.price,
        status: r.stock === 0 ? "sold" : "available",
        demo: toBool(r.demo),
      });
    }
    return entries.map((entry): WatchItem => {
      const now = current.get(refKey(entry));
      return {
        kind: entry.kind,
        parent: entry.parent,
        slug: entry.slug,
        savedPrice: entry.savedPrice,
        savedStatus: entry.savedStatus,
        savedAt: entry.savedAt,
        ...(now ?? {
          found: false,
          tab: tabOf(entry.kind, null),
          title: entry.slug,
          owner: entry.parent,
          image: null,
          path: "",
          price: null,
          currency: "EUR",
          priceEur: null,
          status: null,
          demo: false,
        }),
      };
    });
  });

  const watchEntries = Effect.fn("BuyersRepo.watchEntries")(function* (userId: string) {
    return yield* sql<WatchEntry>`
      SELECT kind, parent, slug, saved_price, saved_status, created_at AS saved_at
      FROM watchlist WHERE user_id = ${userId} ORDER BY created_at DESC, slug`;
  });

  const watchlist = Effect.fn("BuyersRepo.watchlist")(function* (userId: string) {
    return yield* resolve(yield* watchEntries(userId));
  });

  const watchCount = (userId: string) =>
    sql<{ readonly n: number }>`SELECT COUNT(*) AS n FROM watchlist WHERE user_id = ${userId}`.pipe(
      Effect.map((rows) => rows[0]?.n ?? 0),
    );

  /** Saves an item with what it costs now. */
  const watch = Effect.fn("BuyersRepo.watch")(function* (userId: string, ref: WatchRef) {
    const parent = ref.kind === "listing" ? "" : ref.parent;
    const [item] = yield* resolve([
      { ...ref, parent, savedPrice: null, savedStatus: null, savedAt: now() },
    ]);
    if (!item?.found) return "missing" as const;
    if ((yield* watchCount(userId)) >= MAX_WATCHLIST) return "full" as const;
    yield* sql`
      INSERT OR IGNORE INTO watchlist (user_id, kind, parent, slug, saved_price, saved_status)
      VALUES (${userId}, ${ref.kind}, ${parent}, ${ref.slug}, ${item.priceEur}, ${item.status})`;
    return "saved" as const;
  });

  const unwatch = Effect.fn("BuyersRepo.unwatch")(function* (userId: string, ref: WatchRef) {
    yield* sql`
      DELETE FROM watchlist WHERE user_id = ${userId} AND kind = ${ref.kind}
        AND parent = ${ref.kind === "listing" ? "" : ref.parent} AND slug = ${ref.slug}`;
  });

  /** Adds what the buyer saved before signing in, as it was when they saved it. */
  const mergeWatchlist = Effect.fn("BuyersRepo.mergeWatchlist")(function* (
    userId: string,
    entries: ReadonlyArray<WatchEntry>,
  ) {
    let room = MAX_WATCHLIST - (yield* watchCount(userId));
    for (const e of entries) {
      if (room <= 0) break;
      const savedAt = Number.isNaN(Date.parse(e.savedAt)) ? now() : e.savedAt;
      const rows = yield* sql<{ readonly slug: string }>`
        INSERT OR IGNORE INTO watchlist
          (user_id, kind, parent, slug, saved_price, saved_status, created_at)
        VALUES (${userId}, ${e.kind}, ${e.kind === "listing" ? "" : e.parent}, ${e.slug},
          ${e.savedPrice}, ${e.savedStatus}, ${savedAt})
        RETURNING slug`;
      room -= rows.length;
    }
  });

  /* ----------------------------------------------------------------------- saved searches */

  interface SearchRow {
    readonly id: number;
    readonly category: Category;
    readonly name: string;
    readonly query: string;
    readonly createdAt: string;
    readonly lastSeenAt: string;
  }

  const searches = Effect.fn("BuyersRepo.searches")(function* (userId: string) {
    return yield* sql<SearchRow>`
      SELECT id, category, name, query, created_at, last_seen_at FROM saved_searches
      WHERE user_id = ${userId} ORDER BY created_at DESC, id DESC`;
  });

  const searchCount = (userId: string) =>
    sql<{ readonly n: number }>`
      SELECT COUNT(*) AS n FROM saved_searches WHERE user_id = ${userId}`.pipe(
      Effect.map((rows) => rows[0]?.n ?? 0),
    );

  /** Saves a search; none when the account already has as many as it can keep. */
  const saveSearch = Effect.fn("BuyersRepo.saveSearch")(function* (
    userId: string,
    input: SavedSearchInput,
    normalized: string,
  ) {
    if ((yield* searchCount(userId)) >= MAX_SAVED_SEARCHES) return Option.none<SearchRow>();
    const rows = yield* sql<SearchRow>`
      INSERT INTO saved_searches (user_id, category, name, query, last_seen_at)
      VALUES (${userId}, ${input.category}, ${input.name.trim()}, ${normalized}, ${now()})
      RETURNING id, category, name, query, created_at, last_seen_at`;
    return Option.fromNullishOr(rows[0]);
  });

  const renameSearch = Effect.fn("BuyersRepo.renameSearch")(function* (
    userId: string,
    id: number,
    name: string,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      UPDATE saved_searches SET name = ${name.trim()} WHERE id = ${id} AND user_id = ${userId}
      RETURNING id`;
    return rows.length > 0;
  });

  const seenSearch = Effect.fn("BuyersRepo.seenSearch")(function* (userId: string, id: number) {
    const rows = yield* sql<{ readonly id: number }>`
      UPDATE saved_searches SET last_seen_at = ${now()} WHERE id = ${id} AND user_id = ${userId}
      RETURNING id`;
    return rows.length > 0;
  });

  const deleteSearch = Effect.fn("BuyersRepo.deleteSearch")(function* (userId: string, id: number) {
    const rows = yield* sql<{ readonly id: number }>`
      DELETE FROM saved_searches WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  /* ---------------------------------------------------------------------------- compare */

  /** Each horse's competition record, by horse id. */
  const records = Effect.fn("BuyersRepo.records")(function* (horseIds: ReadonlyArray<number>) {
    const byHorse = new Map<number, Array<HorseResult>>();
    if (horseIds.length === 0) return byHorse;
    const rows = yield* sql<HorseResult & { readonly horseId: number }>`
      SELECT horse_id, date, event, country, discipline, class AS class_name, placing, score
      FROM horse_results WHERE horse_id IN ${sql.in(horseIds)} ORDER BY date DESC, id DESC`;
    for (const { horseId, ...result } of rows) {
      const list = byHorse.get(horseId) ?? [];
      list.push(result);
      byHorse.set(horseId, list);
    }
    return byHorse;
  });

  return {
    subject,
    recentMessages,
    recordMessage,
    enquire,
    inbox,
    unread,
    thread,
    reply,
    contacts,
    resolve,
    watchlist,
    watch,
    unwatch,
    mergeWatchlist,
    searches,
    saveSearch,
    renameSearch,
    seenSearch,
    deleteSearch,
    records,
  } as const;
});

export class BuyersRepo extends Context.Service<BuyersRepo, Effect.Success<typeof make>>()(
  "BuyersRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
