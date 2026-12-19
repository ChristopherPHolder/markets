import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import type {
  Horse,
  HorseSummary,
  Listing,
  Post,
  PostSummary,
  Store,
  StorePage,
  StoreResult,
} from "../shared/domain";
import { handleApi } from "./api";
import { excerpt } from "./repos/sellers";
import { createTestDb } from "./test/d1";

// The demo data (migrations/0002 and 0004) doubles as the fixtures.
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
    const firstUnverified = page.items.findIndex((s) => !s.verified);
    expect(page.items.slice(firstUnverified).every((s) => !s.verified)).toBe(true);
  });

  it("filters by type, country and name", async () => {
    const breeders = await json<StorePage>("/sellers?type=breeder");
    expect(breeders.items.every((s) => s.type === "breeder")).toBe(true);
    const french = await json<StorePage>("/sellers?country=FR");
    expect(french.items.map((s) => s.slug).sort()).toEqual([
      "haras-du-bois-joli",
      "manade-des-saintes",
      "sellerie-martin",
    ]);
    const named = await json<StorePage>("/sellers?q=Olivos");
    expect(named.items.map((s) => s.slug)).toEqual(["yeguada-los-olivos"]);
    expect((await json<StorePage>("/sellers?type=private")).total).toBe(2);
  });
});

describe("a store", () => {
  it("has its profile and counts", async () => {
    const store = await json<Store>("/sellers/heidetal-sporthorses");
    expect(store).toMatchObject({
      name: "Heidetal Sporthorses",
      bioLanguage: "de",
      founded: 1987,
      horseCount: 4,
      postCount: 2,
      listingCount: 2,
      demo: true,
    });
    expect(store.resultCount).toBe(11);
    expect(store.coverCredit?.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    expect(store).not.toHaveProperty("id");
  });

  it("is a 404 when it doesn't exist, on every tab", async () => {
    for (const path of ["", "/horses", "/horses/x", "/results", "/posts", "/posts/x"]) {
      expect((await get(`/sellers/nope${path}`)).status).toBe(404);
    }
  });

  it("lists its horses, stallions first, with their listings", async () => {
    const horses = await json<HorseSummary[]>("/sellers/heidetal-sporthorses/horses");
    expect(horses.map((h) => h.role)).toEqual(["stallion", "broodmare", "sport", "sport"]);
    expect(horses.find((h) => h.slug === "ramira")?.offer).toBeNull();
    expect(horses.find((h) => h.slug === "carla-h")).toMatchObject({
      offer: { slug: "holsteiner-stute-springpferd", price: 24_000, currency: "EUR" },
      resultCount: 3,
      wins: 1,
    });
  });

  it("shows a horse with its record, newest first", async () => {
    const horse = await json<Horse>("/sellers/heidetal-sporthorses/horses/corvin-h");
    expect(horse).toMatchObject({ name: "Corvin H", role: "stallion", offer: null, wins: 2 });
    expect(horse.results.map((r) => r.date)).toEqual([
      "2019-08-17",
      "2019-06-02",
      "2018-09-09",
      "2017-05-21",
    ]);
    expect(horse.results[0]).toMatchObject({ className: "1,45 m", placing: 2 });
    expect(horse.seller.slug).toBe("heidetal-sporthorses");
    // Horses belong to their store: another store's horse isn't found here.
    expect((await get("/sellers/yeguada-los-olivos/horses/corvin-h")).status).toBe(404);
  });

  it("lists results across its horses", async () => {
    const results = await json<StoreResult[]>("/sellers/yeguada-los-olivos/results");
    expect(new Set(results.map((r) => r.horseSlug))).toEqual(new Set(["hispano-lo", "olivo-lo"]));
    const dates = results.map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("has news, with excerpts and the horse they are about", async () => {
    const posts = await json<PostSummary[]>("/sellers/heidetal-sporthorses/posts");
    expect(posts.map((p) => p.slug)).toEqual(["carla-h-gewinnt-in-lueneburg", "fohlen-von-ramira"]);
    expect(posts[0]?.horse).toEqual({ slug: "carla-h", name: "Carla H" });
    const post = await json<Post>("/sellers/heidetal-sporthorses/posts/fohlen-von-ramira");
    expect(post.body).toContain("Corvin H");
    expect(post.photoCredits).toHaveLength(1);
  });
});

describe("listings and horse profiles", () => {
  it("links a listing to its horse", async () => {
    const listing = await json<Listing>("/listings/holsteiner-stute-springpferd");
    expect(listing.horseSlug).toBe("carla-h");
    expect(listing.horseName).toBe("Carla H");
    const other = await json<Listing>("/listings/selle-dressage-17-pouces");
    expect(other.horseSlug).toBeNull();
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
