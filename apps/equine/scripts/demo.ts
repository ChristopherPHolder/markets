/**
 * Generates Equine's demo data as a migration: jumping stables with their horses, results,
 * news and horses for sale; transport for sale; and the show village's stands and products.
 * The data lives in `scripts/demo/*.ts`; every seller, stand, horse and person in it is
 * fictional, and every row is flagged `demo = 1`. The migration first deletes the demo rows
 * an earlier one wrote, so a database that already ran it is brought up to date.
 *
 * Photos are freely licensed Wikimedia Commons images listed in `scripts/demo/photos.json`,
 * hotlinked and credited where they appear. Each thing gets the photos whose title and
 * notes best match its photo hint, spreading the library so the same picture repeats as
 * little as possible. Products no photo matches get a studio shot drawn by
 * `scripts/demo/art.ts`, and stables and stands a crest from `scripts/demo/crest.ts`;
 * both are written to `public/images/demo/`.
 *
 *   pnpm demo-data
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Currency, toEur } from "../shared/currency.ts";
import { productArt } from "./demo/art.ts";
import { crest } from "./demo/crest.ts";
import { STABLES_1 } from "./demo/stables-1.ts";
import { STABLES_2 } from "./demo/stables-2.ts";
import { TRANSPORT } from "./demo/transport.ts";
import type { DemoHorse, DemoProduct, DemoSeller, DemoShop, DemoStable } from "./demo/types.ts";
import { SHOPS } from "./demo/village.ts";

interface Photo {
  readonly key: string;
  readonly small: string;
  readonly medium: string;
  readonly large: string;
  readonly author: string;
  readonly license: string;
  readonly source: string;
  readonly title: string;
  readonly notes: string;
}

/** A: jumping horses, B: wide hero shots, C: stables and yards, D: transport, E: goods. */
type Group = "A" | "B" | "C" | "D" | "E";

const LIBRARY: Readonly<Record<Group, ReadonlyArray<Photo>>> = (() => {
  const raw: Partial<Record<Group, Record<string, Omit<Photo, "key">>>> = JSON.parse(
    readFileSync(join(import.meta.dirname, "demo/photos.json"), "utf8"),
  );
  const group = (g: Group) => Object.entries(raw[g] ?? {}).map(([key, p]) => ({ key, ...p }));
  return { A: group("A"), B: group("B"), C: group("C"), D: group("D"), E: group("E") };
})();

const STOP = new Set(["the", "and", "with", "for", "over", "from", "in", "on", "of", "at", "a"]);
const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

/** How often each photo has been used so far, to spread them out. */
const used = new Map<string, number>();

/**
 * The best `count` photos for a hint, from the first group that has any. With `strict`, only
 * photos that share a word with the hint.
 */
function photos(
  groups: ReadonlyArray<Group>,
  hint: string,
  count: number,
  strict = false,
): ReadonlyArray<Photo> {
  const pool = groups.flatMap((g) => LIBRARY[g]);
  if (pool.length === 0) return [];
  const want = words(hint);
  const score = (p: Photo) => {
    const haystack = new Set(words(`${p.title} ${p.notes}`));
    const hits = want.filter((w) => haystack.has(w)).length;
    // Earlier groups first, then matching words, then the least used.
    const groupRank = groups.findIndex((g) => LIBRARY[g].includes(p));
    return hits * 10 - (used.get(p.key) ?? 0) * 6 - groupRank * 3;
  };
  const matches = (p: Photo) => {
    const haystack = new Set(words(`${p.title} ${p.notes}`));
    return want.some((w) => haystack.has(w));
  };
  const candidates = strict ? pool.filter(matches) : pool;
  const chosen: Photo[] = [];
  for (let i = 0; i < Math.min(count, candidates.length); i++) {
    const best = candidates
      .filter((p) => !chosen.includes(p))
      .reduce((a, b) => (score(b) > score(a) ? b : a));
    chosen.push(best);
    used.set(best.key, (used.get(best.key) ?? 0) + 1);
  }
  return chosen;
}

const credit = (p: Photo) => ({ author: p.author, license: p.license, source: p.source });

/* Drawn images, served as static files */
const PUBLIC = join(import.meta.dirname, "../public");
const DRAWN = "/images/demo";
rmSync(join(PUBLIC, DRAWN), { recursive: true, force: true });
mkdirSync(join(PUBLIC, DRAWN, "crests"), { recursive: true });
mkdirSync(join(PUBLIC, DRAWN, "products"), { recursive: true });
let drawnCount = 0;
/** Writes an SVG under public/images/demo/ and returns its URL. */
const drawn = (path: string, svg: string) => {
  drawnCount++;
  writeFileSync(join(PUBLIC, DRAWN, path), svg);
  return `${DRAWN}/${path}`;
};
/** A crest for a stable, dealer or stand; private sellers show their initials. */
const crestFor = (slug: string, name: string) => drawn(`crests/${slug}.svg`, crest(name));
/** A product's colour, the first of its colour choices. */
const colourOf = (p: DemoProduct) => p.options.find((o) => o.name === "colour")?.values[0];
/** Studio shots of a product: one per colour it comes in, in the order the stand lists them. */
const productImages = (shop: DemoShop, p: DemoProduct, seed: number): ReadonlyArray<string> => {
  const colours = p.options.find((o) => o.name === "colour")?.values ?? [];
  if (colours.length <= 1) {
    return [
      drawn(
        `products/${shop.slug}-${p.slug}.svg`,
        productArt({ department: p.department, name: p.name, colour: colourOf(p), seed }),
      ),
    ];
  }
  return colours.map((colour, i) =>
    drawn(
      `products/${shop.slug}-${p.slug}-${i + 1}.svg`,
      productArt({ department: p.department, name: p.name, colour, seed }),
    ),
  );
};

/* SQL values */
const q = (value: string | number | boolean | null | undefined): string => {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
};
const json = (value: unknown) => q(JSON.stringify(value));
const timestamp = (day: string, hour = 9) =>
  q(`${day}T${String(hour).padStart(2, "0")}:00:00.000Z`);
const eur = (price: number | null, currency: Currency) =>
  price === null ? null : Math.round(toEur(price, currency));
const insert = (table: string, columns: Readonly<Record<string, string>>) =>
  `INSERT INTO ${table} (${Object.keys(columns).join(", ")}) VALUES (${Object.values(columns).join(", ")});`;

/**
 * The migration this run writes. Once a demo migration has run in production, the next
 * change to the demo data goes in a new one: number it after the last migration.
 */
const MIGRATION = "0012_demo.sql";

const lines: string[] = [
  "-- Generated by scripts/demo.ts: do not edit by hand.",
  "-- Demo data: fictional jumping stables, horses, transport and village stands.",
  "",
  "-- Clear the demo data an earlier migration wrote.",
  "DELETE FROM posts WHERE user_id IN (SELECT id FROM users WHERE demo = 1);",
  "DELETE FROM horse_results WHERE horse_id IN (",
  "  SELECT h.id FROM horses h JOIN users u ON u.id = h.user_id WHERE u.demo = 1);",
  "DELETE FROM listings WHERE demo = 1 OR user_id IN (SELECT id FROM users WHERE demo = 1);",
  "DELETE FROM horses WHERE user_id IN (SELECT id FROM users WHERE demo = 1);",
  "DELETE FROM users WHERE demo = 1;",
  "DELETE FROM products WHERE shop_id IN (SELECT id FROM shops WHERE demo = 1);",
  "DELETE FROM shops WHERE demo = 1;",
  "",
];

/* Sellers */
function seller(s: DemoSeller): void {
  const [cover] = photos(["C", "B", "A"], s.coverHint ?? "stable yard horses", 1);
  lines.push(
    insert("users", {
      id: q(s.slug),
      slug: q(s.slug),
      name: q(s.name),
      seller_type: q(s.type),
      country: q(s.country),
      region: q(s.region),
      city: q(s.city),
      founded: q(s.founded),
      languages: json(s.languages),
      verified: q(s.verified),
      tagline: q(s.tagline),
      bio: q(s.bio),
      bio_language: q(s.language),
      avatar: q(s.type === "private" ? null : crestFor(s.slug, s.name)),
      cover: q(cover?.large),
      cover_credit: cover ? json(credit(cover)) : "NULL",
      demo: "1",
      created_at: timestamp(s.joined),
    }),
  );
}

/** Photos for a horse: more for the ones people look at closely. */
function horsePhotos(h: DemoHorse): ReadonlyArray<Photo> {
  const hint = [h.photoHint, h.color, h.role === "youngster" ? "young" : "", h.sex].join(" ");
  const count = h.sale || h.role === "stallion" ? 3 : h.role === "sport" ? 2 : 1;
  return photos(["A"], hint, count);
}

const horseId = (seller: string, horse: string) =>
  `(SELECT id FROM horses WHERE user_id = ${q(seller)} AND slug = ${q(horse)})`;

let listingCount = 0;
let horseCount = 0;
let resultCount = 0;
let postCount = 0;

function stable(s: DemoStable): void {
  seller(s);
  s.horses.forEach((h, position) => {
    const pics = horsePhotos(h);
    horseCount++;
    lines.push(
      insert("horses", {
        user_id: q(s.slug),
        slug: q(h.slug),
        name: q(h.name),
        role: q(h.role),
        breed: q(h.breed),
        studbook: q(h.studbook),
        sex: q(h.sex),
        birth_year: q(h.birthYear),
        height_cm: q(h.heightCm),
        color: q(h.color),
        sire: q(h.sire),
        dam: q(h.dam),
        dam_sire: q(h.damSire),
        sire_sire: q(h.sireSire),
        sire_dam: q(h.sireDam),
        dam_dam: q(h.damDam),
        dam_line: q(h.damLine),
        level_cm: q(h.levelCm),
        stud_fee: q(h.studFee),
        stud_currency: q(h.studFee === undefined ? undefined : (h.studCurrency ?? "EUR")),
        semen: json(h.semen ?? []),
        disciplines: json(["show-jumping"]),
        description: q(h.description),
        language: q(s.language),
        images: json(pics.map((p) => p.medium)),
        photo_credits: json(pics.map(credit)),
        position: q(position),
        created_at: timestamp(s.joined),
      }),
    );
    for (const r of h.results ?? []) {
      resultCount++;
      lines.push(
        insert("horse_results", {
          horse_id: horseId(s.slug, h.slug),
          date: q(r.date),
          event: q(r.event),
          country: q(r.country),
          discipline: q("show-jumping"),
          class: q(r.className),
          placing: q(r.placing),
          score: q(r.score),
        }),
      );
    }
    const sale = h.sale;
    if (!sale) return;
    listingCount++;
    lines.push(
      insert("listings", {
        slug: q(sale.slug),
        user_id: q(s.slug),
        sale_status: q(sale.saleStatus ?? "available"),
        category: q("horses"),
        title: q(sale.title),
        description: q(sale.description),
        language: q(s.language),
        price: q(sale.price),
        currency: q(sale.currency),
        price_eur: q(eur(sale.price, sale.currency)),
        plus_vat: q(sale.plusVat ?? false),
        country: q(s.country),
        region: q(s.region),
        city: q(s.city),
        horse_id: horseId(s.slug, h.slug),
        horse_name: q(h.name),
        breed: q(h.breed),
        studbook: q(h.studbook),
        sex: q(h.sex),
        birth_year: q(h.birthYear),
        height_cm: q(h.heightCm),
        color: q(h.color),
        disciplines: json(["show-jumping"]),
        suitability: json(sale.suitability),
        sire: q(h.sire),
        dam: q(h.dam),
        dam_sire: q(h.damSire),
        sire_sire: q(h.sireSire),
        sire_dam: q(h.sireDam),
        dam_dam: q(h.damDam),
        dam_line: q(h.damLine),
        breeder: q(sale.breeder),
        level_competed_cm: q(sale.levelCompetedCm ?? h.levelCm),
        level_schooled_cm: q(sale.levelSchooledCm),
        traits: json(sale.traits),
        trial: q(sale.trial),
        xrays: q(sale.xrays),
        vet_check: q(sale.vetCheck),
        images: json(pics.map((p) => p.medium)),
        thumbnail: q(pics[0]?.small),
        photo_credits: json(pics.map(credit)),
        featured: q(sale.featured ?? false),
        views: q(sale.views),
        demo: "1",
        created_at: timestamp(sale.listed),
        updated_at: timestamp(sale.listed),
      }),
    );
  });
  for (const p of s.posts) {
    postCount++;
    const horse = p.horse ? s.horses.find((h) => h.slug === p.horse) : undefined;
    const [image] = photos(["A", "C"], `${p.photoHint ?? ""} ${horse?.color ?? ""}`, 1);
    lines.push(
      insert("posts", {
        user_id: q(s.slug),
        slug: q(p.slug),
        title: q(p.title),
        body: q(p.body),
        language: q(s.language),
        image: q(image?.medium),
        photo_credits: json(image ? [credit(image)] : []),
        horse_id: horse ? horseId(s.slug, horse.slug) : "NULL",
        published_at: timestamp(p.date),
      }),
    );
  }
  lines.push("");
}

for (const s of [...STABLES_1, ...STABLES_2]) stable(s);

/* Transport */
for (const s of TRANSPORT) {
  seller(s);
  for (const v of s.vehicles) {
    listingCount++;
    const pics = photos(["D"], `${v.photoHint} ${v.vehicleType}`, 2);
    lines.push(
      insert("listings", {
        slug: q(v.slug),
        user_id: q(s.slug),
        sale_status: q(v.saleStatus ?? "available"),
        category: q("transport"),
        title: q(v.title),
        description: q(v.description),
        language: q(s.language),
        price: q(v.price),
        currency: q(v.currency),
        price_eur: q(eur(v.price, v.currency)),
        plus_vat: q(v.plusVat ?? false),
        country: q(s.country),
        region: q(v.region ?? s.region),
        city: q(v.city ?? s.city),
        condition: q(v.condition),
        vehicle_type: q(v.vehicleType),
        horse_capacity: q(v.horseCapacity),
        vehicle_year: q(v.year),
        mileage_km: q(v.mileageKm),
        gvw_kg: q(v.gvwKg),
        payload_kg: q(v.payloadKg),
        make: q(v.make),
        builder: q(v.builder),
        living: q(v.living),
        berths: q(v.berths),
        features: json(v.features),
        images: json(pics.map((p) => p.medium)),
        thumbnail: q(pics[0]?.small),
        photo_credits: json(pics.map(credit)),
        featured: q(v.featured ?? false),
        views: q(v.views),
        demo: "1",
        created_at: timestamp(v.listed),
        updated_at: timestamp(v.listed),
      }),
    );
  }
  lines.push("");
}

/* The village */
let productCount = 0;
SHOPS.forEach((shop, position) => {
  const [cover] = photos(["E", "C"], shop.coverHint, 1);
  lines.push(
    insert("shops", {
      slug: q(shop.slug),
      name: q(shop.name),
      kind: q(shop.kind),
      tagline: q(shop.tagline),
      about: q(shop.about),
      language: q(shop.language),
      country: q(shop.country),
      city: q(shop.city),
      logo: q(crestFor(`stand-${shop.slug}`, shop.name)),
      cover: q(cover?.large),
      cover_credit: cover ? json(credit(cover)) : "NULL",
      stand: q(shop.stand),
      languages: json(shop.languages),
      founded: q(shop.founded),
      verified: q(shop.verified),
      rating: q(shop.rating),
      review_count: q(shop.reviewCount),
      shipping_fee: q(shop.shippingFee),
      free_shipping_over: q(shop.freeShippingOver),
      ship_days_min: q(shop.shipDaysMin),
      ship_days_max: q(shop.shipDaysMax),
      ships_to: json(shop.shipsTo),
      return_days: q(shop.returnDays),
      position: q(position),
      demo: "1",
    }),
  );
  const shopId = `(SELECT id FROM shops WHERE slug = ${q(shop.slug)})`;
  shop.products.forEach((p, i) => {
    productCount++;
    // A photo when the library has one of this kind of thing, otherwise a studio shot.
    const pics = photos(["E"], `${p.photoHint} ${p.department.replaceAll("-", " ")}`, 1, true);
    const images = pics[0] ? [pics[0].medium] : productImages(shop, p, productCount);
    lines.push(
      insert("products", {
        shop_id: shopId,
        slug: q(p.slug),
        name: q(p.name),
        description: q(p.description),
        language: q(shop.language),
        department: q(p.department),
        price: q(p.price),
        was_price: q(p.wasPrice),
        images: json(images),
        photo_credits: json(pics.map(credit)),
        options: json(p.options),
        monogram_fee: q(p.monogramFee),
        stock: q(p.stock),
        make_days: q(p.makeDays),
        featured: q(p.featured ?? false),
        position: q(i),
      }),
    );
  });
  lines.push("");
});

const out = join(import.meta.dirname, "../migrations", MIGRATION);
writeFileSync(out, `${lines.join("\n")}\n`);
const library = Object.values(LIBRARY).reduce((n, g) => n + g.length, 0);
console.log(
  `Wrote ${horseCount} horses (${resultCount} results, ${postCount} posts), ${listingCount} listings, ` +
    `${SHOPS.length} stands with ${productCount} products to ${out}, ` +
    `using ${used.size} of ${library} photos and ${drawnCount} drawn images.`,
);
