import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import type { Facets, Listing, ListingPage, ListingSummary } from "../shared/domain";
import { handleApi } from "./api";
import { createTestDb } from "./test/d1";

// The demo data (migrations/0002) doubles as the fixtures.
let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createTestDb();
  env = { DB: db.db } as unknown as Env;
  dispose = db.dispose;
});
afterAll(() => dispose());

const get = (path: string) => handleApi(new Request(`https://example.com/api${path}`), env);
const json = async <T>(path: string): Promise<T> => {
  const res = await get(path);
  expect(res.status).toBe(200);
  return (await res.json()) as T;
};
const search = (query: string) => json<ListingPage>(`/listings?${query}`);
const slugs = (page: ListingPage) => page.items.map((l) => l.slug);

describe("search", () => {
  it("lists a category, hiding sold listings unless asked", async () => {
    const horses = await search("category=horses");
    expect(horses.items.every((l) => l.category === "horses")).toBe(true);
    expect(slugs(horses)).not.toContain("jument-camargue-randonnee");
    const withSold = await search("category=horses&sold=true");
    expect(withSold.total).toBe(horses.total + 1);
  });

  it("puts available listings first, featured ones before the rest", async () => {
    const { items } = await search("category=horses&perPage=48");
    const reserved = items.findIndex((l) => l.saleStatus === "reserved");
    expect(reserved).toBe(items.length - 1);
    expect(items[0]?.featured).toBe(true);
  });

  it("filters by breed, discipline and suitability", async () => {
    const holsteiners = await search("breed=holsteiner");
    expect(holsteiners.total).toBe(2);
    const dressage = await search("discipline=dressage");
    expect(dressage.items.every((l) => l.disciplines.includes("dressage"))).toBe(true);
    expect(dressage.total).toBeGreaterThan(2);
    const children = await search("suitability=children");
    expect(slugs(children)).toContain("shetland-mare-lead-rein");
    expect(slugs(children)).not.toContain("garanhao-lusitano-ensino");
  });

  it("filters by age and height", async () => {
    const year = new Date().getUTCFullYear();
    const young = await search("category=horses&ageMax=5");
    expect(young.items.every((l) => (l.birthYear ?? 0) >= year - 5)).toBe(true);
    const tall = await search("heightMin=168");
    expect(tall.items.every((l) => (l.heightCm ?? 0) >= 168)).toBe(true);
    expect(slugs(tall)).toContain("holsteiner-wallach-springen-s");
  });

  it("compares prices across currencies, and leaves out prices on request", async () => {
    // 145,000 SEK is about €12,850: inside a £10,000–£11,000 range.
    const page = await search("priceMin=10000&priceMax=11000&currency=GBP");
    expect(slugs(page)).toContain("trakehner-sto-dressyr");
    const all = await search("priceMin=0&category=horses");
    expect(all.items.every((l) => l.price !== null)).toBe(true);
  });

  it("sorts by price", async () => {
    const { items } = await search("category=horses&sort=price-asc&perPage=48");
    const inEur = items.filter((l) => l.price !== null).map((l) => l.slug);
    expect(inEur[0]).toBe("pony-shetland-palomino-bambini");
  });

  it("searches text in titles, names and pedigrees", async () => {
    expect(slugs(await search("q=Olivo"))).toEqual(["semental-pre-tordo-alta-escuela"]);
  });

  it("pages results", async () => {
    const first = await search("perPage=5");
    const second = await search("perPage=5&page=2");
    expect(first.pages).toBe(Math.ceil(first.total / 5));
    expect(slugs(first)).not.toContain(slugs(second)[0]);
  });

  it("rejects invalid filters", async () => {
    expect((await get("/listings?sex=unicorn")).status).toBe(400);
  });
});

describe("a listing", () => {
  it("has its details, seller and photo credits", async () => {
    const listing = await json<Listing>("/listings/garanhao-lusitano-ensino");
    expect(listing).toMatchObject({
      language: "pt",
      breed: "lusitano",
      sex: "stallion",
      demo: true,
      seller: { slug: "coudelaria-vale-do-sorraia", verified: true, languages: ["pt", "en", "es"] },
    });
    expect(listing.photoCredits).toHaveLength(1);
    expect(listing.images[0]).toMatch(/^https:\/\/[a-z]+\.wikimedia\.org\/[^?]+$/);
  });

  it("is a 404 when it doesn't exist", async () => {
    expect((await get("/listings/nope")).status).toBe(404);
    expect((await get("/listings/nope/related")).status).toBe(404);
  });

  it("has related listings of the same kind", async () => {
    const related = await json<ListingSummary[]>("/listings/holsteiner-stute-springpferd/related");
    expect(related.length).toBeGreaterThan(0);
    expect(related.map((l) => l.slug)).not.toContain("holsteiner-stute-springpferd");
    expect(related.every((l) => l.category === "horses")).toBe(true);
  });
});

describe("facets", () => {
  it("counts listings per category, breed, discipline and country", async () => {
    const facets = await json<Facets>("/listings/facets");
    expect(facets.categories.find((c) => c.value === "property")?.count).toBe(2);
    expect(facets.breeds.find((b) => b.value === "pura-raza-espanola")?.count).toBe(2);
    expect(facets.countries.map((c) => c.value)).toContain("IS");
  });
});
