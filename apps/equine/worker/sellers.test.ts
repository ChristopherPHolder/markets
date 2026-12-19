import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import type {
  Horse,
  HorseSummary,
  Listing,
  Post,
  PostSummary,
  Store,
  StorePage,
  Stallion,
  StoreResult,
} from "../shared/domain";
import { handleApi } from "./api";
import { excerpt } from "./repos/sellers";
import { createTestDb } from "./test/d1";
import { HORSES_FOR_SALE, SELLERS, STABLES, VEHICLES } from "./test/fixtures";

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

describe("the directory", () => {
  it("lists businesses, verified first, without private sellers", async () => {
    const page = await json<StorePage>("/sellers");
    expect(page.items.map((s) => s.type)).not.toContain("private");
    expect(page.total).toBe(SELLERS.filter((s) => s.type !== "private").length);
    const firstUnverified = page.items.findIndex((s) => !s.verified);
    if (firstUnverified >= 0) {
      expect(page.items.slice(firstUnverified).every((s) => !s.verified)).toBe(true);
    }
  });

  it("filters by type, country and name", async () => {
    const breeders = await json<StorePage>("/sellers?type=breeder");
    expect(breeders.items.every((s) => s.type === "breeder")).toBe(true);
    expect(breeders.total).toBe(SELLERS.filter((s) => s.type === "breeder").length);
    const country = STABLES[0]!.country;
    const local = await json<StorePage>(`/sellers?country=${country}`);
    expect(local.items.map((s) => s.slug).sort()).toEqual(
      SELLERS.filter((s) => s.country === country && s.type !== "private")
        .map((s) => s.slug)
        .sort(),
    );
    const stable = STABLES[1]!;
    const named = await json<StorePage>(`/sellers?q=${encodeURIComponent(stable.name)}`);
    expect(named.items.map((s) => s.slug)).toEqual([stable.slug]);
    expect((await json<StorePage>("/sellers?type=private")).total).toBe(
      SELLERS.filter((s) => s.type === "private").length,
    );
  });
});

describe("a store", () => {
  const stable = STABLES.find((s) => s.posts.length > 0 && s.horses.some((h) => h.sale))!;
  const listingCount = stable.horses.filter((h) => h.sale && h.sale.saleStatus !== "sold").length;

  it("has its profile and counts", async () => {
    const store = await json<Store>(`/sellers/${stable.slug}`);
    expect(store).toMatchObject({
      name: stable.name,
      bioLanguage: stable.language,
      horseCount: stable.horses.length,
      postCount: stable.posts.length,
      listingCount,
      demo: true,
    });
    expect(store.resultCount).toBe(stable.horses.reduce((n, h) => n + (h.results?.length ?? 0), 0));
    expect(store).not.toHaveProperty("id");
  });

  it("is a 404 when it doesn't exist, on every tab", async () => {
    for (const path of ["", "/horses", "/horses/x", "/results", "/posts", "/posts/x"]) {
      expect((await get(`/sellers/nope${path}`)).status).toBe(404);
    }
  });

  it("lists its horses, stallions first, with their listings", async () => {
    const horses = await json<HorseSummary[]>(`/sellers/${stable.slug}/horses`);
    const order = ["stallion", "broodmare", "sport", "youngster", "retired"];
    const ranks = horses.map((h) => order.indexOf(h.role));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    const forSale = stable.horses.find((h) => h.sale && h.sale.saleStatus !== "sold")!;
    expect(horses.find((h) => h.slug === forSale.slug)).toMatchObject({
      offer: {
        slug: forSale.sale!.slug,
        price: forSale.sale!.price,
        currency: forSale.sale!.currency,
      },
      resultCount: forSale.results?.length ?? 0,
      sire: forSale.sire ?? null,
      levelCm: forSale.levelCm ?? null,
    });
    const notForSale = stable.horses.find((h) => !h.sale);
    if (notForSale) expect(horses.find((h) => h.slug === notForSale.slug)?.offer).toBeNull();
  });

  it("shows a horse with its pedigree and record, newest first", async () => {
    const h = stable.horses.find((x) => (x.results?.length ?? 0) > 1)!;
    const horse = await json<Horse>(`/sellers/${stable.slug}/horses/${h.slug}`);
    expect(horse).toMatchObject({
      name: h.name,
      role: h.role,
      dam: h.dam ?? null,
      damSire: h.damSire ?? null,
      sireSire: h.sireSire ?? null,
      wins: (h.results ?? []).filter((r) => r.placing === 1).length,
    });
    const dates = horse.results.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(horse.seller.slug).toBe(stable.slug);
    // Horses belong to their store: another store's horse isn't found here.
    const other = STABLES.find(
      (s) => s.slug !== stable.slug && !s.horses.some((x) => x.slug === h.slug),
    )!;
    expect((await get(`/sellers/${other.slug}/horses/${h.slug}`)).status).toBe(404);
  });

  it("lists results across its horses", async () => {
    const results = await json<StoreResult[]>(`/sellers/${stable.slug}/results`);
    expect(new Set(results.map((r) => r.horseSlug))).toEqual(
      new Set(stable.horses.filter((h) => h.results?.length).map((h) => h.slug)),
    );
    const dates = results.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("has news, newest first, with the horse they are about", async () => {
    const posts = await json<PostSummary[]>(`/sellers/${stable.slug}/posts`);
    const newest = [...stable.posts].sort((a, b) => b.date.localeCompare(a.date));
    expect(posts.map((p) => p.slug)).toEqual(newest.map((p) => p.slug));
    const about = stable.posts.find((p) => p.horse);
    if (about) {
      const horse = stable.horses.find((h) => h.slug === about.horse)!;
      expect(posts.find((p) => p.slug === about.slug)?.horse).toEqual({
        slug: horse.slug,
        name: horse.name,
      });
    }
    const post = await json<Post>(`/sellers/${stable.slug}/posts/${newest[0]!.slug}`);
    expect(post.body).toBe(newest[0]!.body);
  });
});

describe("stallions", () => {
  it("lists the stallions at stud across stables, highest level first", async () => {
    const stallions = await json<Stallion[]>("/stallions");
    const expected = STABLES.flatMap((s) => s.horses.filter((h) => h.role === "stallion"));
    expect(stallions).toHaveLength(expected.length);
    expect(stallions.every((s) => s.role === "stallion")).toBe(true);
    const levels = stallions.map((s) => s.levelCm ?? 0);
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
    const fee = STABLES.flatMap((s) =>
      s.horses.filter((h) => h.studFee !== undefined).map((h) => ({ stable: s, horse: h })),
    )[0]!;
    expect(
      stallions.find((s) => s.slug === fee.horse.slug && s.stable.slug === fee.stable.slug),
    ).toMatchObject({
      studFee: fee.horse.studFee,
      semen: [...(fee.horse.semen ?? [])],
      stable: { name: fee.stable.name, country: fee.stable.country },
    });
  });
});

describe("listings and horse profiles", () => {
  it("links a listing to its horse", async () => {
    const { horse, sale } = HORSES_FOR_SALE[0]!;
    const listing = await json<Listing>(`/listings/${sale.slug}`);
    expect(listing.horseSlug).toBe(horse.slug);
    expect(listing.horseName).toBe(horse.name);
    const vehicle = await json<Listing>(`/listings/${VEHICLES[0]!.vehicle.slug}`);
    expect(vehicle.horseSlug).toBeNull();
  });
});

describe("excerpt", () => {
  it("keeps the first paragraph, cut at a word", () => {
    expect(excerpt("Short.\n\nSecond paragraph.")).toBe("Short.");
    const long = "word ".repeat(80);
    const cut = excerpt(long);
    expect(cut.length).toBeLessThanOrEqual(221);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut).not.toMatch(/\s…$/);
  });
});
