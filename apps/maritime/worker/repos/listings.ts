import { Context, Effect, Layer, Option } from "effect";
import { SqlClient, type Statement } from "effect/sql";
import type {
  Condition,
  Currency,
  FacetOption,
  Facets,
  Listing,
  ListingPage,
  ListingQuery,
  ListingSpecs,
  ListingSummary,
  ListingType,
  SaleStatus,
} from "../../shared/domain";
import { CATEGORY_LABELS, LISTING_TYPE_LABELS } from "../../shared/labels";
import { parseJson, toBool } from "@markets/platform/db";

export interface ListingRow {
  readonly id: number;
  readonly slug: string;
  readonly userId: string;
  readonly title: string;
  readonly description: string;
  readonly listingType: ListingType;
  readonly category: string;
  readonly price: number | null;
  readonly currency: Currency | null;
  readonly condition: Condition | null;
  readonly brand: string | null;
  readonly model: string | null;
  readonly boatType: string | null;
  readonly state: string | null;
  readonly city: string | null;
  readonly year: number | null;
  readonly lengthFt: number | null;
  readonly fuel: string | null;
  readonly engineBrand: string | null;
  readonly engineHours: number | null;
  readonly horsepower: string | null;
  readonly equipment: string;
  readonly images: string;
  readonly attachments: string;
  readonly thumbnail: string | null;
  readonly extra: string;
  readonly featured: number;
  readonly saleStatus: SaleStatus | null;
  readonly views: number;
  readonly createdAt: string;
  readonly sellerSlug: string;
  readonly sellerName: string;
  readonly sellerAvatar: string | null;
}

export interface SellerRow {
  readonly sellerId: string;
  readonly sellerAccountType: Listing["seller"]["accountType"];
  readonly sellerWhatsapp: number;
  readonly sellerCreatedAt: string;
}

export const toSummary = (row: ListingRow): ListingSummary => {
  const images = parseJson<string[]>(row.images, []);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    price: row.price,
    currency: row.currency,
    listingType: row.listingType,
    category: row.category,
    condition: row.condition,
    state: row.state,
    year: row.year,
    image: row.thumbnail ?? images[0] ?? null,
    imageCount: images.length,
    featured: toBool(row.featured),
    saleStatus: row.saleStatus,
    createdAt: row.createdAt,
    sellerSummary: { slug: row.sellerSlug, name: row.sellerName, avatar: row.sellerAvatar },
  };
};

const toSpecs = (row: ListingRow): ListingSpecs => ({
  ...toSummary(row),
  brand: row.brand,
  model: row.model,
  lengthFt: row.lengthFt,
  fuel: row.fuel,
  engineBrand: row.engineBrand,
  engineHours: row.engineHours,
  horsepower: row.horsepower,
});

export const toListing = (row: ListingRow & SellerRow): Listing => ({
  ...toSummary(row),
  description: row.description,
  brand: row.brand,
  model: row.model,
  boatType: row.boatType,
  city: row.city,
  lengthFt: row.lengthFt,
  fuel: row.fuel,
  engineBrand: row.engineBrand,
  engineHours: row.engineHours,
  horsepower: row.horsepower,
  equipment: parseJson<string[]>(row.equipment, []),
  images: parseJson<string[]>(row.images, []),
  attachments: parseJson<string[]>(row.attachments, []),
  extra: parseJson<Record<string, string>>(row.extra, {}),
  views: row.views,
  seller: {
    id: row.sellerId,
    slug: row.sellerSlug,
    name: row.sellerName,
    accountType: row.sellerAccountType,
    avatar: row.sellerAvatar,
    whatsapp: toBool(row.sellerWhatsapp),
    createdAt: row.sellerCreatedAt,
  },
});

/** Columns for a listing card: the listing plus its seller's name and avatar. */
export const SUMMARY_COLUMNS =
  "l.*, u.slug AS seller_slug, u.name AS seller_name, u.avatar AS seller_avatar";

/**
 * Prices are in MXN or USD. To sort them together, compare USD prices at an approximate
 * exchange rate (good enough for ordering; it is never shown).
 */
const USD_TO_MXN = 18;
const PRICE_MXN = `CASE l.currency WHEN 'USD' THEN l.price * ${USD_TO_MXN} ELSE l.price END`;

// Motor and article attributes live in the `extra` JSON (as on the original site). Horsepower
// is free text ("440 por motor"); SQLite's CAST reads its leading number.
const MOTOR_TYPE = "json_extract(l.extra, '$.tipo')";
const ARTICLE_CATEGORY = "json_extract(l.extra, '$.categoriaArticulo')";
const HORSEPOWER = `CAST(COALESCE(NULLIF(l.horsepower, ''), json_extract(l.extra, '$.potencia')) AS REAL)`;
const ENGINE_HOURS = `COALESCE(l.engine_hours, CAST(json_extract(l.extra, '$.horasMotor') AS REAL))`;

const DEFAULT_PER_PAGE = 12;
const MAX_PER_PAGE = 48;
/** Most listings `bySlugs` returns (favorites are capped client-side well below this). */
export const MAX_BY_SLUGS = 48;

const clampInt = (value: number | undefined, fallback: number, min: number, max: number) =>
  value === undefined || !Number.isFinite(value)
    ? fallback
    : Math.min(max, Math.max(min, Math.trunc(value)));

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const where = (query: ListingQuery): Statement.Fragment => {
    const clauses: Array<Statement.Fragment> = [sql`l.status = 'published'`];
    if (query.q) {
      const like = `%${query.q.trim()}%`;
      clauses.push(
        sql`(l.title LIKE ${like} OR l.brand LIKE ${like} OR l.model LIKE ${like} OR l.description LIKE ${like})`,
      );
    }
    if (query.type) clauses.push(sql`l.listing_type = ${query.type}`);
    if (query.category) clauses.push(sql`l.category = ${query.category}`);
    if (query.brand) clauses.push(sql`l.brand = ${query.brand} COLLATE NOCASE`);
    if (query.boatType) clauses.push(sql`l.boat_type = ${query.boatType} COLLATE NOCASE`);
    if (query.state) clauses.push(sql`l.state = ${query.state} COLLATE NOCASE`);
    if (query.condition) clauses.push(sql`l.condition = ${query.condition}`);
    if (query.saleStatus) clauses.push(sql`l.sale_status = ${query.saleStatus}`);
    if (query.currency) clauses.push(sql`l.currency = ${query.currency}`);
    if (query.seller) clauses.push(sql`u.slug = ${query.seller}`);
    if (query.featured === "true") clauses.push(sql`l.featured = 1`);
    if (query.priceMin !== undefined) clauses.push(sql`l.price >= ${query.priceMin}`);
    if (query.priceMax !== undefined) clauses.push(sql`l.price <= ${query.priceMax}`);
    if (query.yearMin !== undefined) clauses.push(sql`l.year >= ${query.yearMin}`);
    if (query.yearMax !== undefined) clauses.push(sql`l.year <= ${query.yearMax}`);
    if (query.lengthMin !== undefined) clauses.push(sql`l.length_ft >= ${query.lengthMin}`);
    if (query.lengthMax !== undefined) clauses.push(sql`l.length_ft <= ${query.lengthMax}`);
    if (query.motorType)
      clauses.push(sql`${sql.literal(MOTOR_TYPE)} = ${query.motorType} COLLATE NOCASE`);
    if (query.articleCategory) {
      clauses.push(sql`${sql.literal(ARTICLE_CATEGORY)} = ${query.articleCategory} COLLATE NOCASE`);
    }
    if (query.hpMin !== undefined) clauses.push(sql`${sql.literal(HORSEPOWER)} >= ${query.hpMin}`);
    if (query.hpMax !== undefined) clauses.push(sql`${sql.literal(HORSEPOWER)} <= ${query.hpMax}`);
    if (query.hoursMin !== undefined)
      clauses.push(sql`${sql.literal(ENGINE_HOURS)} >= ${query.hoursMin}`);
    if (query.hoursMax !== undefined)
      clauses.push(sql`${sql.literal(ENGINE_HOURS)} <= ${query.hoursMax}`);
    return sql.and(clauses);
  };

  const orderBy = (sort: ListingQuery["sort"]): Statement.Fragment => {
    switch (sort) {
      case "newest":
        return sql.literal("l.created_at DESC, l.id DESC");
      case "price-asc":
        return sql.literal(`l.price IS NULL, ${PRICE_MXN} ASC, l.id DESC`);
      case "price-desc":
        return sql.literal(`l.price IS NULL, ${PRICE_MXN} DESC, l.id DESC`);
      case "year-desc":
        return sql.literal("l.year IS NULL, l.year DESC, l.id DESC");
      default:
        return sql.literal("l.featured DESC, l.created_at DESC, l.id DESC");
    }
  };

  const search = Effect.fn("ListingsRepo.search")(function* (query: ListingQuery) {
    const perPage = clampInt(query.perPage, DEFAULT_PER_PAGE, 1, MAX_PER_PAGE);
    const page = clampInt(query.page, 1, 1, 10_000);
    const filter = where(query);
    const [countRows, rows] = yield* Effect.all(
      [
        sql<{ readonly total: number }>`
            SELECT COUNT(*) AS total FROM listings l JOIN users u ON u.id = l.user_id
            WHERE ${filter}`,
        sql<ListingRow>`
            SELECT ${sql.literal(SUMMARY_COLUMNS)} FROM listings l JOIN users u ON u.id = l.user_id
            WHERE ${filter}
            ORDER BY ${orderBy(query.sort)}
            LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`,
      ],
      { concurrency: "unbounded" },
    );
    const total = countRows[0]?.total ?? 0;
    return {
      items: rows.map(toSummary),
      total,
      page,
      perPage,
      pages: Math.max(1, Math.ceil(total / perPage)),
    } satisfies ListingPage;
  });

  const findBySlug = Effect.fn("ListingsRepo.findBySlug")(function* (slug: string) {
    const rows = yield* sql<ListingRow & SellerRow>`
        SELECT l.*, u.id AS seller_id, u.slug AS seller_slug, u.name AS seller_name,
          u.account_type AS seller_account_type, u.avatar AS seller_avatar,
          (u.whatsapp = 1 AND u.phone IS NOT NULL) AS seller_whatsapp,
          u.created_at AS seller_created_at
        FROM listings l JOIN users u ON u.id = l.user_id
        WHERE l.slug = ${slug} AND l.status = 'published'`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toListing));
  });

  /** Published listings for the given slugs, in that order. Unknown and draft slugs are skipped. */
  const bySlugs = Effect.fn("ListingsRepo.bySlugs")(function* (slugs: ReadonlyArray<string>) {
    const wanted = [...new Set(slugs.map((s) => s.trim()).filter(Boolean))].slice(0, MAX_BY_SLUGS);
    if (wanted.length === 0) return [];
    const rows = yield* sql<ListingRow>`
        SELECT ${sql.literal(SUMMARY_COLUMNS)} FROM listings l JOIN users u ON u.id = l.user_id
        WHERE l.status = 'published' AND l.slug IN ${sql.in(wanted)}`;
    const bySlug = new Map(rows.map((row) => [row.slug, row]));
    return wanted.flatMap((slug) => {
      const row = bySlug.get(slug);
      return row ? [toSpecs(row)] : [];
    });
  });

  const recordView = (id: number) =>
    sql`UPDATE listings SET views = views + 1 WHERE id = ${id}`.pipe(Effect.asVoid);

  /** Listings similar to the given one: same category first, then same type. */
  const related = Effect.fn("ListingsRepo.related")(function* (listing: Listing, limit = 6) {
    const rows = yield* sql<ListingRow>`
        SELECT ${sql.literal(SUMMARY_COLUMNS)} FROM listings l JOIN users u ON u.id = l.user_id
        WHERE l.status = 'published' AND l.id != ${listing.id}
          AND (l.category = ${listing.category} OR l.listing_type = ${listing.listingType})
        ORDER BY (l.category = ${listing.category}) DESC, l.featured DESC, l.created_at DESC
        LIMIT ${limit}`;
    return rows.map(toSummary);
  });

  const facets = Effect.fn("ListingsRepo.facets")(function* () {
    const count = (column: string) =>
      sql<{ readonly value: string; readonly count: number }>`
          SELECT ${sql.literal(column)} AS value, COUNT(*) AS count FROM listings l
          WHERE l.status = 'published' AND ${sql.literal(column)} IS NOT NULL AND ${sql.literal(column)} != ''
          GROUP BY ${sql.literal(column)} COLLATE NOCASE
          ORDER BY count DESC, value ASC`;
    const [
      types,
      categories,
      brands,
      boatTypes,
      states,
      conditions,
      currencies,
      motorTypes,
      articleCategories,
    ] = yield* Effect.all(
      [
        count("listing_type"),
        count("category"),
        count("brand"),
        count("boat_type"),
        count("state"),
        count("condition"),
        count("currency"),
        count(MOTOR_TYPE),
        count(ARTICLE_CATEGORY),
      ],
      { concurrency: "unbounded" },
    );
    const options = (
      rows: ReadonlyArray<{ readonly value: string; readonly count: number }>,
      label: (value: string) => string = (value) => value,
    ): Array<FacetOption> =>
      rows.map((r) => ({ value: r.value, label: label(r.value), count: r.count }));
    return {
      types: options(types, (v) => LISTING_TYPE_LABELS[v as ListingType] ?? v),
      categories: options(categories, (v) => CATEGORY_LABELS[v] ?? v),
      brands: options(brands),
      boatTypes: options(boatTypes),
      states: options(states),
      conditions: options(conditions, (v) => (v === "nuevo" ? "Nuevo" : "Usado")),
      currencies: options(currencies),
      motorTypes: options(motorTypes),
      articleCategories: options(articleCategories),
    } satisfies Facets;
  });

  return { search, findBySlug, bySlugs, recordView, related, facets } as const;
});

export class ListingsRepo extends Context.Service<ListingsRepo, Effect.Success<typeof make>>()(
  "ListingsRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
