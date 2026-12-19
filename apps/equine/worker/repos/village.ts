import { parseJson, toBool } from "@markets/platform/db";
import { Context, Effect, Layer, Option } from "effect";
import { SqlClient, type Statement } from "effect/sql";
import type {
  BagLine,
  DepartmentCount,
  PhotoCredit,
  Product,
  ProductOption,
  ProductPage,
  ProductQuery,
  ProductSummary,
  Shop,
  ShopCard,
  ShopDelivery,
  VillageOverview,
} from "../../shared/domain";
import type { Locale } from "../../shared/locales";
import type { Department, ShopKind } from "../../shared/village";
import { type PricedProduct, productKey } from "../pricing";

interface ShopRow {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
  readonly kind: ShopKind;
  readonly tagline: string;
  readonly about: string;
  readonly language: Locale;
  readonly country: string;
  readonly city: string | null;
  readonly logo: string | null;
  readonly cover: string | null;
  readonly coverCredit: string | null;
  readonly stand: string;
  readonly languages: string;
  readonly founded: number | null;
  readonly website: string | null;
  readonly verified: number;
  readonly rating: number | null;
  readonly reviewCount: number;
  readonly shippingFee: number;
  readonly freeShippingOver: number | null;
  readonly shipDaysMin: number;
  readonly shipDaysMax: number;
  readonly shipsTo: string;
  readonly returnDays: number;
  readonly demo: number;
  readonly productCount: number;
  readonly departments: string;
  readonly previews: string;
}

interface ProductRow {
  readonly id: number;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly language: Locale;
  readonly department: Department;
  readonly price: number;
  readonly wasPrice: number | null;
  readonly images: string;
  readonly photoCredits: string;
  readonly options: string;
  readonly monogramFee: number | null;
  readonly stock: number | null;
  readonly makeDays: number | null;
  readonly featured: number;
  readonly shopSlug: string;
  readonly shopName: string;
  readonly shopStand: string;
}

/** Products per page on the village's shop. */
const PER_PAGE = 24;

/** Drafts (a stand not yet opened, a product not yet published) stay off the village. */
const LIVE_SHOP = "s.status = 'published'";
const LIVE_PRODUCT = "p.status = 'published' AND s.status = 'published'";

const SHOP_COLUMNS = `s.*,
  (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id AND p.status = 'published')
    AS product_count,
  (SELECT json_group_array(department) FROM (
    SELECT department FROM products p WHERE p.shop_id = s.id AND p.status = 'published'
    GROUP BY department ORDER BY COUNT(*) DESC, MIN(position))) AS departments,
  (SELECT json_group_array(image) FROM (
    SELECT json_extract(p.images, '$[0]') AS image FROM products p
    WHERE p.shop_id = s.id AND p.status = 'published' AND json_array_length(p.images) > 0
    ORDER BY p.featured DESC, p.position LIMIT 3)) AS previews`;

const PRODUCT_COLUMNS = `p.*, s.slug AS shop_slug, s.name AS shop_name, s.stand AS shop_stand`;

const toCard = (row: ShopRow): ShopCard => ({
  slug: row.slug,
  name: row.name,
  kind: row.kind,
  tagline: row.tagline,
  language: row.language,
  country: row.country,
  city: row.city,
  logo: row.logo,
  cover: row.cover,
  stand: row.stand,
  verified: toBool(row.verified),
  rating: row.rating,
  reviewCount: row.reviewCount,
  productCount: row.productCount,
  departments: parseJson<Department[]>(row.departments, []),
  previews: parseJson<string[]>(row.previews, []),
  demo: toBool(row.demo),
});

const deliveryOf = (row: ShopRow): ShopDelivery => ({
  shippingFee: row.shippingFee,
  freeShippingOver: row.freeShippingOver,
  shipDaysMin: row.shipDaysMin,
  shipDaysMax: row.shipDaysMax,
  shipsTo: parseJson<string[]>(row.shipsTo, []),
  returnDays: row.returnDays,
});

const toShop = (row: ShopRow): Shop => ({
  ...toCard(row),
  about: row.about,
  coverCredit: parseJson<PhotoCredit | null>(row.coverCredit, null),
  languages: parseJson<string[]>(row.languages, []),
  founded: row.founded,
  website: row.website,
  delivery: deliveryOf(row),
});

const toSummary = (row: ProductRow): ProductSummary => ({
  slug: row.slug,
  name: row.name,
  department: row.department,
  price: row.price,
  wasPrice: row.wasPrice,
  image: parseJson<string[]>(row.images, [])[0] ?? null,
  altImage: parseJson<string[]>(row.images, [])[1] ?? null,
  stock: row.stock,
  featured: toBool(row.featured),
  shop: { slug: row.shopSlug, name: row.shopName, stand: row.shopStand },
  colours:
    parseJson<ProductOption[]>(row.options, []).find((o) => o.name === "colour")?.values ?? [],
});

const ORDER_BY: Record<NonNullable<ProductQuery["sort"]>, string> = {
  featured: "p.featured DESC, p.position, p.id",
  "price-asc": "p.price ASC, p.id",
  "price-desc": "p.price DESC, p.id",
  newest: "p.created_at DESC, p.id DESC",
};

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  /** Every stand in the village map's order, the departments, and featured products. */
  const overview = Effect.fn("VillageRepo.overview")(function* () {
    const [shops, departments, picks] = yield* Effect.all(
      [
        sql<ShopRow>`
          SELECT ${sql.literal(SHOP_COLUMNS)} FROM shops s WHERE ${sql.literal(LIVE_SHOP)}
          ORDER BY s.position, s.name`,
        sql<DepartmentCount>`
          SELECT department, COUNT(*) AS count,
            (SELECT json_extract(x.images, '$[0]') FROM products x JOIN shops y ON y.id = x.shop_id
              WHERE x.department = p.department AND json_array_length(x.images) > 0
                AND x.status = 'published' AND y.status = 'published'
              ORDER BY x.featured DESC, x.position LIMIT 1) AS image
          FROM products p JOIN shops s ON s.id = p.shop_id WHERE ${sql.literal(LIVE_PRODUCT)}
          GROUP BY department ORDER BY count DESC, department`,
        sql<ProductRow>`
          SELECT ${sql.literal(PRODUCT_COLUMNS)} FROM products p JOIN shops s ON s.id = p.shop_id
          WHERE p.featured = 1 AND ${sql.literal(LIVE_PRODUCT)}
          ORDER BY p.position, p.id LIMIT 12`,
      ],
      { concurrency: "unbounded" },
    );
    return {
      shops: shops.map(toCard),
      departments,
      picks: picks.map(toSummary),
    } satisfies VillageOverview;
  });

  const findShop = Effect.fn("VillageRepo.findShop")(function* (slug: string) {
    const rows = yield* sql<ShopRow>`
      SELECT ${sql.literal(SHOP_COLUMNS)} FROM shops s
      WHERE s.slug = ${slug} AND ${sql.literal(LIVE_SHOP)}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toShop));
  });

  const products = Effect.fn("VillageRepo.products")(function* (query: ProductQuery) {
    const page = Math.max(1, Math.trunc(query.page ?? 1) || 1);
    const clauses: Array<Statement.Fragment> = [sql.literal(LIVE_PRODUCT)];
    if (query.department) clauses.push(sql`p.department = ${query.department}`);
    if (query.shop) clauses.push(sql`s.slug = ${query.shop}`);
    if (query.q?.trim()) {
      const like = `%${query.q.trim()}%`;
      clauses.push(sql`(p.name LIKE ${like} OR p.description LIKE ${like} OR s.name LIKE ${like})`);
    }
    const filter = sql.and(clauses);
    const [countRows, rows] = yield* Effect.all(
      [
        sql<{ readonly total: number }>`
          SELECT COUNT(*) AS total FROM products p JOIN shops s ON s.id = p.shop_id
          WHERE ${filter}`,
        sql<ProductRow>`
          SELECT ${sql.literal(PRODUCT_COLUMNS)} FROM products p JOIN shops s ON s.id = p.shop_id
          WHERE ${filter}
          ORDER BY ${sql.literal(ORDER_BY[query.sort ?? "featured"])}
          LIMIT ${PER_PAGE} OFFSET ${(page - 1) * PER_PAGE}`,
      ],
      { concurrency: "unbounded" },
    );
    const total = countRows[0]?.total ?? 0;
    return {
      items: rows.map(toSummary),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PER_PAGE)),
    } satisfies ProductPage;
  });

  const product = Effect.fn("VillageRepo.product")(function* (shopSlug: string, slug: string) {
    const [shopRows, rows] = yield* Effect.all(
      [
        sql<ShopRow>`
          SELECT ${sql.literal(SHOP_COLUMNS)} FROM shops s
          WHERE s.slug = ${shopSlug} AND ${sql.literal(LIVE_SHOP)}`,
        sql<ProductRow>`
          SELECT ${sql.literal(PRODUCT_COLUMNS)} FROM products p JOIN shops s ON s.id = p.shop_id
          WHERE s.slug = ${shopSlug} AND p.slug = ${slug} AND ${sql.literal(LIVE_PRODUCT)}`,
      ],
      { concurrency: "unbounded" },
    );
    const [shop] = shopRows;
    const [row] = rows;
    if (!shop || !row) return Option.none<Product>();
    return Option.some<Product>({
      ...toSummary(row),
      description: row.description,
      language: row.language,
      images: parseJson<string[]>(row.images, []),
      photoCredits: parseJson<PhotoCredit[]>(row.photoCredits, []),
      options: parseJson<ProductOption[]>(row.options, []),
      monogramFee: row.monogramFee,
      makeDays: row.makeDays,
      shopDelivery: deliveryOf(shop),
    });
  });

  /** The products in a bag, with their stands, by `productKey`. */
  const forBag = Effect.fn("VillageRepo.forBag")(function* (lines: ReadonlyArray<BagLine>) {
    const keys = JSON.stringify([...new Set(lines.map((l) => productKey(l.shop, l.product)))]);
    const rows = yield* sql<ProductRow & { readonly shop: string }>`
      SELECT ${sql.literal(PRODUCT_COLUMNS)}, json_object(
          'slug', s.slug, 'name', s.name, 'stand', s.stand, 'logo', s.logo,
          'shippingFee', s.shipping_fee, 'freeShippingOver', s.free_shipping_over,
          'shipDaysMin', s.ship_days_min, 'shipDaysMax', s.ship_days_max,
          'shipsTo', json(s.ships_to), 'returnDays', s.return_days) AS shop
      FROM products p JOIN shops s ON s.id = p.shop_id
      WHERE s.slug || '/' || p.slug IN (SELECT value FROM json_each(${keys}))
        AND ${sql.literal(LIVE_PRODUCT)}`;
    const found = new Map<string, PricedProduct>();
    for (const row of rows) {
      const shop = parseJson<
        {
          slug: string;
          name: string;
          stand: string;
          logo: string | null;
        } & ShopDelivery
      >(row.shop, null as never);
      found.set(productKey(row.shopSlug, row.slug), {
        shop: {
          slug: shop.slug,
          name: shop.name,
          stand: shop.stand,
          logo: shop.logo,
          delivery: {
            shippingFee: shop.shippingFee,
            freeShippingOver: shop.freeShippingOver,
            shipDaysMin: shop.shipDaysMin,
            shipDaysMax: shop.shipDaysMax,
            shipsTo: shop.shipsTo,
            returnDays: shop.returnDays,
          },
        },
        slug: row.slug,
        name: row.name,
        image: parseJson<string[]>(row.images, [])[0] ?? null,
        images: parseJson<string[]>(row.images, []),
        price: row.price,
        options: parseJson<ProductOption[]>(row.options, []),
        monogramFee: row.monogramFee,
        stock: row.stock,
        makeDays: row.makeDays,
      });
    }
    return found as ReadonlyMap<string, PricedProduct>;
  });

  return { overview, findShop, products, product, forBag } as const;
});

export class VillageRepo extends Context.Service<VillageRepo, Effect.Success<typeof make>>()(
  "VillageRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
