import { Effect } from "effect";
import { LANDING_PAGES } from "../shared/landing-pages";
import { DatabaseLive } from "@markets/platform/db";
import { type SitemapEntry, SitemapRepo } from "./repos/sitemap";

/** Fixed pages, in the order they appear in the sitemap. */
const STATIC_PATHS = [
  "/",
  "/clasificados",
  "/clasificados/embarcaciones-venta",
  "/clasificados/motores",
  "/clasificados/articulos-marinos",
  ...LANDING_PAGES.map((page) => `/${page.slug}`),
  "/brokers",
  "/blog",
  "/contacto",
  "/contacto-banner",
  "/terminos-aviso",
];

/** Private or per-visitor pages that crawlers should skip. */
const DISALLOWED_PATHS = [
  "/api/",
  "/panel",
  "/favoritos",
  "/comparar",
  "/login-and-register",
  "/recuperar-contrasena",
];

/** Sitemaps change when listings do; a short cache keeps crawls cheap without going stale. */
const SITEMAP_CACHE = "public, max-age=900";

const escapeXml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (ch) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[ch]!,
  );

/** W3C datetime (what sitemaps expect), or null when the stored value isn't a date. */
const lastmod = (value: string | null): string | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const urlEntry = (loc: string, modified: string | null = null) =>
  `  <url><loc>${escapeXml(loc)}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ""}</url>`;

export function renderSitemap(
  origin: string,
  data: {
    readonly listings: ReadonlyArray<SitemapEntry>;
    readonly sellers: ReadonlyArray<SitemapEntry>;
    readonly posts: ReadonlyArray<SitemapEntry>;
  },
): string {
  const abs = (path: string) => new URL(path, origin).href;
  const paged = (prefix: string, entries: ReadonlyArray<SitemapEntry>) =>
    entries.map((e) => urlEntry(abs(`${prefix}${encodeURIComponent(e.slug)}`), lastmod(e.lastmod)));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...STATIC_PATHS.map((path) => urlEntry(abs(path))),
    ...paged("/clasificado/", data.listings),
    ...paged("/user/", data.sellers),
    ...paged("/", data.posts),
    "</urlset>",
    "",
  ].join("\n");
}

export function renderRobots(origin: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${new URL("/sitemap.xml", origin).href}`,
    "",
  ].join("\n");
}

/** `GET /sitemap.xml`: every public page, with absolute URLs on the request's origin. */
export async function handleSitemap(request: Request, env: Env): Promise<Response> {
  const origin = new URL(request.url).origin;
  const data = await SitemapRepo.use((repo) => repo.entries()).pipe(
    Effect.provide(SitemapRepo.layer),
    Effect.provide(DatabaseLive(env.DB)),
    Effect.runPromise,
  );
  return new Response(renderSitemap(origin, data), {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": SITEMAP_CACHE,
    },
  });
}

/** `GET /robots.txt`. */
export function handleRobots(request: Request): Response {
  return new Response(renderRobots(new URL(request.url).origin), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
