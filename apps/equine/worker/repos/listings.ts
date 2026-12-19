import { parseJson, toBool } from "@markets/platform/db";
import { Context, Effect, Layer, Option } from "effect";
import { SqlClient, type Statement } from "effect/sql";
import { type Currency, toEur } from "../../shared/currency";
import type {
  Facets,
  Listing,
  ListingPage,
  ListingQuery,
  ListingSummary,
  PhotoCredit,
} from "../../shared/domain";
import type { Locale } from "../../shared/locales";
import type {
  Category,
  Color,
  Condition,
  Discipline,
  Level,
  SaleStatus,
  SellerType,
  Living,
  Sex,
  Suitability,
  Trait,
  VehicleFeature,
  VehicleType,
} from "../../shared/vocabulary";
import { YOUNG_MAX_AGE } from "../../shared/vocabulary";

export interface ListingRow {
  readonly id: number;
  readonly slug: string;
  readonly userId: string;
  readonly saleStatus: SaleStatus;
  readonly category: Category;
  readonly title: string;
  readonly description: string;
  readonly language: Locale;
  readonly price: number | null;
  readonly currency: Currency;
  readonly country: string;
  readonly region: string | null;
  readonly city: string | null;
  readonly horseName: string | null;
  readonly breed: string | null;
  readonly studbook: string | null;
  readonly sex: Sex | null;
  readonly birthYear: number | null;
  readonly heightCm: number | null;
  readonly color: Color | null;
  readonly disciplines: string;
  readonly level: Level | null;
  readonly suitability: string;
  readonly sire: string | null;
  readonly dam: string | null;
  readonly damSire: string | null;
  readonly xrays: number | null;
  readonly vetCheck: number | null;
  readonly levelCompetedCm: number | null;
  readonly levelSchooledCm: number | null;
  readonly sireSire: string | null;
  readonly sireDam: string | null;
  readonly damDam: string | null;
  readonly damLine: string | null;
  readonly breeder: string | null;
  readonly traits: string;
  readonly trial: number | null;
  readonly plusVat: number | null;
  readonly vehicleType: VehicleType | null;
  readonly horseCapacity: number | null;
  readonly vehicleYear: number | null;
  readonly mileageKm: number | null;
  readonly gvwKg: number | null;
  readonly payloadKg: number | null;
  readonly make: string | null;
  readonly builder: string | null;
  readonly living: Living | null;
  readonly berths: number | null;
  readonly features: string;
  readonly condition: Condition | null;
  readonly images: string;
  readonly videos: string;
  readonly photoCredits: string;
  readonly thumbnail: string | null;
  readonly featured: number;
  readonly demo: number;
  readonly views: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly horseId?: number | null;
}

export interface SellerRow {
  readonly sellerSlug: string;
  readonly sellerName: string;
  readonly sellerType: SellerType;
  readonly sellerCountry: string | null;
  readonly sellerAvatar: string | null;
  readonly sellerVerified: number;
  readonly sellerLanguages: string;
  readonly sellerListingCount: number;
  readonly sellerCreatedAt: string;
}

const nullableBool = (value: number | null): boolean | null =>
  value === null ? null : toBool(value);

export const toSummary = (row: ListingRow): ListingSummary => {
  const images = parseJson<string[]>(row.images, []);
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    title: row.title,
    price: row.price,
    currency: row.currency,
    country: row.country,
    region: row.region,
    image: row.thumbnail ?? images[0] ?? null,
    imageCount: images.length,
    hasVideo: parseJson<string[]>(row.videos, []).length > 0,
    saleStatus: row.saleStatus,
    featured: toBool(row.featured),
    demo: toBool(row.demo),
    breed: row.breed,
    sex: row.sex,
    birthYear: row.birthYear,
    heightCm: row.heightCm,
    color: row.color,
    disciplines: parseJson<Discipline[]>(row.disciplines, []),
    levelCompetedCm: row.levelCompetedCm,
    sire: row.sire,
    damSire: row.damSire,
    plusVat: row.plusVat === 1,
    condition: row.condition,
    vehicleType: row.vehicleType,
    horseCapacity: row.horseCapacity,
    vehicleYear: row.vehicleYear,
    mileageKm: row.mileageKm,
    living: row.living,
    createdAt: row.createdAt,
  };
};

export const toListing = (
  row: ListingRow & SellerRow & { readonly horseSlug: string | null },
): Listing => ({
  ...toSummary(row),
  description: row.description,
  language: row.language,
  city: row.city,
  horseName: row.horseName,
  studbook: row.studbook,
  level: row.level,
  suitability: parseJson<Suitability[]>(row.suitability, []),
  levelSchooledCm: row.levelSchooledCm,
  dam: row.dam,
  sireSire: row.sireSire,
  sireDam: row.sireDam,
  damDam: row.damDam,
  damLine: row.damLine,
  breeder: row.breeder,
  traits: parseJson<Trait[]>(row.traits, []),
  xrays: nullableBool(row.xrays),
  vetCheck: nullableBool(row.vetCheck),
  trial: nullableBool(row.trial),
  gvwKg: row.gvwKg,
  payloadKg: row.payloadKg,
  make: row.make,
  builder: row.builder,
  berths: row.berths,
  features: parseJson<VehicleFeature[]>(row.features, []),
  images: parseJson<string[]>(row.images, []),
  videos: parseJson<string[]>(row.videos, []),
  photoCredits: parseJson<PhotoCredit[]>(row.photoCredits, []),
  views: row.views,
  updatedAt: row.updatedAt,
  seller: {
    slug: row.sellerSlug,
    name: row.sellerName,
    type: row.sellerType,
    country: row.sellerCountry,
    avatar: row.sellerAvatar,
    verified: toBool(row.sellerVerified),
    languages: parseJson<string[]>(row.sellerLanguages, []),
    listingCount: row.sellerListingCount,
    createdAt: row.sellerCreatedAt,
  },
  horseSlug: row.horseSlug,
});

const DEFAULT_PER_PAGE = 24;
const MAX_PER_PAGE = 48;

const clampInt = (value: number | undefined, fallback: number, min: number, max: number) =>
  value === undefined || !Number.isFinite(value)
    ? fallback
    : Math.min(max, Math.max(min, Math.trunc(value)));

/** Rows to count per facet: one per value, most listings first. */
interface CountRow {
  readonly value: string;
  readonly count: number;
}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const where = (query: ListingQuery, now = new Date()): Statement.Fragment => {
    const year = now.getUTCFullYear();
    const clauses: Array<Statement.Fragment> = [sql`l.status = 'published'`];
    if (query.sold !== "true") clauses.push(sql`l.sale_status != 'sold'`);
    if (query.q?.trim()) {
      const like = `%${query.q.trim()}%`;
      clauses.push(
        sql`(l.title LIKE ${like} OR l.description LIKE ${like} OR l.horse_name LIKE ${like}
          OR l.breed LIKE ${like} OR l.sire LIKE ${like} OR l.dam LIKE ${like}
          OR l.studbook LIKE ${like} OR l.region LIKE ${like} OR l.city LIKE ${like}
          OR l.dam_sire LIKE ${like} OR l.make LIKE ${like} OR l.builder LIKE ${like})`,
      );
    }
    if (query.category) clauses.push(sql`l.category = ${query.category}`);
    if (query.breed) clauses.push(sql`l.breed = ${query.breed}`);
    if (query.discipline) {
      clauses.push(
        sql`EXISTS (SELECT 1 FROM json_each(l.disciplines) WHERE value = ${query.discipline})`,
      );
    }
    if (query.suitability) {
      clauses.push(
        sql`EXISTS (SELECT 1 FROM json_each(l.suitability) WHERE value = ${query.suitability})`,
      );
    }
    if (query.sex) clauses.push(sql`l.sex = ${query.sex}`);
    if (query.color) clauses.push(sql`l.color = ${query.color}`);
    if (query.level) clauses.push(sql`l.level = ${query.level}`);
    if (query.country) clauses.push(sql`l.country = ${query.country}`);
    if (query.condition) clauses.push(sql`l.condition = ${query.condition}`);
    if (query.seller) clauses.push(sql`u.slug = ${query.seller}`);
    if (query.sire?.trim()) clauses.push(sql`l.sire LIKE ${`%${query.sire.trim()}%`}`);
    if (query.levelMin !== undefined) clauses.push(sql`l.level_competed_cm >= ${query.levelMin}`);
    if (query.levelMax !== undefined) clauses.push(sql`l.level_competed_cm <= ${query.levelMax}`);
    if (query.trait) {
      clauses.push(sql`EXISTS (SELECT 1 FROM json_each(l.traits) WHERE value = ${query.trait})`);
    }
    if (query.trial === "true") clauses.push(sql`l.trial = 1`);
    if (query.vehicleType) clauses.push(sql`l.vehicle_type = ${query.vehicleType}`);
    if (query.capacityMin !== undefined) {
      clauses.push(sql`l.horse_capacity >= ${query.capacityMin}`);
    }
    if (query.living) clauses.push(sql`l.living = ${query.living}`);
    if (query.yearMin !== undefined) clauses.push(sql`l.vehicle_year >= ${query.yearMin}`);
    if (query.mileageMax !== undefined) clauses.push(sql`l.mileage_km <= ${query.mileageMax}`);
    // Age in years from the birth year: at least `ageMin` years old means born no later
    // than this year minus `ageMin`.
    if (query.ageMin !== undefined) clauses.push(sql`l.birth_year <= ${year - query.ageMin}`);
    if (query.ageMax !== undefined) clauses.push(sql`l.birth_year >= ${year - query.ageMax}`);
    if (query.heightMin !== undefined) clauses.push(sql`l.height_cm >= ${query.heightMin}`);
    if (query.heightMax !== undefined) clauses.push(sql`l.height_cm <= ${query.heightMax}`);
    const currency = query.currency ?? "EUR";
    if (query.priceMin !== undefined) {
      clauses.push(sql`l.price_eur >= ${toEur(query.priceMin, currency)}`);
    }
    if (query.priceMax !== undefined) {
      clauses.push(sql`l.price_eur <= ${toEur(query.priceMax, currency)}`);
    }
    if (query.video === "true") clauses.push(sql`json_array_length(l.videos) > 0`);
    if (query.xrays === "true") clauses.push(sql`l.xrays = 1`);
    return sql.and(clauses);
  };

  const orderBy = (sort: ListingQuery["sort"]): Statement.Fragment => {
    switch (sort) {
      case "price-asc":
        return sql.literal("l.price_eur IS NULL, l.price_eur ASC, l.id DESC");
      case "price-desc":
        return sql.literal("l.price_eur IS NULL, l.price_eur DESC, l.id DESC");
      case "age-asc":
        return sql.literal("l.birth_year IS NULL, l.birth_year DESC, l.id DESC");
      case "age-desc":
        return sql.literal("l.birth_year IS NULL, l.birth_year ASC, l.id DESC");
      case "level-desc":
        return sql.literal(
          "l.level_competed_cm IS NULL, l.level_competed_cm DESC, l.featured DESC, l.id DESC",
        );
      case "height-desc":
        return sql.literal("l.height_cm IS NULL, l.height_cm DESC, l.id DESC");
      case "newest":
        return sql.literal("l.created_at DESC, l.id DESC");
      default:
        // Available before reserved, then featured, then newest.
        return sql.literal(
          "l.sale_status = 'available' DESC, l.featured DESC, l.created_at DESC, l.id DESC",
        );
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
          SELECT l.* FROM listings l JOIN users u ON u.id = l.user_id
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
    const rows = yield* sql<ListingRow & SellerRow & { readonly horseSlug: string | null }>`
      SELECT l.*, h.slug AS horse_slug, u.slug AS seller_slug, u.name AS seller_name, u.seller_type AS seller_type,
        u.country AS seller_country, u.avatar AS seller_avatar, u.verified AS seller_verified,
        u.languages AS seller_languages, u.created_at AS seller_created_at,
        (SELECT COUNT(*) FROM listings o WHERE o.user_id = u.id AND o.status = 'published'
          AND o.sale_status != 'sold') AS seller_listing_count
      FROM listings l JOIN users u ON u.id = l.user_id
        LEFT JOIN horses h ON h.id = l.horse_id
      WHERE l.slug = ${slug} AND l.status = 'published'`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toListing));
  });

  /** Listings by id, in the order asked for, with their sellers: for the compare page. */
  const byIds = Effect.fn("ListingsRepo.byIds")(function* (ids: ReadonlyArray<number>) {
    if (ids.length === 0) return [];
    const rows = yield* sql<ListingRow & SellerRow & { readonly horseSlug: string | null }>`
      SELECT l.*, h.slug AS horse_slug, u.slug AS seller_slug, u.name AS seller_name, u.seller_type AS seller_type,
        u.country AS seller_country, u.avatar AS seller_avatar, u.verified AS seller_verified,
        u.languages AS seller_languages, u.created_at AS seller_created_at,
        (SELECT COUNT(*) FROM listings o WHERE o.user_id = u.id AND o.status = 'published'
          AND o.sale_status != 'sold') AS seller_listing_count
      FROM listings l JOIN users u ON u.id = l.user_id
        LEFT JOIN horses h ON h.id = l.horse_id
      WHERE l.id IN ${sql.in(ids)} AND l.status = 'published'`;
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [{ listing: toListing(row), horseId: row.horseId }] : [];
    });
  });

  /** How many listings a saved search finds, and how many of them were listed after `since`. */
  const countWithNew = Effect.fn("ListingsRepo.countWithNew")(function* (
    query: ListingQuery,
    since: string,
  ) {
    const rows = yield* sql<{ readonly total: number; readonly fresh: number | null }>`
      SELECT COUNT(*) AS total, SUM(CASE WHEN l.created_at > ${since} THEN 1 ELSE 0 END) AS fresh
      FROM listings l JOIN users u ON u.id = l.user_id
      WHERE ${where(query)}`;
    return { total: rows[0]?.total ?? 0, newCount: rows[0]?.fresh ?? 0 };
  });

  const recordView = (id: number) =>
    sql`UPDATE listings SET views = views + 1 WHERE id = ${id}`.pipe(Effect.asVoid);

  /** Similar listings: same category, then same type, level and breed first. */
  const related = Effect.fn("ListingsRepo.related")(function* (listing: Listing, limit = 4) {
    const disciplines = JSON.stringify(listing.disciplines);
    const rows = yield* sql<ListingRow>`
      SELECT l.* FROM listings l
      WHERE l.status = 'published' AND l.sale_status != 'sold' AND l.id != ${listing.id}
        AND l.category = ${listing.category}
      ORDER BY (l.vehicle_type IS ${listing.vehicleType}) DESC,
        ABS(COALESCE(l.level_competed_cm, 0) - ${listing.levelCompetedCm ?? 0}) ASC,
        (l.breed IS ${listing.breed}) DESC,
        (SELECT COUNT(*) FROM json_each(l.disciplines) d
          WHERE d.value IN (SELECT value FROM json_each(${disciplines}))) DESC,
        (l.country = ${listing.country}) DESC, l.featured DESC, l.created_at DESC
      LIMIT ${limit}`;
    return rows.map(toSummary);
  });

  const facets = Effect.fn("ListingsRepo.facets")(function* () {
    const visible = "l.status = 'published' AND l.sale_status != 'sold'";
    const count = (column: string) =>
      sql<CountRow>`
        SELECT ${sql.literal(column)} AS value, COUNT(*) AS count FROM listings l
        WHERE ${sql.literal(visible)} AND ${sql.literal(column)} IS NOT NULL
        GROUP BY 1 ORDER BY count DESC, value ASC`;
    const youngFrom = new Date().getUTCFullYear() - YOUNG_MAX_AGE;
    const [categories, breeds, countries, disciplines, levels, sires, vehicleTypes, young] =
      yield* Effect.all(
        [
          count("l.category"),
          count("l.breed"),
          count("l.country"),
          sql<CountRow>`
          SELECT d.value AS value, COUNT(*) AS count
          FROM listings l, json_each(l.disciplines) d
          WHERE ${sql.literal(visible)}
          GROUP BY 1 ORDER BY count DESC, value ASC`,
          sql<CountRow>`
          SELECT CAST(l.level_competed_cm AS TEXT) AS value, COUNT(*) AS count FROM listings l
          WHERE ${sql.literal(visible)} AND l.level_competed_cm IS NOT NULL
          GROUP BY 1 ORDER BY l.level_competed_cm`,
          sql<CountRow>`
          SELECT l.sire AS value, COUNT(*) AS count FROM listings l
          WHERE ${sql.literal(visible)} AND l.sire IS NOT NULL AND l.category = 'horses'
          GROUP BY 1 ORDER BY count DESC, value ASC LIMIT 12`,
          count("l.vehicle_type"),
          sql<{ readonly count: number }>`
          SELECT COUNT(*) AS count FROM listings l
          WHERE ${sql.literal(visible)} AND l.category = 'horses' AND l.birth_year >= ${youngFrom}`,
        ],
        { concurrency: "unbounded" },
      );
    return {
      categories,
      breeds,
      disciplines,
      countries,
      levels,
      sires,
      vehicleTypes,
      young: young[0]?.count ?? 0,
    } satisfies Facets;
  });

  return { search, findBySlug, byIds, countWithNew, recordView, related, facets } as const;
});

export class ListingsRepo extends Context.Service<ListingsRepo, Effect.Success<typeof make>>()(
  "ListingsRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
