import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import { convert, toEur } from "../shared/currency";
import type { Facets, Listing, ListingPage, ListingSummary } from "../shared/domain";
import { handleApi } from "./api";
import { createTestDb } from "./test/d1";
import { HORSES_FOR_SALE, listed, VEHICLES } from "./test/fixtures";

// The demo data (scripts/demo, migrations/0007) doubles as the fixtures.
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
  const forSale = listed(HORSES_FOR_SALE.map((h) => ({ ...h, saleStatus: h.sale.saleStatus })));

  it("lists a category, hiding sold listings unless asked", async () => {
    const horses = await search("category=horses&perPage=96");
    expect(horses.items.every((l) => l.category === "horses")).toBe(true);
    expect(horses.total).toBe(forSale.length);
    const sold = HORSES_FOR_SALE.filter((h) => h.sale.saleStatus === "sold");
    expect(sold.length).toBeGreaterThan(0);
    expect(slugs(horses)).not.toContain(sold[0]!.sale.slug);
    const withSold = await search("category=horses&sold=true");
    expect(withSold.total).toBe(HORSES_FOR_SALE.length);
  });

  it("puts available listings first, featured ones before the rest", async () => {
    const { items } = await search("category=horses&perPage=96");
    const firstReserved = items.findIndex((l) => l.saleStatus === "reserved");
    expect(firstReserved).toBeGreaterThan(0);
    expect(items.slice(firstReserved).every((l) => l.saleStatus === "reserved")).toBe(true);
    expect(items[0]?.featured).toBe(true);
  });

  it("filters by studbook, sire, level, character and rider", async () => {
    const holsteiners = await search("breed=holsteiner&perPage=96");
    expect(holsteiners.total).toBe(forSale.filter((h) => h.horse.breed === "holsteiner").length);

    const sire = forSale.find((h) => h.horse.sire)!.horse.sire!;
    const bySire = await search(`sire=${encodeURIComponent(sire)}&perPage=96`);
    expect(bySire.total).toBeGreaterThan(0);
    expect(bySire.items.every((l) => l.sire?.toLowerCase().includes(sire.toLowerCase()))).toBe(
      true,
    );

    const level = (h: (typeof forSale)[number]) => h.sale.levelCompetedCm ?? h.horse.levelCm;
    const high = await search("levelMin=135&levelMax=145&perPage=96");
    expect(high.total).toBe(
      forSale.filter((h) => (level(h) ?? 0) >= 135 && (level(h) ?? 999) <= 145).length,
    );
    expect(
      high.items.every((l) => (l.levelCompetedCm ?? 0) >= 135 && (l.levelCompetedCm ?? 0) <= 145),
    ).toBe(true);

    const careful = await search("trait=careful&perPage=96");
    expect(careful.total).toBe(forSale.filter((h) => h.sale.traits.includes("careful")).length);

    const children = await search("suitability=children&perPage=96");
    const childrens = forSale.filter((h) => h.sale.suitability.includes("children"));
    expect(slugs(children).sort()).toEqual(childrens.map((h) => h.sale.slug).sort());

    const trial = await search("trial=true&perPage=96");
    expect(trial.total).toBe(forSale.filter((h) => h.sale.trial === true).length);
  });

  it("filters transport by type, capacity, living, year and mileage", async () => {
    const vehicles = listed(VEHICLES.map((v) => ({ ...v, saleStatus: v.vehicle.saleStatus })));
    const all = await search("category=transport&perPage=96");
    expect(all.total).toBe(vehicles.length);
    expect(all.items.every((l) => l.category === "transport" && l.vehicleType !== null)).toBe(true);
    for (const type of ["trailer", "truck"] as const) {
      const page = await search(`vehicleType=${type}&perPage=96`);
      expect(page.total).toBe(vehicles.filter((v) => v.vehicle.vehicleType === type).length);
    }
    const big = await search("category=transport&capacityMin=4&living=full&perPage=96");
    expect(big.total).toBe(
      vehicles.filter((v) => v.vehicle.horseCapacity >= 4 && v.vehicle.living === "full").length,
    );
    const recent = await search("category=transport&yearMin=2020&mileageMax=100000&perPage=96");
    expect(
      recent.items.every((l) => (l.vehicleYear ?? 0) >= 2020 && (l.mileageKm ?? 0) <= 100_000),
    ).toBe(true);
  });

  it("filters by age and height", async () => {
    const year = new Date().getUTCFullYear();
    const young = await search("category=horses&ageMax=5");
    expect(young.total).toBeGreaterThan(0);
    expect(young.items.every((l) => (l.birthYear ?? 0) >= year - 5)).toBe(true);
    const tall = await search("heightMin=170");
    expect(tall.items.every((l) => (l.heightCm ?? 0) >= 170)).toBe(true);
  });

  it("compares prices across currencies, and leaves out prices on request", async () => {
    // A horse priced in another currency is found by a range in pounds around its price.
    const foreign = forSale.find((h) => h.sale.price !== null && h.sale.currency !== "GBP")!;
    const gbp = convert(foreign.sale.price!, foreign.sale.currency, "GBP");
    const page = await search(
      `priceMin=${Math.floor(gbp - 50)}&priceMax=${Math.ceil(gbp + 50)}&currency=GBP&perPage=96`,
    );
    expect(slugs(page)).toContain(foreign.sale.slug);
    const all = await search("priceMin=0&category=horses&perPage=96");
    expect(all.items.every((l) => l.price !== null)).toBe(true);
    expect(all.total).toBe(forSale.filter((h) => h.sale.price !== null).length);
  });

  it("sorts by price and by level", async () => {
    const { items } = await search("category=horses&sort=price-asc&perPage=96");
    const cheapest = [...forSale]
      .filter((h) => h.sale.price !== null)
      .sort(
        (a, b) => toEur(a.sale.price!, a.sale.currency) - toEur(b.sale.price!, b.sale.currency),
      );
    expect(items[0]?.slug).toBe(cheapest[0]!.sale.slug);
    const byLevel = await search("category=horses&sort=level-desc&perPage=96");
    const levels = byLevel.items.map((l) => l.levelCompetedCm ?? 0);
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
  });

  it("searches text in titles, names and pedigrees", async () => {
    const { horse, sale } = forSale[0]!;
    expect(slugs(await search(`q=${encodeURIComponent(horse.name)}`))).toContain(sale.slug);
  });

  it("pages results", async () => {
    const first = await search("perPage=5");
    const second = await search("perPage=5&page=2");
    expect(first.pages).toBe(Math.ceil(first.total / 5));
    expect(slugs(first)).not.toContain(slugs(second)[0]);
  });

  it("rejects invalid filters", async () => {
    expect((await get("/listings?sex=unicorn")).status).toBe(400);
    expect((await get("/listings?vehicleType=boat")).status).toBe(400);
  });
});

describe("a listing", () => {
  it("has its jumping details, pedigree, seller and photo credits", async () => {
    const { stable, horse, sale } = HORSES_FOR_SALE.find((h) => h.horse.sireSire)!;
    const listing = await json<Listing>(`/listings/${sale.slug}`);
    expect(listing).toMatchObject({
      language: stable.language,
      breed: horse.breed,
      sire: horse.sire,
      sireSire: horse.sireSire,
      traits: [...sale.traits],
      demo: true,
      horseSlug: horse.slug,
      seller: { slug: stable.slug, verified: stable.verified },
    });
    expect(listing.levelCompetedCm).toBe(sale.levelCompetedCm ?? horse.levelCm ?? null);
    for (const image of listing.images) {
      expect(image).toMatch(/^https:\/\/[a-z]+\.wikimedia\.org\/[^?]+$/);
    }
    expect(listing.photoCredits).toHaveLength(listing.images.length);
  });

  it("has a vehicle's specs", async () => {
    const { seller, vehicle } = VEHICLES.find((v) => v.vehicle.vehicleType === "truck")!;
    const listing = await json<Listing>(`/listings/${vehicle.slug}`);
    expect(listing).toMatchObject({
      category: "transport",
      vehicleType: "truck",
      horseCapacity: vehicle.horseCapacity,
      vehicleYear: vehicle.year,
      make: vehicle.make,
      living: vehicle.living,
      features: [...vehicle.features],
      seller: { slug: seller.slug },
    });
  });

  it("is a 404 when it doesn't exist", async () => {
    expect((await get("/listings/nope")).status).toBe(404);
    expect((await get("/listings/nope/related")).status).toBe(404);
  });

  it("has related listings of the same kind", async () => {
    const { sale } = HORSES_FOR_SALE.find((h) => h.sale.saleStatus !== "sold")!;
    const related = await json<ListingSummary[]>(`/listings/${sale.slug}/related`);
    expect(related.length).toBeGreaterThan(0);
    expect(related.map((l) => l.slug)).not.toContain(sale.slug);
    expect(related.every((l) => l.category === "horses")).toBe(true);
    const truck = VEHICLES.find((v) => v.vehicle.vehicleType === "truck")!.vehicle;
    const near = await json<ListingSummary[]>(`/listings/${truck.slug}/related`);
    expect(near[0]?.category).toBe("transport");
  });
});

describe("facets", () => {
  it("counts listings per category, studbook, level, sire and vehicle type", async () => {
    const facets = await json<Facets>("/listings/facets");
    const forSale = listed(HORSES_FOR_SALE.map((h) => ({ ...h, saleStatus: h.sale.saleStatus })));
    expect(facets.categories.find((c) => c.value === "horses")?.count).toBe(forSale.length);
    expect(facets.categories.map((c) => c.value).sort()).toEqual(["horses", "transport"]);
    const levelled = forSale.filter((h) => h.sale.levelCompetedCm ?? h.horse.levelCm);
    expect(facets.levels.reduce((n, l) => n + l.count, 0)).toBe(levelled.length);
    expect(facets.sires.length).toBeGreaterThan(0);
    expect(facets.vehicleTypes.map((v) => v.value)).toContain("truck");
    const year = new Date().getUTCFullYear();
    expect(facets.young).toBe(forSale.filter((h) => h.horse.birthYear >= year - 6).length);
  });
});
