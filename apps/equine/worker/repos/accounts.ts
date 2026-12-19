import { parseJson } from "@markets/platform/db";
import { slugify } from "@markets/platform/slug";
import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type {
  Account,
  Dashboard,
  EditableHorse,
  EditableListing,
  EditablePost,
  EditableProduct,
  EditableShop,
  HorseInput,
  ListingInput,
  ListingState,
  MyHorse,
  MyListing,
  MyPost,
  MyProduct,
  MyShop,
  PostInput,
  ProductInput,
  Saved,
  ShopInput,
  Status,
  StoreInput,
} from "../../shared/account";
import { type Currency, toEur } from "../../shared/currency";
import type { ProductOption } from "../../shared/domain";
import type { Locale } from "../../shared/locales";
import type { Department, ShopKind } from "../../shared/village";
import type {
  Category,
  Color,
  Condition,
  HorseRole,
  Living,
  SaleStatus,
  SellerType,
  Semen,
  Sex,
  Suitability,
  Trait,
  VehicleFeature,
  VehicleType,
} from "../../shared/vocabulary";

/** How long a sign-in lasts. */
export const SESSION_DAYS = 30;
/** Failed sign-ins allowed per email in `ATTEMPT_WINDOW_MINUTES` before it is locked. */
export const MAX_FAILED_SIGN_INS = 5;
export const ATTEMPT_WINDOW_MINUTES = 15;
/** How long a password reset link works. */
export const RESET_MINUTES = 60;
/** Reset requests allowed per email address, and per IP, in `RESET_WINDOW_MINUTES`. */
export const MAX_RESETS_PER_EMAIL = 3;
export const MAX_RESETS_PER_IP = 10;
export const RESET_WINDOW_MINUTES = 60;

interface AccountRow {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly email: string;
  readonly sellerType: SellerType;
  readonly avatar: string | null;
}

const ACCOUNT_COLUMNS = "u.id, u.slug, u.name, u.email, u.seller_type, u.avatar";

const toAccount = (row: AccountRow): Account => ({
  slug: row.slug,
  name: row.name,
  email: row.email,
  sellerType: row.sellerType,
  avatar: row.avatar,
});

export interface SessionUser {
  readonly id: string;
  readonly account: Account;
}

const toSessionUser = (row: AccountRow): SessionUser => ({ id: row.id, account: toAccount(row) });

const bool = (value: boolean | null): number | null => (value === null ? null : value ? 1 : 0);
const fromBool = (value: number | null): boolean | null => (value === null ? null : value === 1);
const json = (value: unknown) => JSON.stringify(value);
const now = () => new Date().toISOString();
/** Trimmed text, or null when empty. */
const clean = (value: string | null): string | null => value?.trim() || null;

interface ListingRow {
  readonly id: number;
  readonly slug: string;
  readonly status: Status;
  readonly saleStatus: SaleStatus;
  readonly category: Category;
  readonly title: string;
  readonly description: string;
  readonly language: Locale;
  readonly price: number | null;
  readonly currency: Currency;
  readonly plusVat: number | null;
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
  readonly levelCompetedCm: number | null;
  readonly levelSchooledCm: number | null;
  readonly sire: string | null;
  readonly dam: string | null;
  readonly damSire: string | null;
  readonly sireSire: string | null;
  readonly sireDam: string | null;
  readonly damDam: string | null;
  readonly damLine: string | null;
  readonly breeder: string | null;
  readonly traits: string;
  readonly suitability: string;
  readonly trial: number | null;
  readonly xrays: number | null;
  readonly vetCheck: number | null;
  readonly vehicleType: VehicleType | null;
  readonly make: string | null;
  readonly builder: string | null;
  readonly vehicleYear: number | null;
  readonly mileageKm: number | null;
  readonly horseCapacity: number | null;
  readonly gvwKg: number | null;
  readonly payloadKg: number | null;
  readonly living: Living | null;
  readonly berths: number | null;
  readonly features: string;
  readonly condition: Condition | null;
  readonly images: string;
  readonly updatedAt: string;
}

const toEditableListing = (row: ListingRow): EditableListing => ({
  id: row.id,
  slug: row.slug,
  status: row.status,
  saleStatus: row.saleStatus,
  category: row.category,
  title: row.title,
  description: row.description,
  language: row.language,
  price: row.price,
  currency: row.currency,
  plusVat: row.plusVat === 1,
  country: row.country,
  region: row.region,
  city: row.city,
  horseName: row.horseName,
  breed: row.breed,
  studbook: row.studbook,
  sex: row.sex,
  birthYear: row.birthYear,
  heightCm: row.heightCm,
  color: row.color,
  levelCompetedCm: row.levelCompetedCm,
  levelSchooledCm: row.levelSchooledCm,
  sire: row.sire,
  dam: row.dam,
  damSire: row.damSire,
  sireSire: row.sireSire,
  sireDam: row.sireDam,
  damDam: row.damDam,
  damLine: row.damLine,
  breeder: row.breeder,
  traits: parseJson<Trait[]>(row.traits, []),
  suitability: parseJson<Suitability[]>(row.suitability, []),
  trial: fromBool(row.trial),
  xrays: fromBool(row.xrays),
  vetCheck: fromBool(row.vetCheck),
  vehicleType: row.vehicleType,
  make: row.make,
  builder: row.builder,
  vehicleYear: row.vehicleYear,
  mileageKm: row.mileageKm,
  horseCapacity: row.horseCapacity,
  gvwKg: row.gvwKg,
  payloadKg: row.payloadKg,
  living: row.living,
  berths: row.berths,
  features: parseJson<VehicleFeature[]>(row.features, []),
  condition: row.condition,
  images: parseJson<string[]>(row.images, []),
});

/**
 * The listing's columns from the seller's input. A jumper keeps only horse fields and a
 * vehicle only vehicle fields, so switching category leaves nothing stale behind.
 */
const listingColumns = (input: ListingInput) => {
  const horse = input.category === "horses";
  const vehicle = input.category === "transport";
  const h = <A>(value: A): A | null => (horse ? value : null);
  const v = <A>(value: A): A | null => (vehicle ? value : null);
  return {
    status: input.status,
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    language: input.language,
    price: input.price,
    currency: input.currency,
    priceEur: input.price === null ? null : Math.round(toEur(input.price, input.currency)),
    plusVat: input.plusVat ? 1 : 0,
    country: input.country,
    region: clean(input.region),
    city: clean(input.city),
    horseName: h(clean(input.horseName)),
    breed: h(clean(input.breed)),
    studbook: h(clean(input.studbook)),
    sex: h(input.sex),
    birthYear: h(input.birthYear),
    heightCm: h(input.heightCm),
    color: h(input.color),
    disciplines: horse ? json(["show-jumping"]) : "[]",
    levelCompetedCm: h(input.levelCompetedCm),
    levelSchooledCm: h(input.levelSchooledCm),
    sire: h(clean(input.sire)),
    dam: h(clean(input.dam)),
    damSire: h(clean(input.damSire)),
    sireSire: h(clean(input.sireSire)),
    sireDam: h(clean(input.sireDam)),
    damDam: h(clean(input.damDam)),
    damLine: h(clean(input.damLine)),
    breeder: h(clean(input.breeder)),
    traits: json(horse ? input.traits : []),
    suitability: json(horse ? input.suitability : []),
    trial: h(bool(input.trial)),
    xrays: h(bool(input.xrays)),
    vetCheck: h(bool(input.vetCheck)),
    vehicleType: v(input.vehicleType),
    make: v(clean(input.make)),
    builder: v(clean(input.builder)),
    vehicleYear: v(input.vehicleYear),
    mileageKm: v(input.mileageKm),
    horseCapacity: v(input.horseCapacity),
    gvwKg: v(input.gvwKg),
    payloadKg: v(input.payloadKg),
    living: v(input.living),
    berths: v(input.berths),
    features: json(vehicle ? input.features : []),
    condition: v(input.condition),
    images: json(input.images),
    thumbnail: null,
    updatedAt: now(),
  };
};

interface HorseRow {
  readonly id: number;
  readonly slug: string;
  readonly status: Status;
  readonly name: string;
  readonly role: HorseRole;
  readonly breed: string | null;
  readonly studbook: string | null;
  readonly sex: Sex | null;
  readonly birthYear: number | null;
  readonly heightCm: number | null;
  readonly color: Color | null;
  readonly levelCm: number | null;
  readonly sire: string | null;
  readonly dam: string | null;
  readonly damSire: string | null;
  readonly sireSire: string | null;
  readonly sireDam: string | null;
  readonly damDam: string | null;
  readonly damLine: string | null;
  readonly studFee: number | null;
  readonly studCurrency: Currency | null;
  readonly semen: string;
  readonly description: string;
  readonly language: Locale;
  readonly images: string;
}

const horseColumns = (input: HorseInput) => {
  const stallion = input.role === "stallion";
  return {
    status: input.status,
    name: input.name.trim(),
    role: input.role,
    breed: clean(input.breed),
    studbook: clean(input.studbook),
    sex: input.sex,
    birthYear: input.birthYear,
    heightCm: input.heightCm,
    color: input.color,
    levelCm: input.levelCm,
    sire: clean(input.sire),
    dam: clean(input.dam),
    damSire: clean(input.damSire),
    sireSire: clean(input.sireSire),
    sireDam: clean(input.sireDam),
    damDam: clean(input.damDam),
    damLine: clean(input.damLine),
    studFee: stallion ? input.studFee : null,
    studCurrency: stallion && input.studFee !== null ? input.studCurrency : null,
    semen: json(stallion ? input.semen : []),
    disciplines: json(["show-jumping"]),
    description: input.description.trim(),
    language: input.language,
    images: json(input.images),
  };
};

interface ShopRow {
  readonly slug: string;
  readonly stand: string;
  readonly status: Status;
  readonly name: string;
  readonly kind: ShopKind;
  readonly tagline: string;
  readonly about: string;
  readonly language: Locale;
  readonly cover: string | null;
  readonly logo: string | null;
  readonly country: string;
  readonly city: string | null;
  readonly languages: string;
  readonly shippingFee: number;
  readonly freeShippingOver: number | null;
  readonly shipDaysMin: number;
  readonly shipDaysMax: number;
  readonly shipsTo: string;
  readonly returnDays: number;
}

const toEditableShop = (row: ShopRow): EditableShop => ({
  slug: row.slug,
  stand: row.stand,
  status: row.status,
  name: row.name,
  kind: row.kind,
  tagline: row.tagline,
  about: row.about,
  language: row.language,
  cover: row.cover,
  logo: row.logo,
  country: row.country,
  city: row.city,
  languages: parseJson<Locale[]>(row.languages, []),
  shippingFee: row.shippingFee,
  freeShippingOver: row.freeShippingOver,
  shipDaysMin: row.shipDaysMin,
  shipDaysMax: row.shipDaysMax,
  shipsTo: parseJson<string[]>(row.shipsTo, []),
  returnDays: row.returnDays,
});

const shopColumns = (input: ShopInput) => ({
  status: input.status,
  name: input.name.trim(),
  kind: input.kind,
  tagline: input.tagline.trim(),
  about: input.about.trim(),
  language: input.language,
  cover: input.cover,
  logo: input.logo,
  country: input.country,
  city: clean(input.city),
  languages: json(input.languages),
  shippingFee: input.shippingFee,
  freeShippingOver: input.freeShippingOver,
  shipDaysMin: Math.min(input.shipDaysMin, input.shipDaysMax),
  shipDaysMax: Math.max(input.shipDaysMin, input.shipDaysMax),
  shipsTo: json(input.shipsTo),
  returnDays: input.returnDays,
});

interface ProductRow {
  readonly id: number;
  readonly slug: string;
  readonly status: Status;
  readonly name: string;
  readonly description: string;
  readonly language: Locale;
  readonly department: Department;
  readonly price: number;
  readonly wasPrice: number | null;
  readonly images: string;
  readonly options: string;
  readonly monogramFee: number | null;
  readonly stock: number | null;
  readonly makeDays: number | null;
}

const productColumns = (input: ProductInput) => ({
  status: input.status,
  name: input.name.trim(),
  description: input.description.trim(),
  language: input.language,
  department: input.department,
  price: input.price,
  // A "was" price only when it is higher than the price.
  wasPrice: input.wasPrice !== null && input.wasPrice > input.price ? input.wasPrice : null,
  images: json(input.images),
  options: json(
    input.options
      .map((o) => ({ name: o.name, values: o.values.map((v) => v.trim()).filter(Boolean) }))
      .filter((o) => o.values.length > 0),
  ),
  monogramFee: input.monogramFee,
  stock: input.stock,
  makeDays: input.stock === null ? (input.makeDays ?? 0) : null,
});

const firstImage = (images: string): string | null => parseJson<string[]>(images, [])[0] ?? null;

/** Sign-up, sessions, and everything a seller owns. Every query is scoped to its owner. */
const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  /* ---------------------------------------------------------------------------- sessions */

  const findByEmail = Effect.fn("AccountsRepo.findByEmail")(function* (email: string) {
    const rows = yield* sql<AccountRow & { readonly passwordHash: string | null }>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)}, u.password_hash
      FROM users u WHERE u.email = ${email.trim()} AND u.demo = 0`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((row) => ({ user: toSessionUser(row), passwordHash: row.passwordHash })),
    );
  });

  /**
   * A slug that `taken` doesn't have yet: "name", then "name-2", "name-3"...
   * `taken` lists the slugs that start with the base.
   */
  const freeSlug = (base: string, taken: ReadonlyArray<{ readonly slug: string }>) => {
    const used = new Set(taken.map((r) => r.slug));
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  };
  /** `slug = base OR slug LIKE 'base-%'`; D1 refuses LIKE patterns as long as some slugs. */
  const slugsLike = (base: string) =>
    sql`(slug = ${base} OR substr(slug, 1, ${base.length + 1}) = ${`${base}-`})`;

  const create = Effect.fn("AccountsRepo.create")(function* (input: {
    readonly name: string;
    readonly email: string;
    readonly passwordHash: string;
  }) {
    const id = crypto.randomUUID();
    const base = slugify(input.name);
    const slug = freeSlug(
      base,
      yield* sql<{ readonly slug: string }>`
        SELECT slug FROM users WHERE ${slugsLike(base)}`,
    );
    yield* sql`
      INSERT INTO users (id, slug, name, email, password_hash, seller_type, languages, demo)
      VALUES (${id}, ${slug}, ${input.name.trim()}, ${input.email.trim()}, ${input.passwordHash},
        'private', '[]', 0)`;
    return (yield* sessionUser(id)).pipe(Option.getOrThrow);
  });

  const sessionUser = Effect.fn("AccountsRepo.sessionUser")(function* (id: string) {
    const rows = yield* sql<AccountRow>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)} FROM users u WHERE u.id = ${id}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toSessionUser));
  });

  const createSession = Effect.fn("AccountsRepo.createSession")(function* (
    id: string,
    userId: string,
  ) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
    yield* sql`DELETE FROM sessions WHERE user_id = ${userId} AND expires_at < ${now()}`;
    yield* sql`INSERT INTO sessions (id, user_id, expires_at) VALUES (${id}, ${userId}, ${expiresAt})`;
  });

  const userForSession = Effect.fn("AccountsRepo.userForSession")(function* (id: string) {
    const rows = yield* sql<AccountRow>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)}
      FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ${id} AND s.expires_at > ${now()}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toSessionUser));
  });

  const deleteSession = Effect.fn("AccountsRepo.deleteSession")(function* (id: string) {
    yield* sql`DELETE FROM sessions WHERE id = ${id}`;
  });

  /** Failed sign-ins for this email in the current window. */
  const recentFailures = Effect.fn("AccountsRepo.recentFailures")(function* (email: string) {
    const since = new Date(Date.now() - ATTEMPT_WINDOW_MINUTES * 60_000).toISOString();
    const rows = yield* sql<{ readonly failures: number }>`
      SELECT failures FROM sign_in_attempts
      WHERE email = ${email.trim()} AND window_start > ${since}`;
    return rows[0]?.failures ?? 0;
  });

  const recordFailure = Effect.fn("AccountsRepo.recordFailure")(function* (email: string) {
    const since = new Date(Date.now() - ATTEMPT_WINDOW_MINUTES * 60_000).toISOString();
    yield* sql`
      INSERT INTO sign_in_attempts (email, failures, window_start)
      VALUES (${email.trim()}, 1, ${now()})
      ON CONFLICT (email) DO UPDATE SET
        failures = CASE WHEN window_start > ${since} THEN failures + 1 ELSE 1 END,
        window_start = CASE WHEN window_start > ${since} THEN window_start ELSE ${now()} END`;
  });

  const clearFailures = Effect.fn("AccountsRepo.clearFailures")(function* (email: string) {
    yield* sql`DELETE FROM sign_in_attempts WHERE email = ${email.trim()}`;
  });

  /* ---------------------------------------------------------------------- password reset */

  /**
   * Counts a reset request against each key (`email:…`, `ip:…`), unless one of them already
   * has its `limit` of requests in the window. Returns false then, and counts nothing.
   */
  const allowResetRequest = Effect.fn("AccountsRepo.allowResetRequest")(function* (
    limits: ReadonlyArray<{ readonly key: string; readonly limit: number }>,
  ) {
    const since = new Date(Date.now() - RESET_WINDOW_MINUTES * 60_000).toISOString();
    for (const { key, limit } of limits) {
      yield* sql`DELETE FROM password_reset_requests WHERE key = ${key} AND created_at <= ${since}`;
      const rows = yield* sql<{ readonly n: number }>`
        SELECT COUNT(*) AS n FROM password_reset_requests WHERE key = ${key}`;
      if ((rows[0]?.n ?? 0) >= limit) return false;
    }
    for (const { key } of limits) {
      yield* sql`INSERT INTO password_reset_requests (key, created_at) VALUES (${key}, ${now()})`;
    }
    return true;
  });

  /** Stores a reset token by its hash. Links already sent keep working until they expire. */
  const createPasswordReset = Effect.fn("AccountsRepo.createPasswordReset")(function* (
    id: string,
    userId: string,
  ) {
    const expiresAt = new Date(Date.now() + RESET_MINUTES * 60_000).toISOString();
    yield* sql`DELETE FROM password_resets WHERE user_id = ${userId} AND expires_at <= ${now()}`;
    yield* sql`
      INSERT INTO password_resets (id, user_id, expires_at) VALUES (${id}, ${userId}, ${expiresAt})`;
  });

  /** Uses up a reset token: the account it belongs to, if it is still valid. */
  const consumePasswordReset = Effect.fn("AccountsRepo.consumePasswordReset")(function* (
    id: string,
  ) {
    const rows = yield* sql<{ readonly userId: string }>`
      DELETE FROM password_resets WHERE id = ${id} AND expires_at > ${now()}
      RETURNING user_id`;
    return Option.fromNullishOr(rows[0]?.userId);
  });

  const passwordHash = Effect.fn("AccountsRepo.passwordHash")(function* (userId: string) {
    const rows = yield* sql<{ readonly passwordHash: string | null }>`
      SELECT password_hash FROM users WHERE id = ${userId}`;
    return rows[0]?.passwordHash ?? null;
  });

  /**
   * Sets a new password. Signs out every session but `keepSessionId` (all of them when null),
   * removes every reset link, and lifts a sign-in lockout.
   */
  const setPassword = Effect.fn("AccountsRepo.setPassword")(function* (
    userId: string,
    hash: string,
    keepSessionId: string | null,
  ) {
    yield* sql`UPDATE users SET password_hash = ${hash} WHERE id = ${userId}`;
    yield* sql`DELETE FROM sessions WHERE user_id = ${userId} AND id IS NOT ${keepSessionId}`;
    yield* sql`DELETE FROM password_resets WHERE user_id = ${userId}`;
    yield* sql`
      DELETE FROM sign_in_attempts WHERE email = (SELECT email FROM users WHERE id = ${userId})`;
  });

  /* --------------------------------------------------------------------------- dashboard */

  const dashboard = Effect.fn("AccountsRepo.dashboard")(function* (user: SessionUser) {
    const [listings, horses, posts, shops, products] = yield* Effect.all(
      [
        sql<{
          readonly id: number;
          readonly slug: string;
          readonly category: Category;
          readonly title: string;
          readonly images: string;
          readonly price: number | null;
          readonly currency: Currency;
          readonly status: Status;
          readonly saleStatus: SaleStatus;
          readonly updatedAt: string;
        }>`
          SELECT id, slug, category, title, images, price, currency, status, sale_status,
            updated_at
          FROM listings WHERE user_id = ${user.id} ORDER BY updated_at DESC, id DESC`,
        sql<{
          readonly id: number;
          readonly slug: string;
          readonly name: string;
          readonly role: HorseRole;
          readonly images: string;
          readonly status: Status;
          readonly resultCount: number;
        }>`
          SELECT h.id, h.slug, h.name, h.role, h.images, h.status,
            (SELECT COUNT(*) FROM horse_results r WHERE r.horse_id = h.id) AS result_count
          FROM horses h WHERE h.user_id = ${user.id} ORDER BY h.position, h.id DESC`,
        sql<{
          readonly id: number;
          readonly slug: string;
          readonly title: string;
          readonly image: string | null;
          readonly status: Status;
          readonly publishedAt: string;
        }>`
          SELECT id, slug, title, image, status, published_at FROM posts
          WHERE user_id = ${user.id} ORDER BY published_at DESC, id DESC`,
        sql<MyShop>`SELECT slug, name, stand, cover, status FROM shops WHERE user_id = ${user.id}`,
        sql<{
          readonly id: number;
          readonly slug: string;
          readonly name: string;
          readonly images: string;
          readonly price: number;
          readonly stock: number | null;
          readonly status: Status;
        }>`
          SELECT p.id, p.slug, p.name, p.images, p.price, p.stock, p.status
          FROM products p JOIN shops s ON s.id = p.shop_id
          WHERE s.user_id = ${user.id} ORDER BY p.position, p.id DESC`,
      ],
      { concurrency: "unbounded" },
    );
    return {
      account: user.account,
      listings: listings.map((l): MyListing => ({
        id: l.id,
        slug: l.slug,
        category: l.category,
        title: l.title,
        image: firstImage(l.images),
        price: l.price,
        currency: l.currency,
        status: l.status,
        saleStatus: l.saleStatus,
        updatedAt: l.updatedAt,
      })),
      horses: horses.map((h): MyHorse => ({
        id: h.id,
        slug: h.slug,
        name: h.name,
        role: h.role,
        image: firstImage(h.images),
        status: h.status,
        resultCount: h.resultCount,
      })),
      posts: posts satisfies ReadonlyArray<MyPost>,
      shop: shops[0] ?? null,
      products: products.map((p): MyProduct => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        image: firstImage(p.images),
        price: p.price,
        stock: p.stock,
        status: p.status,
      })),
    } satisfies Dashboard;
  });

  /* ---------------------------------------------------------------------------- listings */

  const listing = Effect.fn("AccountsRepo.listing")(function* (userId: string, id: number) {
    const rows = yield* sql<ListingRow>`
      SELECT * FROM listings WHERE id = ${id} AND user_id = ${userId}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toEditableListing));
  });

  const createListing = Effect.fn("AccountsRepo.createListing")(function* (
    userId: string,
    input: ListingInput,
  ) {
    const base = slugify(input.title);
    const slug = freeSlug(
      base,
      yield* sql<{ readonly slug: string }>`
        SELECT slug FROM listings WHERE ${slugsLike(base)}`,
    );
    const rows = yield* sql<{ readonly id: number }>`
      INSERT INTO listings ${sql.insert({ ...listingColumns(input), slug, userId, demo: 0 })}
      RETURNING id`;
    return { id: rows[0]!.id, slug, status: input.status } satisfies Saved;
  });

  const updateListing = Effect.fn("AccountsRepo.updateListing")(function* (
    userId: string,
    id: number,
    input: ListingInput,
  ) {
    const rows = yield* sql<{ readonly id: number; readonly slug: string }>`
      UPDATE listings SET ${sql.update(listingColumns(input))}
      WHERE id = ${id} AND user_id = ${userId} RETURNING id, slug`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((r): Saved => ({ id: r.id, slug: r.slug, status: input.status })),
    );
  });

  const listingState = Effect.fn("AccountsRepo.listingState")(function* (
    userId: string,
    id: number,
    state: ListingState,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      UPDATE listings SET
        status = COALESCE(${state.status ?? null}, status),
        sale_status = COALESCE(${state.saleStatus ?? null}, sale_status),
        updated_at = ${now()}
      WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  const deleteListing = Effect.fn("AccountsRepo.deleteListing")(function* (
    userId: string,
    id: number,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      DELETE FROM listings WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  /* ------------------------------------------------------------------------------- store */

  const store = Effect.fn("AccountsRepo.store")(function* (userId: string) {
    const rows = yield* sql<{
      readonly name: string;
      readonly tagline: string | null;
      readonly bio: string | null;
      readonly bioLanguage: Locale;
      readonly cover: string | null;
      readonly avatar: string | null;
      readonly sellerType: SellerType;
      readonly country: string | null;
      readonly region: string | null;
      readonly city: string | null;
      readonly languages: string;
      readonly founded: number | null;
      readonly website: string | null;
    }>`
      SELECT name, tagline, bio, bio_language, cover, avatar, seller_type, country, region, city,
        languages, founded, website
      FROM users WHERE id = ${userId}`;
    const row = rows[0]!;
    return { ...row, languages: parseJson<Locale[]>(row.languages, []) } satisfies StoreInput;
  });

  const updateStore = Effect.fn("AccountsRepo.updateStore")(function* (
    userId: string,
    input: StoreInput,
  ) {
    yield* sql`
      UPDATE users SET ${sql.update({
        name: input.name.trim(),
        tagline: clean(input.tagline),
        bio: clean(input.bio),
        bioLanguage: input.bioLanguage,
        cover: input.cover,
        // A new cover is the seller's own photo: it needs no credit.
        coverCredit: null,
        avatar: input.avatar,
        sellerType: input.sellerType,
        country: input.country,
        region: clean(input.region),
        city: clean(input.city),
        languages: json(input.languages),
        founded: input.founded,
        website: clean(input.website),
      })}
      WHERE id = ${userId}`;
    return yield* store(userId);
  });

  /* ------------------------------------------------------------------------------ horses */

  const horse = Effect.fn("AccountsRepo.horse")(function* (userId: string, id: number) {
    const rows = yield* sql<HorseRow>`
      SELECT * FROM horses WHERE id = ${id} AND user_id = ${userId}`;
    const row = rows[0];
    if (!row) return Option.none<EditableHorse>();
    const results = yield* sql<{
      readonly date: string;
      readonly event: string;
      readonly country: string | null;
      readonly className: string | null;
      readonly placing: number | null;
      readonly score: string | null;
    }>`
      SELECT date, event, country, class AS class_name, placing, score
      FROM horse_results WHERE horse_id = ${id} ORDER BY date DESC, id DESC`;
    return Option.some<EditableHorse>({
      id: row.id,
      slug: row.slug,
      status: row.status,
      name: row.name,
      role: row.role,
      breed: row.breed,
      studbook: row.studbook,
      sex: row.sex,
      birthYear: row.birthYear,
      heightCm: row.heightCm,
      color: row.color,
      levelCm: row.levelCm,
      sire: row.sire,
      dam: row.dam,
      damSire: row.damSire,
      sireSire: row.sireSire,
      sireDam: row.sireDam,
      damDam: row.damDam,
      damLine: row.damLine,
      studFee: row.studFee,
      studCurrency: row.studCurrency,
      semen: parseJson<Semen[]>(row.semen, []),
      description: row.description,
      language: row.language,
      images: parseJson<string[]>(row.images, []),
      results,
    });
  });

  const writeResults = (horseId: number, input: HorseInput) =>
    Effect.gen(function* () {
      yield* sql`DELETE FROM horse_results WHERE horse_id = ${horseId}`;
      if (input.results.length === 0) return;
      yield* sql`INSERT INTO horse_results ${sql.insert(
        input.results.map((r) => ({
          horseId,
          date: r.date,
          event: r.event.trim(),
          country: r.country,
          discipline: "show-jumping",
          class: clean(r.className),
          placing: r.placing,
          score: clean(r.score),
        })) as unknown as [Record<string, unknown>, ...Array<Record<string, unknown>>],
      )}`;
    });

  const createHorse = Effect.fn("AccountsRepo.createHorse")(function* (
    userId: string,
    input: HorseInput,
  ) {
    const base = slugify(input.name);
    const slug = freeSlug(
      base,
      yield* sql<{ readonly slug: string }>`
        SELECT slug FROM horses WHERE user_id = ${userId}
          AND ${slugsLike(base)}`,
    );
    const rows = yield* sql<{ readonly id: number }>`
      INSERT INTO horses ${sql.insert({ ...horseColumns(input), slug, userId, position: 0 })}
      RETURNING id`;
    const id = rows[0]!.id;
    yield* writeResults(id, input);
    return { id, slug, status: input.status } satisfies Saved;
  });

  const updateHorse = Effect.fn("AccountsRepo.updateHorse")(function* (
    userId: string,
    id: number,
    input: HorseInput,
  ) {
    const rows = yield* sql<{ readonly id: number; readonly slug: string }>`
      UPDATE horses SET ${sql.update(horseColumns(input))}
      WHERE id = ${id} AND user_id = ${userId} RETURNING id, slug`;
    const row = rows[0];
    if (!row) return Option.none<Saved>();
    yield* writeResults(id, input);
    return Option.some<Saved>({ id: row.id, slug: row.slug, status: input.status });
  });

  const horseState = Effect.fn("AccountsRepo.horseState")(function* (
    userId: string,
    id: number,
    status: Status,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      UPDATE horses SET status = ${status} WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  const deleteHorse = Effect.fn("AccountsRepo.deleteHorse")(function* (userId: string, id: number) {
    const rows = yield* sql<{ readonly id: number }>`
      DELETE FROM horses WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  /* ------------------------------------------------------------------------------- posts */

  /** Whether the horse is the seller's own (a post can only be about one of theirs). */
  const ownsHorse = Effect.fn("AccountsRepo.ownsHorse")(function* (
    userId: string,
    horseId: number | null,
  ) {
    if (horseId === null) return true;
    const rows = yield* sql`SELECT 1 FROM horses WHERE id = ${horseId} AND user_id = ${userId}`;
    return rows.length > 0;
  });

  const post = Effect.fn("AccountsRepo.post")(function* (userId: string, id: number) {
    const rows = yield* sql<{
      readonly id: number;
      readonly slug: string;
      readonly title: string;
      readonly body: string;
      readonly language: Locale;
      readonly image: string | null;
      readonly horseId: number | null;
      readonly status: Status;
      readonly publishedAt: string;
    }>`
      SELECT id, slug, title, body, language, image, horse_id, status, published_at
      FROM posts WHERE id = ${id} AND user_id = ${userId}`;
    return Option.fromNullishOr(rows[0]) satisfies Option.Option<EditablePost>;
  });

  const postColumns = (input: PostInput) => ({
    status: input.status,
    title: input.title.trim(),
    body: input.body.trim(),
    language: input.language,
    image: input.image,
    horseId: input.horseId,
  });

  const createPost = Effect.fn("AccountsRepo.createPost")(function* (
    userId: string,
    input: PostInput,
  ) {
    const base = slugify(input.title);
    const slug = freeSlug(
      base,
      yield* sql<{ readonly slug: string }>`
        SELECT slug FROM posts WHERE user_id = ${userId}
          AND ${slugsLike(base)}`,
    );
    const rows = yield* sql<{ readonly id: number }>`
      INSERT INTO posts ${sql.insert({ ...postColumns(input), slug, userId, publishedAt: now() })}
      RETURNING id`;
    return { id: rows[0]!.id, slug, status: input.status } satisfies Saved;
  });

  const updatePost = Effect.fn("AccountsRepo.updatePost")(function* (
    userId: string,
    id: number,
    input: PostInput,
  ) {
    const rows = yield* sql<{ readonly id: number; readonly slug: string }>`
      UPDATE posts SET ${sql.update(postColumns(input))}
      WHERE id = ${id} AND user_id = ${userId} RETURNING id, slug`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((r): Saved => ({ id: r.id, slug: r.slug, status: input.status })),
    );
  });

  const postState = Effect.fn("AccountsRepo.postState")(function* (
    userId: string,
    id: number,
    status: Status,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      UPDATE posts SET status = ${status} WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  const deletePost = Effect.fn("AccountsRepo.deletePost")(function* (userId: string, id: number) {
    const rows = yield* sql<{ readonly id: number }>`
      DELETE FROM posts WHERE id = ${id} AND user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  /* -------------------------------------------------------------------------------- shop */

  const shop = Effect.fn("AccountsRepo.shop")(function* (userId: string) {
    const rows = yield* sql<ShopRow>`SELECT * FROM shops WHERE user_id = ${userId}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toEditableShop));
  });

  /** Opens the seller's stand, or updates it. A new stand gets the next free pitch. */
  const saveShop = Effect.fn("AccountsRepo.saveShop")(function* (userId: string, input: ShopInput) {
    const existing = yield* sql<{ readonly id: number }>`
      SELECT id FROM shops WHERE user_id = ${userId}`;
    if (existing[0]) {
      yield* sql`UPDATE shops SET ${sql.update(shopColumns(input))} WHERE user_id = ${userId}`;
    } else {
      const base = slugify(input.name);
      const slug = freeSlug(
        base,
        yield* sql<{ readonly slug: string }>`
          SELECT slug FROM shops WHERE ${slugsLike(base)}`,
      );
      const [count] = yield* sql<{ readonly n: number }>`
        SELECT COUNT(*) AS n FROM shops WHERE user_id IS NOT NULL`;
      const n = (count?.n ?? 0) + 1;
      yield* sql`INSERT INTO shops ${sql.insert({
        ...shopColumns(input),
        slug,
        userId,
        // The sellers' row of the village, after the stands already there.
        stand: `N ${n}`,
        position: 1000 + n,
        demo: 0,
      })}`;
    }
    return (yield* shop(userId)).pipe(Option.getOrThrow);
  });

  const deleteShop = Effect.fn("AccountsRepo.deleteShop")(function* (userId: string) {
    const rows = yield* sql<{ readonly id: number }>`
      DELETE FROM shops WHERE user_id = ${userId} RETURNING id`;
    return rows.length > 0;
  });

  /* ---------------------------------------------------------------------------- products */

  const product = Effect.fn("AccountsRepo.product")(function* (userId: string, id: number) {
    const rows = yield* sql<ProductRow>`
      SELECT p.* FROM products p JOIN shops s ON s.id = p.shop_id
      WHERE p.id = ${id} AND s.user_id = ${userId}`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((row): EditableProduct => ({
        id: row.id,
        slug: row.slug,
        status: row.status,
        name: row.name,
        description: row.description,
        language: row.language,
        department: row.department,
        price: row.price,
        wasPrice: row.wasPrice,
        images: parseJson<string[]>(row.images, []),
        options: parseJson<ProductOption[]>(row.options, []),
        monogramFee: row.monogramFee,
        stock: row.stock,
        makeDays: row.makeDays,
      })),
    );
  });

  /** Adds a product to the seller's stand; none when they have no stand. */
  const createProduct = Effect.fn("AccountsRepo.createProduct")(function* (
    userId: string,
    input: ProductInput,
  ) {
    const [owned] = yield* sql<{ readonly id: number }>`
      SELECT id FROM shops WHERE user_id = ${userId}`;
    if (!owned) return Option.none<Saved>();
    const base = slugify(input.name);
    const slug = freeSlug(
      base,
      yield* sql<{ readonly slug: string }>`
        SELECT slug FROM products WHERE shop_id = ${owned.id}
          AND ${slugsLike(base)}`,
    );
    const rows = yield* sql<{ readonly id: number }>`
      INSERT INTO products ${sql.insert({
        ...productColumns(input),
        slug,
        shopId: owned.id,
        featured: 0,
        position: 0,
      })}
      RETURNING id`;
    return Option.some<Saved>({ id: rows[0]!.id, slug, status: input.status });
  });

  const ownedProduct = (userId: string) =>
    sql`shop_id IN (SELECT id FROM shops WHERE user_id = ${userId})`;

  const updateProduct = Effect.fn("AccountsRepo.updateProduct")(function* (
    userId: string,
    id: number,
    input: ProductInput,
  ) {
    const rows = yield* sql<{ readonly id: number; readonly slug: string }>`
      UPDATE products SET ${sql.update(productColumns(input))}
      WHERE id = ${id} AND ${ownedProduct(userId)} RETURNING id, slug`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((r): Saved => ({ id: r.id, slug: r.slug, status: input.status })),
    );
  });

  const productState = Effect.fn("AccountsRepo.productState")(function* (
    userId: string,
    id: number,
    status: Status,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      UPDATE products SET status = ${status}
      WHERE id = ${id} AND ${ownedProduct(userId)} RETURNING id`;
    return rows.length > 0;
  });

  const deleteProduct = Effect.fn("AccountsRepo.deleteProduct")(function* (
    userId: string,
    id: number,
  ) {
    const rows = yield* sql<{ readonly id: number }>`
      DELETE FROM products WHERE id = ${id} AND ${ownedProduct(userId)} RETURNING id`;
    return rows.length > 0;
  });

  /* ----------------------------------------------------------------------------- uploads */

  const saveUpload = Effect.fn("AccountsRepo.saveUpload")(function* (
    userId: string,
    bytes: Uint8Array,
    contentType: string,
  ) {
    const id = crypto.randomUUID();
    yield* sql`
      INSERT INTO uploads (id, user_id, content_type, size, bytes)
      VALUES (${id}, ${userId}, ${contentType}, ${bytes.byteLength}, ${bytes})`;
    return id;
  });

  const uploadCount = Effect.fn("AccountsRepo.uploadCount")(function* (userId: string) {
    const rows = yield* sql<{ readonly n: number }>`
      SELECT COUNT(*) AS n FROM uploads WHERE user_id = ${userId}`;
    return rows[0]?.n ?? 0;
  });

  return {
    uploadCount,
    findByEmail,
    create,
    sessionUser,
    createSession,
    userForSession,
    deleteSession,
    recentFailures,
    recordFailure,
    clearFailures,
    allowResetRequest,
    createPasswordReset,
    consumePasswordReset,
    passwordHash,
    setPassword,
    dashboard,
    listing,
    createListing,
    updateListing,
    listingState,
    deleteListing,
    store,
    updateStore,
    horse,
    createHorse,
    updateHorse,
    horseState,
    deleteHorse,
    ownsHorse,
    post,
    createPost,
    updatePost,
    postState,
    deletePost,
    shop,
    saveShop,
    deleteShop,
    product,
    createProduct,
    updateProduct,
    productState,
    deleteProduct,
    saveUpload,
  } as const;
});

export class AccountsRepo extends Context.Service<AccountsRepo, Effect.Success<typeof make>>()(
  "AccountsRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
