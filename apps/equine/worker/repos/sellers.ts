import { parseJson, toBool } from "@markets/platform/db";
import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type { Currency } from "../../shared/currency";
import type {
  Horse,
  HorseResult,
  HorseSummary,
  PhotoCredit,
  Post,
  PostSummary,
  SellerQuery,
  Stallion,
  SellerSummary,
  Store,
  StoreCard,
  StorePage,
  StoreResult,
} from "../../shared/domain";
import type { Locale } from "../../shared/locales";
import type {
  Color,
  Discipline,
  HorseRole,
  SaleStatus,
  Semen,
  SellerType,
  Sex,
} from "../../shared/vocabulary";

interface SellerRow {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly type: SellerType;
  readonly country: string | null;
  readonly avatar: string | null;
  readonly verified: number;
  readonly languages: string;
  readonly createdAt: string;
  readonly listingCount: number;
}

interface StoreRow extends SellerRow {
  readonly tagline: string | null;
  readonly bioLanguage: Locale;
  readonly cover: string | null;
  readonly region: string | null;
  readonly horseCount: number;
  readonly demo: number;
  readonly bio: string | null;
  readonly coverCredit: string | null;
  readonly city: string | null;
  readonly founded: number | null;
  readonly website: string | null;
  readonly resultCount: number;
  readonly postCount: number;
}

interface HorseRow {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
  readonly role: HorseRole;
  readonly breed: string | null;
  readonly studbook: string | null;
  readonly sex: Sex | null;
  readonly birthYear: number | null;
  readonly heightCm: number | null;
  readonly color: Color | null;
  readonly sire: string | null;
  readonly dam: string | null;
  readonly damSire: string | null;
  readonly sireSire: string | null;
  readonly sireDam: string | null;
  readonly damDam: string | null;
  readonly damLine: string | null;
  readonly levelCm: number | null;
  readonly studFee: number | null;
  readonly studCurrency: Currency | null;
  readonly semen: string;
  readonly disciplines: string;
  readonly description: string;
  readonly language: Locale;
  readonly images: string;
  readonly photoCredits: string;
  readonly resultCount: number;
  readonly wins: number;
  readonly offerSlug: string | null;
  readonly offerPrice: number | null;
  readonly offerCurrency: Currency | null;
  readonly offerSaleStatus: SaleStatus | null;
}

interface ResultRow {
  readonly date: string;
  readonly event: string;
  readonly country: string | null;
  readonly discipline: Discipline;
  readonly className: string | null;
  readonly placing: number | null;
  readonly score: string | null;
}

interface PostRow {
  readonly slug: string;
  readonly title: string;
  readonly body: string;
  readonly language: Locale;
  readonly image: string | null;
  readonly photoCredits: string;
  readonly publishedAt: string;
  readonly horseSlug: string | null;
  readonly horseName: string | null;
}

/** Store directory page size. */
const PER_PAGE = 24;

/** The columns of a seller summary, for a query over `users u`. */
const SELLER_COLUMNS = `u.id, u.slug, u.name, u.seller_type AS type, u.country, u.avatar,
  u.verified, u.languages, u.created_at,
  (SELECT COUNT(*) FROM listings o WHERE o.user_id = u.id AND o.status = 'published'
    AND o.sale_status != 'sold') AS listing_count`;

const STORE_COLUMNS = `${SELLER_COLUMNS}, u.tagline, u.bio_language, u.cover, u.region, u.demo,
  (SELECT COUNT(*) FROM horses h WHERE h.user_id = u.id AND h.status = 'published') AS horse_count`;

/** Stallions first, then broodmares, sport horses, young horses and retired ones. */
const ROLE_ORDER = `CASE h.role WHEN 'stallion' THEN 0 WHEN 'broodmare' THEN 1 WHEN 'sport' THEN 2
  WHEN 'youngster' THEN 3 ELSE 4 END`;

const toSeller = (row: SellerRow): SellerSummary => ({
  slug: row.slug,
  name: row.name,
  type: row.type,
  country: row.country,
  avatar: row.avatar,
  verified: toBool(row.verified),
  languages: parseJson<string[]>(row.languages, []),
  listingCount: row.listingCount,
  createdAt: row.createdAt,
});

const toCard = (row: StoreRow): StoreCard => ({
  ...toSeller(row),
  tagline: row.tagline,
  bioLanguage: row.bioLanguage,
  cover: row.cover,
  region: row.region,
  horseCount: row.horseCount,
  demo: toBool(row.demo),
});

const toStore = (row: StoreRow): Store => ({
  ...toCard(row),
  bio: row.bio,
  coverCredit: parseJson<PhotoCredit | null>(row.coverCredit, null),
  city: row.city,
  founded: row.founded,
  website: row.website,
  resultCount: row.resultCount,
  postCount: row.postCount,
});

const toHorseSummary = (row: HorseRow): HorseSummary => ({
  slug: row.slug,
  name: row.name,
  role: row.role,
  breed: row.breed,
  sex: row.sex,
  birthYear: row.birthYear,
  heightCm: row.heightCm,
  color: row.color,
  disciplines: parseJson<Discipline[]>(row.disciplines, []),
  image: parseJson<string[]>(row.images, [])[0] ?? null,
  offer:
    row.offerSlug && row.offerCurrency && row.offerSaleStatus
      ? {
          slug: row.offerSlug,
          price: row.offerPrice,
          currency: row.offerCurrency,
          saleStatus: row.offerSaleStatus,
        }
      : null,
  resultCount: row.resultCount,
  wins: row.wins,
  sire: row.sire,
  damSire: row.damSire,
  levelCm: row.levelCm,
  studFee: row.studFee,
  studCurrency: row.studCurrency,
  semen: parseJson<Semen[]>(row.semen, []),
});

/** The first paragraph, cut at a word near 220 characters. */
export const excerpt = (body: string, max = 220): string => {
  const first = (body.split(/\n{2,}/)[0] ?? "").replace(/\s+/g, " ").trim();
  if (first.length <= max) return first;
  const cut = first.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30))}…`;
};

const toPostSummary = (row: PostRow): PostSummary => ({
  slug: row.slug,
  title: row.title,
  excerpt: excerpt(row.body),
  language: row.language,
  image: row.image,
  publishedAt: row.publishedAt,
  horse: row.horseSlug && row.horseName ? { slug: row.horseSlug, name: row.horseName } : null,
});

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  /** The directory: businesses (not private sellers) unless a type is asked for. */
  const list = Effect.fn("SellersRepo.list")(function* (query: SellerQuery) {
    const page = Math.max(1, Math.trunc(query.page ?? 1) || 1);
    const clauses = [
      query.type ? sql`u.seller_type = ${query.type}` : sql`u.seller_type != 'private'`,
    ];
    if (query.country) clauses.push(sql`u.country = ${query.country}`);
    if (query.q?.trim()) {
      const like = `%${query.q.trim()}%`;
      clauses.push(sql`(u.name LIKE ${like} OR u.tagline LIKE ${like} OR u.region LIKE ${like})`);
    }
    const filter = sql.and(clauses);
    const [countRows, rows] = yield* Effect.all(
      [
        sql<{ readonly total: number }>`SELECT COUNT(*) AS total FROM users u WHERE ${filter}`,
        sql<StoreRow>`
          SELECT ${sql.literal(STORE_COLUMNS)} FROM users u WHERE ${filter}
          ORDER BY u.verified DESC, horse_count + listing_count DESC, u.name ASC
          LIMIT ${PER_PAGE} OFFSET ${(page - 1) * PER_PAGE}`,
      ],
      { concurrency: "unbounded" },
    );
    const total = countRows[0]?.total ?? 0;
    return {
      items: rows.map(toCard),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PER_PAGE)),
    } satisfies StorePage;
  });

  const findStore = Effect.fn("SellersRepo.findStore")(function* (slug: string) {
    const rows = yield* sql<StoreRow>`
      SELECT ${sql.literal(STORE_COLUMNS)}, u.bio, u.cover_credit, u.city, u.founded, u.website,
        (SELECT COUNT(*) FROM horse_results r JOIN horses h ON h.id = r.horse_id
          WHERE h.user_id = u.id AND h.status = 'published') AS result_count,
        (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id AND p.status = 'published')
          AS post_count
      FROM users u WHERE u.slug = ${slug}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(storeOf));
  });

  const horseRows = (userId: string, horseSlug?: string) => sql<HorseRow>`
    SELECT h.*,
      (SELECT COUNT(*) FROM horse_results r WHERE r.horse_id = h.id) AS result_count,
      (SELECT COUNT(*) FROM horse_results r WHERE r.horse_id = h.id AND r.placing = 1) AS wins,
      o.slug AS offer_slug, o.price AS offer_price, o.currency AS offer_currency,
      o.sale_status AS offer_sale_status
    FROM horses h
      LEFT JOIN listings o ON o.id = (
        SELECT x.id FROM listings x WHERE x.horse_id = h.id AND x.status = 'published'
          AND x.sale_status != 'sold' ORDER BY x.created_at DESC LIMIT 1)
    WHERE h.user_id = ${userId} AND h.status = 'published'
      ${horseSlug === undefined ? sql.literal("") : sql`AND h.slug = ${horseSlug}`}
    ORDER BY ${sql.literal(ROLE_ORDER)}, h.position, h.name`;

  const horses = Effect.fn("SellersRepo.horses")(function* (userId: string) {
    return (yield* horseRows(userId)).map(toHorseSummary);
  });

  const horse = Effect.fn("SellersRepo.horse")(function* (found: FoundStore, slug: string) {
    const [row] = yield* horseRows(found.id, slug);
    if (!row) return Option.none<Horse>();
    const results = yield* sql<ResultRow>`
      SELECT date, event, country, discipline, class AS class_name, placing, score
      FROM horse_results WHERE horse_id = ${row.id} ORDER BY date DESC, id DESC`;
    return Option.some<Horse>({
      ...toHorseSummary(row),
      studbook: row.studbook,
      dam: row.dam,
      sireSire: row.sireSire,
      sireDam: row.sireDam,
      damDam: row.damDam,
      damLine: row.damLine,
      description: row.description,
      language: row.language,
      images: parseJson<string[]>(row.images, []),
      photoCredits: parseJson<PhotoCredit[]>(row.photoCredits, []),
      results: results satisfies ReadonlyArray<HorseResult>,
      seller: sellerOf(found.store),
    });
  });

  const results = Effect.fn("SellersRepo.results")(function* (userId: string) {
    return yield* sql<StoreResult>`
      SELECT r.date, r.event, r.country, r.discipline, r.class AS class_name, r.placing, r.score,
        h.slug AS horse_slug, h.name AS horse_name
      FROM horse_results r JOIN horses h ON h.id = r.horse_id
      WHERE h.user_id = ${userId} AND h.status = 'published'
      ORDER BY r.date DESC, r.id DESC`;
  });

  const postRows = (userId: string, postSlug?: string) => sql<PostRow>`
    SELECT p.*, h.slug AS horse_slug, h.name AS horse_name
    FROM posts p LEFT JOIN horses h ON h.id = p.horse_id AND h.status = 'published'
    WHERE p.user_id = ${userId} AND p.status = 'published'
      ${postSlug === undefined ? sql.literal("") : sql`AND p.slug = ${postSlug}`}
    ORDER BY p.published_at DESC, p.id DESC`;

  const posts = Effect.fn("SellersRepo.posts")(function* (userId: string) {
    return (yield* postRows(userId)).map(toPostSummary);
  });

  const post = Effect.fn("SellersRepo.post")(function* (found: FoundStore, slug: string) {
    const [row] = yield* postRows(found.id, slug);
    if (!row) return Option.none<Post>();
    return Option.some<Post>({
      ...toPostSummary(row),
      body: row.body,
      photoCredits: parseJson<PhotoCredit[]>(row.photoCredits, []),
      seller: sellerOf(found.store),
    });
  });

  /** Stallions at stud across the stables: the highest level first. */
  const stallions = Effect.fn("SellersRepo.stallions")(function* () {
    const rows = yield* sql<
      HorseRow & {
        readonly stableSlug: string;
        readonly stableName: string;
        readonly stableCountry: string | null;
        readonly stableAvatar: string | null;
      }
    >`
      SELECT h.*,
        (SELECT COUNT(*) FROM horse_results r WHERE r.horse_id = h.id) AS result_count,
        (SELECT COUNT(*) FROM horse_results r WHERE r.horse_id = h.id AND r.placing = 1) AS wins,
        NULL AS offer_slug, NULL AS offer_price, NULL AS offer_currency, NULL AS offer_sale_status,
        u.slug AS stable_slug, u.name AS stable_name, u.country AS stable_country,
        u.avatar AS stable_avatar
      FROM horses h JOIN users u ON u.id = h.user_id
      WHERE h.role = 'stallion' AND h.status = 'published'
      ORDER BY h.level_cm IS NULL, h.level_cm DESC, h.name`;
    return rows.map((row): Stallion => ({
      ...toHorseSummary(row),
      studbook: row.studbook,
      stable: {
        slug: row.stableSlug,
        name: row.stableName,
        country: row.stableCountry,
        avatar: row.stableAvatar,
      },
    }));
  });

  return { list, findStore, horses, horse, results, posts, post, stallions } as const;
});

const sellerOf = (store: Store): SellerSummary => ({
  slug: store.slug,
  name: store.name,
  type: store.type,
  country: store.country,
  avatar: store.avatar,
  verified: store.verified,
  languages: store.languages,
  listingCount: store.listingCount,
  createdAt: store.createdAt,
});

/** A store, with its seller's id for further queries (the API never exposes it). */
export interface FoundStore {
  readonly id: string;
  readonly store: Store;
}

const storeOf = (row: StoreRow): FoundStore => ({ id: row.id, store: toStore(row) });

export class SellersRepo extends Context.Service<SellersRepo, Effect.Success<typeof make>>()(
  "SellersRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
