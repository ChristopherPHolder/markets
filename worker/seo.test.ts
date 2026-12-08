import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import { LANDING_PAGES } from "../shared/landing-pages";
import { handleRobots, handleSitemap } from "./seo";
import { createTestDb } from "./test/d1";
import { FIXTURES } from "./test/fixtures";

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createTestDb({
    migrations: (f) => !f.startsWith("0002_"),
    fixtures: `${FIXTURES}
      INSERT INTO users (id, slug, name, account_type) VALUES ('u4', 'sin-anuncios', 'Sin Anuncios', 'particular');
      INSERT INTO users (id, slug, name, account_type) VALUES ('u5', 'solo-borrador', 'Solo Borrador', 'particular');
      INSERT INTO listings (id, slug, user_id, title, listing_type, category, status) VALUES
        (6, 'draft-6', 'u5', 'Borrador', 'embarcaciones-venta', 'lancha', 'draft');
      UPDATE listings SET updated_at = '2025-01-02T03:04:05.000Z' WHERE slug = 'sea-ray-1';`,
  });
  env = { DB: db.db } as Env;
  dispose = db.dispose;
});
afterAll(() => dispose());

const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

describe("sitemap.xml", () => {
  it("lists static pages, published listings, sellers with listings and posts", async () => {
    const res = await handleSitemap(new Request("https://example.mx/sitemap.xml"), env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/xml/);
    expect(res.headers.get("cache-control")).toMatch(/max-age=\d+/);
    const xml = await res.text();
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset /);
    const urls = locs(xml);
    expect(urls).toEqual(
      expect.arrayContaining([
        "https://example.mx/",
        "https://example.mx/clasificados",
        "https://example.mx/clasificados/embarcaciones-venta",
        "https://example.mx/clasificados/motores",
        "https://example.mx/clasificados/articulos-marinos",
        "https://example.mx/brokers",
        "https://example.mx/blog",
        "https://example.mx/contacto",
        "https://example.mx/contacto-banner",
        "https://example.mx/terminos-aviso",
        "https://example.mx/yates-en-venta",
        "https://example.mx/lanchas-en-venta-yucatan",
        "https://example.mx/clasificado/sea-ray-1",
        "https://example.mx/clasificado/velero-4",
        "https://example.mx/user/marina-azul",
        "https://example.mx/user/juan-perez",
        "https://example.mx/user/yachts-mx",
        "https://example.mx/muelle",
        "https://example.mx/mercury-600",
      ]),
    );
    expect(urls).toHaveLength(10 + LANDING_PAGES.length + 4 + 3 + 2);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("skips drafts and sellers without published listings", async () => {
    const xml = await (
      await handleSitemap(new Request("https://example.mx/sitemap.xml"), env)
    ).text();
    expect(xml).not.toContain("draft-");
    expect(xml).not.toContain("/user/sin-anuncios");
    expect(xml).not.toContain("/user/solo-borrador");
  });

  it("uses updated_at as the listing's lastmod and the request origin", async () => {
    const xml = await (
      await handleSitemap(new Request("http://localhost:4396/sitemap.xml"), env)
    ).text();
    expect(xml).toContain(
      "<url><loc>http://localhost:4396/clasificado/sea-ray-1</loc><lastmod>2025-01-02T03:04:05.000Z</lastmod></url>",
    );
    expect(xml).toContain(
      "<url><loc>http://localhost:4396/muelle</loc><lastmod>2024-07-31T00:00:00.000Z</lastmod></url>",
    );
  });

  it("never exposes seller contact details", async () => {
    const xml = await (
      await handleSitemap(new Request("https://example.mx/sitemap.xml"), env)
    ).text();
    expect(xml).not.toContain("+5299");
    expect(xml).not.toContain("@");
  });
});

describe("robots.txt", () => {
  it("disallows private pages and points to the sitemap", async () => {
    const res = handleRobots(new Request("https://example.mx/robots.txt"));
    expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
    const text = await res.text();
    expect(text).toContain("User-agent: *");
    for (const path of ["/api/", "/panel", "/favoritos", "/comparar", "/login-and-register"]) {
      expect(text).toContain(`Disallow: ${path}\n`);
    }
    expect(text).toContain("Sitemap: https://example.mx/sitemap.xml");
  });
});
