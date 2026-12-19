/**
 * Generates `migrations/0002_import_mexicomarino.sql` (and 0003's attachments) from a scrape of mexicomarino.com
 * (listings.json, users.json, posts.json, and optionally thumbnails.json: a map from listing
 * slug to a verified small variant of its first image).
 *
 *   node scripts/import-mexicomarino.ts <seed-dir>
 *
 * Imported users get no email or password: their contact details stay private, and they
 * can't sign in until an account is claimed.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface ScrapedListing {
  id: number;
  slug: string;
  title: string;
  price: number | null;
  currency: "MXN" | "USD" | null;
  listingType: string;
  category: string | null;
  brand: string | null;
  model: string | null;
  boatType: string | null;
  condition: "nuevo" | "usado" | null;
  state: string | null;
  city: string | null;
  year: number | null;
  lengthFt: number | null;
  fuel: string | null;
  engineBrand: string | null;
  engineHours: number | null;
  horsepower: string | null;
  description: string;
  equipment: string[];
  images: string[];
  featured: boolean;
  status: "en-venta" | "vendido" | null;
  sellerSlug: string;
  views: number;
  createdAt: string;
  updatedAt: string | null;
  extra: Record<string, unknown> | null;
}

interface ScrapedUser {
  slug: string;
  name: string;
  accountType: string;
  avatar: string | null;
  description: string | null;
  socials: {
    facebook: string | null;
    instagram: string | null;
    tiktok: string | null;
    website: string | null;
  };
  featured: boolean;
  wpUserId: number | null;
  memberSince: string | null;
}

interface ScrapedPost {
  slug: string;
  title: string;
  author: string;
  publishedAt: string;
  excerpt: string;
  contentHtml: string;
  image: string | null;
  categories: string[];
  tags: string[];
}

const seedDir = process.argv[2];
if (!seedDir) {
  console.error("usage: node scripts/import-mexicomarino.ts <seed-dir>");
  process.exit(1);
}
const read = <A>(file: string): A => JSON.parse(readFileSync(join(seedDir, file), "utf8")) as A;
const listings = read<ScrapedListing[]>("listings.json");
const users = read<ScrapedUser[]>("users.json");
const posts = read<ScrapedPost[]>("posts.json");
const thumbnails: Record<string, string | null> = (() => {
  try {
    return read<Record<string, string | null>>("thumbnails.json");
  } catch {
    return {};
  }
})();

/** Some lengths are model numbers typed into the length field (e.g. 8534 ft). */
const lengthOf = (ft: number | null) => (ft !== null && ft > 0 && ft <= 300 ? ft : null);

/* SQL literal helpers ------------------------------------------------------------------------ */

const str = (value: string | null | undefined) =>
  value === null || value === undefined || value.trim() === ""
    ? "NULL"
    : `'${value.trim().replace(/'/g, "''")}'`;
const num = (value: number | null | undefined) =>
  value === null || value === undefined || !Number.isFinite(value) ? "NULL" : String(value);
const bool = (value: boolean) => (value ? "1" : "0");
const json = (value: unknown) => `'${JSON.stringify(value).replace(/'/g, "''")}'`;
const iso = (value: string | null | undefined) => {
  if (!value) return "NULL";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "NULL" : `'${date.toISOString()}'`;
};

/* Normalization ------------------------------------------------------------------------------ */

const ACCOUNT_TYPES = new Set(["particular", "empresarial", "broker", "distribuidor"]);
const userId = (u: ScrapedUser) => `wp-${u.wpUserId ?? u.slug}`;
const userIds = new Map(users.map((u) => [u.slug, userId(u)]));

/** Social links scraped from profiles are sometimes malformed (e.g. "http://@handle"). */
const cleanUrl = (url: string | null, platform?: string): string | null => {
  if (!url) return null;
  const handle = url.match(/^https?:\/\/@([\w.]+)\/?$/);
  if (handle && platform) return `https://www.${platform}.com/${handle[1]}`;
  try {
    return new URL(url).toString();
  } catch {
    return null;
  }
};

const categoryOf = (l: ScrapedListing): string => {
  if (l.category) return l.category;
  if (/sea-?doo|waverunner|jet ?ski|moto/i.test(l.title)) return "moto-acuatica";
  if (l.listingType === "motores") return "motor";
  if (l.listingType === "articulos-marinos") return "articulo-marino";
  return "lancha";
};

const CATEGORY_NAMES: Record<string, string> = {
  lancha: "Lancha",
  yate: "Yate",
  velero: "Velero",
  "moto-acuatica": "Moto Acuática",
};

/** A few listings have no title, or only a year: describe them from their attributes. */
const titleOf = (l: ScrapedListing): string => {
  const title = (l.title ?? "").trim();
  if (title && !/^\d+$/.test(title)) return title;
  const name = l.extra?.["nombreEmbarcacion"];
  return [
    title || l.year,
    l.boatType ?? CATEGORY_NAMES[categoryOf(l)] ?? "Embarcación",
    typeof name === "string" && name.trim() ? `“${name.trim()}”` : null,
  ]
    .filter(Boolean)
    .join(" ");
};

const SKIP_EXTRA = new Set(["equipamientoAdicional", "adjuntos", "horas", "lengthRaw", "yearRaw"]);

/** Flatten `extra` to string values; additional equipment joins the equipment list. */
const splitExtra = (l: ScrapedListing) => {
  const extra: Record<string, string> = {};
  const equipment = [...l.equipment];
  for (const [key, value] of Object.entries(l.extra ?? {})) {
    if (key === "equipamientoAdicional" && Array.isArray(value)) {
      for (const item of value)
        if (typeof item === "string" && !equipment.includes(item)) equipment.push(item);
      continue;
    }
    if (SKIP_EXTRA.has(key) || value === null || value === undefined || value === "") continue;
    if (Array.isArray(value)) extra[key] = value.join(", ");
    else if (typeof value === "string" || typeof value === "number") extra[key] = String(value);
  }
  return { extra, equipment };
};

/* Emit --------------------------------------------------------------------------------------- */

const lines: string[] = [
  "-- Content imported from mexicomarino.com. Generated by scripts/import-mexicomarino.ts; do not edit.",
  "",
];

for (const u of users) {
  const type = ACCOUNT_TYPES.has(u.accountType) ? u.accountType : "particular";
  lines.push(
    `INSERT INTO users (id, slug, name, account_type, avatar, description, facebook, instagram, tiktok, website, featured) VALUES (${[
      str(userId(u)),
      str(u.slug),
      str(u.name),
      str(type),
      str(u.avatar),
      str(u.description),
      str(cleanUrl(u.socials.facebook, "facebook")),
      str(cleanUrl(u.socials.instagram, "instagram")),
      str(cleanUrl(u.socials.tiktok, "tiktok")),
      str(cleanUrl(u.socials.website)),
      bool(u.featured),
    ].join(", ")});`,
  );
}
lines.push("");

for (const l of listings) {
  const seller = userIds.get(l.sellerSlug);
  if (!seller) throw new Error(`Unknown seller ${l.sellerSlug} for ${l.slug}`);
  const { extra, equipment } = splitExtra(l);
  lines.push(
    `INSERT INTO listings (id, slug, user_id, title, description, listing_type, category, price, currency, condition, brand, model, boat_type, state, city, year, length_ft, fuel, engine_brand, engine_hours, horsepower, equipment, images, thumbnail, extra, featured, sale_status, views, created_at, updated_at) VALUES (${[
      num(l.id),
      str(l.slug),
      str(seller),
      str(titleOf(l)),
      `'${(l.description ?? "").trim().replace(/'/g, "''")}'`,
      str(l.listingType),
      str(categoryOf(l)),
      num(l.price),
      str(l.currency),
      str(l.condition),
      str(l.brand),
      str(l.model),
      str(l.boatType),
      str(l.state),
      str(l.city),
      num(l.year),
      num(lengthOf(l.lengthFt)),
      str(l.fuel),
      str(l.engineBrand),
      num(l.engineHours),
      str(l.horsepower),
      json(equipment),
      json(l.images),
      str(thumbnails[l.slug] ?? l.images[0] ?? null),
      json(extra),
      bool(l.featured),
      str(l.status),
      num(l.views ?? 0),
      iso(l.createdAt),
      iso(l.updatedAt ?? l.createdAt),
    ].join(", ")});`,
  );
}
lines.push("");

for (const p of posts) {
  lines.push(
    `INSERT INTO posts (slug, title, author, published_at, excerpt, content_html, image, categories, tags) VALUES (${[
      str(p.slug),
      str(p.title),
      str(p.author),
      iso(p.publishedAt),
      str(p.excerpt),
      `'${p.contentHtml.replace(/'/g, "''")}'`,
      str(p.image),
      json(p.categories),
      json(p.tags),
    ].join(", ")});`,
  );
}

// Users "joined" when they first listed something.
lines.push(
  "",
  "UPDATE users SET created_at = COALESCE((SELECT MIN(created_at) FROM listings WHERE listings.user_id = users.id), created_at);",
  "",
);

const out = join(import.meta.dirname, "../migrations/0002_import_mexicomarino.sql");
writeFileSync(out, lines.join("\n"));
console.log(
  `Wrote ${out}: ${users.length} users, ${listings.length} listings, ${posts.length} posts`,
);

// Spec sheets (PDF/images) attached to listings. A separate migration because the column
// was added after 0002 was generated.
const attachments = listings
  .map((l) => ({
    id: l.id,
    urls: (Array.isArray(l.extra?.["adjuntos"]) ? (l.extra["adjuntos"] as unknown[]) : []).filter(
      (u): u is string => typeof u === "string" && u.startsWith("https://"),
    ),
  }))
  .filter((a) => a.urls.length > 0);
const attachmentsOut = join(import.meta.dirname, "../migrations/0003_listing_attachments.sql");
writeFileSync(
  attachmentsOut,
  [
    '-- Spec sheets attached to listings ("Ficha técnica"). Generated by scripts/import-mexicomarino.ts.',
    "ALTER TABLE listings ADD COLUMN attachments TEXT NOT NULL DEFAULT '[]';",
    "",
    ...attachments.map(
      (a) => `UPDATE listings SET attachments = ${json(a.urls)} WHERE id = ${a.id};`,
    ),
    "",
  ].join("\n"),
);
console.log(`Wrote ${attachmentsOut}: ${attachments.length} listings with attachments`);
