import { readFileSync } from "node:fs";
import { join } from "node:path";
import { statements } from "@markets/platform/testing";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import type {
  Account,
  Dashboard,
  EditableListing,
  HorseInput,
  ListingInput,
  ProductInput,
  Saved,
  ShopInput,
  StoreInput,
} from "../shared/account";
import type {
  Horse,
  Listing,
  ListingPage,
  Post,
  Product,
  ProductPage,
  Shop,
  Store,
  VillageOverview,
} from "../shared/domain";
import { handleApi } from "./api";
import { createTestDb } from "./test/d1";

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createTestDb();
  env = { DB: db.db } as unknown as Env;
  dispose = db.dispose;
});
afterAll(() => dispose());

const ORIGIN = "https://example.com";

/** A request to the API, as a page of the site makes it, optionally signed in. */
const call = (
  method: string,
  path: string,
  options: { body?: unknown; cookie?: string; origin?: string | null; raw?: Uint8Array } = {},
) => {
  const headers = new Headers();
  if (options.cookie) headers.set("cookie", options.cookie);
  if (options.origin !== null) headers.set("origin", options.origin ?? ORIGIN);
  let body: BodyInit | undefined;
  if (options.raw) {
    headers.set("content-type", "image/jpeg");
    body = options.raw as Uint8Array<ArrayBuffer>;
  } else if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(options.body);
  }
  return handleApi(new Request(`${ORIGIN}/api${path}`, { method, headers, body }), env);
};

const ok = async <T>(res: Response | Promise<Response>): Promise<T> => {
  const r = await res;
  if (r.status !== 200) throw new Error(`${r.status}: ${await r.text()}`);
  return (await r.json()) as T;
};

/** The session cookie from a sign-up or sign-in response, ready for a Cookie header. */
const sessionOf = (res: Response): string => {
  const set = res.headers.get("set-cookie") ?? "";
  const match = /eq_session=([^;]+)/.exec(set);
  if (!match) throw new Error(`No session cookie in "${set}"`);
  return `eq_session=${match[1]}`;
};

let n = 0;
/** A new seller, signed in. */
const signUp = async (name = "Test Stable") => {
  n += 1;
  const email = `seller${n}@example.com`;
  const res = await call("POST", "/auth/sign-up", {
    body: { name, email, password: "correct horse battery" },
  });
  expect(res.status).toBe(200);
  return { cookie: sessionOf(res), email, account: (await res.json()) as Account };
};

const jumper = (overrides: Partial<ListingInput> = {}): ListingInput => ({
  category: "horses",
  title: "Testfeld Larissa, 8yo KWPN mare by Cornet Obolensky",
  description: "A careful, brave mare jumping 1.35 m with an amateur.",
  language: "en",
  price: 45_000,
  currency: "EUR",
  plusVat: true,
  country: "NL",
  region: "Gelderland",
  city: null,
  horseName: "Testfeld Larissa",
  breed: "kwpn",
  studbook: "KWPN",
  sex: "mare",
  birthYear: 2018,
  heightCm: 168,
  color: "bay",
  levelCompetedCm: 135,
  levelSchooledCm: 145,
  sire: "Cornet Obolensky",
  dam: "Testfeld Ilse",
  damSire: "Casall",
  sireSire: "Clinton",
  sireDam: "Rabanna van Costa",
  damDam: "Testfeld Gina",
  damLine: "Stam 776",
  breeder: "Testfeld Stud",
  traits: ["careful", "brave", "loads"],
  suitability: ["amateur"],
  trial: true,
  xrays: true,
  vetCheck: null,
  vehicleType: "truck",
  make: "Should be dropped",
  builder: null,
  vehicleYear: null,
  mileageKm: null,
  horseCapacity: null,
  gvwKg: null,
  payloadKg: null,
  living: null,
  berths: null,
  features: [],
  condition: null,
  images: [],
  status: "draft",
  ...overrides,
});

const vehicle = (overrides: Partial<ListingInput> = {}): ListingInput => ({
  ...jumper(),
  category: "transport",
  title: "Testmobil 7.5 t horsebox, 3 horses, day living",
  horseName: null,
  vehicleType: "box-75",
  make: "Testmobil 7500",
  builder: "Testbau",
  vehicleYear: 2019,
  mileageKm: 84_000,
  horseCapacity: 3,
  gvwKg: 7490,
  payloadKg: 1900,
  living: "day",
  berths: 2,
  features: ["camera", "tack-room"],
  condition: "used",
  plusVat: false,
  status: "published",
  ...overrides,
});

describe("signing up, in and out", () => {
  it("signs up with a session cookie and never returns the password hash", async () => {
    const res = await call("POST", "/auth/sign-up", {
      body: {
        name: "Testhof Example",
        email: "new@example.com",
        password: "correct horse battery",
      },
    });
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/eq_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    const body = await res.text();
    expect(body).not.toMatch(/password|pbkdf2/i);
    const account = JSON.parse(body) as Account;
    expect(account).toMatchObject({
      name: "Testhof Example",
      slug: "testhof-example",
      email: "new@example.com",
      sellerType: "private",
    });
    // The new seller's store exists, and isn't a sample.
    const store = await ok<Store>(call("GET", "/sellers/testhof-example"));
    expect(store.demo).toBe(false);
  });

  it("refuses an email that already has an account", async () => {
    const res = await call("POST", "/auth/sign-up", {
      body: { name: "Someone", email: "NEW@example.com", password: "another password" },
    });
    expect(res.status).toBe(409);
  });

  it("refuses short passwords and bad emails", async () => {
    expect(
      (
        await call("POST", "/auth/sign-up", {
          body: { name: "Short", email: "short@example.com", password: "short" },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/auth/sign-up", {
          body: { name: "Bad", email: "not-an-email", password: "long enough password" },
        })
      ).status,
    ).toBe(400);
  });

  it("knows who is signed in, and forgets them on sign-out", async () => {
    const { cookie, account } = await signUp();
    expect(await ok<Account | null>(call("GET", "/auth/me", { cookie }))).toEqual(account);
    expect(await ok<Account | null>(call("GET", "/auth/me"))).toBeNull();
    const out = await call("POST", "/auth/sign-out", { cookie });
    expect(out.status).toBe(204);
    expect(out.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
    expect(await ok<Account | null>(call("GET", "/auth/me", { cookie }))).toBeNull();
    expect((await call("GET", "/account", { cookie })).status).toBe(401);
  });

  it("signs in with the right password only", async () => {
    const { email } = await signUp();
    const wrong = await call("POST", "/auth/sign-in", {
      body: { email, password: "wrong password" },
    });
    expect(wrong.status).toBe(401);
    expect(wrong.headers.get("set-cookie")).toBeNull();
    const right = await call("POST", "/auth/sign-in", {
      body: { email: email.toUpperCase(), password: "correct horse battery" },
    });
    expect(right.status).toBe(200);
    const cookie = sessionOf(right);
    expect((await ok<Account>(call("GET", "/auth/me", { cookie }))).email).toBe(email);
  });

  it("locks an email after five failed sign-ins", async () => {
    const { email } = await signUp();
    for (let i = 0; i < 5; i++) {
      const res = await call("POST", "/auth/sign-in", { body: { email, password: "nope nope" } });
      expect(res.status).toBe(401);
    }
    const locked = await call("POST", "/auth/sign-in", {
      body: { email, password: "correct horse battery" },
    });
    expect(locked.status).toBe(429);
  });

  it("can't sign in as a demo seller", async () => {
    const res = await call("POST", "/auth/sign-in", {
      body: { email: "anything@example.com", password: "whatever password" },
    });
    expect(res.status).toBe(401);
  });

  it("refuses changes from other sites", async () => {
    const { cookie } = await signUp();
    const crossSite = await call("POST", "/account/listings", {
      cookie,
      body: jumper(),
      origin: "https://evil.example",
    });
    expect(crossSite.status).toBe(403);
    const noOrigin = await call("POST", "/auth/sign-out", { cookie, origin: null });
    expect(noOrigin.status).toBe(403);
  });

  it("needs a session for every account endpoint", async () => {
    expect((await call("GET", "/account")).status).toBe(401);
    expect((await call("POST", "/account/listings", { body: jumper() })).status).toBe(401);
    expect((await call("GET", "/account/listings/1", { cookie: "eq_session=forged" })).status).toBe(
      401,
    );
  });
});

describe("selling a jumper", () => {
  it("saves a draft that search doesn't show, then publishes it", async () => {
    const { cookie, account } = await signUp("Testfeld Sales");
    const saved = await ok<Saved>(call("POST", "/account/listings", { cookie, body: jumper() }));
    expect(saved.status).toBe("draft");

    // A draft is the seller's alone.
    expect((await call("GET", `/listings/${saved.slug}`)).status).toBe(404);
    const drafts = await ok<ListingPage>(call("GET", "/listings?q=Testfeld%20Larissa"));
    expect(drafts.total).toBe(0);

    const editable = await ok<EditableListing>(
      call("GET", `/account/listings/${saved.id}`, { cookie }),
    );
    expect(editable).toMatchObject({ horseName: "Testfeld Larissa", levelCompetedCm: 135 });
    // Vehicle fields don't stick to a horse.
    expect(editable.make).toBeNull();
    expect(editable.vehicleType).toBeNull();

    const publish = await call("PUT", `/account/listings/${saved.id}/state`, {
      cookie,
      body: { status: "published" },
    });
    expect(publish.status).toBe(204);

    const listing = await ok<Listing>(call("GET", `/listings/${saved.slug}`));
    expect(listing).toMatchObject({
      title: jumper().title,
      category: "horses",
      demo: false,
      plusVat: true,
      sire: "Cornet Obolensky",
      damLine: "Stam 776",
      traits: ["careful", "brave", "loads"],
      trial: true,
      disciplines: ["show-jumping"],
      seller: { slug: account.slug, name: "Testfeld Sales" },
    });

    // Search shows it alongside the demo horses, and its filters find it.
    const page = await ok<ListingPage>(
      call("GET", "/listings?category=horses&levelMin=130&levelMax=135&sire=Cornet&perPage=48"),
    );
    expect(page.items.map((l) => l.slug)).toContain(saved.slug);
    const all = await ok<ListingPage>(call("GET", "/listings?category=horses&perPage=48"));
    expect(all.items.some((l) => l.demo)).toBe(true);
    expect(all.items.some((l) => l.slug === saved.slug)).toBe(true);

    // Marked sold, it leaves the default search but stays the seller's.
    await call("PUT", `/account/listings/${saved.id}/state`, {
      cookie,
      body: { saleStatus: "sold" },
    });
    const after = await ok<ListingPage>(call("GET", "/listings?q=Testfeld%20Larissa"));
    expect(after.total).toBe(0);
    const dashboard = await ok<Dashboard>(call("GET", "/account", { cookie }));
    expect(dashboard.listings).toEqual([
      expect.objectContaining({ id: saved.id, status: "published", saleStatus: "sold" }),
    ]);
  });

  it("edits and deletes a listing", async () => {
    const { cookie } = await signUp();
    const saved = await ok<Saved>(
      call("POST", "/account/listings", { cookie, body: jumper({ status: "published" }) }),
    );
    const updated = await ok<Saved>(
      call("PUT", `/account/listings/${saved.id}`, {
        cookie,
        body: jumper({ status: "published", price: null, title: "Renamed jumper" }),
      }),
    );
    expect(updated.slug).toBe(saved.slug);
    const listing = await ok<Listing>(call("GET", `/listings/${saved.slug}`));
    expect(listing).toMatchObject({ title: "Renamed jumper", price: null });
    expect((await call("DELETE", `/account/listings/${saved.id}`, { cookie })).status).toBe(204);
    expect((await call("GET", `/listings/${saved.slug}`)).status).toBe(404);
  });

  it("refuses bad input", async () => {
    const { cookie } = await signUp();
    const res = await call("POST", "/account/listings", {
      cookie,
      body: jumper({ images: ["javascript:alert(1)"] }),
    });
    expect(res.status).toBe(400);
    const many = await call("POST", "/account/listings", {
      cookie,
      body: jumper({ images: Array.from({ length: 13 }, (_, i) => `/api/uploads/x${i}`) }),
    });
    expect(many.status).toBe(400);
  });
});

describe("selling a vehicle", () => {
  it("publishes a horsebox that transport search finds", async () => {
    const { cookie } = await signUp();
    const saved = await ok<Saved>(call("POST", "/account/listings", { cookie, body: vehicle() }));
    const listing = await ok<Listing>(call("GET", `/listings/${saved.slug}`));
    expect(listing).toMatchObject({
      category: "transport",
      vehicleType: "box-75",
      horseCapacity: 3,
      living: "day",
      features: ["camera", "tack-room"],
      // Horse fields don't stick to a vehicle.
      horseName: null,
      sire: null,
      traits: [],
    });
    const page = await ok<ListingPage>(
      call("GET", "/listings?category=transport&vehicleType=box-75&perPage=48"),
    );
    expect(page.items.map((l) => l.slug)).toContain(saved.slug);
  });
});

describe("only the owner", () => {
  it("can see, change or delete what they made", async () => {
    const owner = await signUp();
    const other = await signUp();
    const saved = await ok<Saved>(
      call("POST", "/account/listings", { cookie: owner.cookie, body: jumper() }),
    );
    const as = { cookie: other.cookie };
    expect((await call("GET", `/account/listings/${saved.id}`, as)).status).toBe(404);
    expect(
      (await call("PUT", `/account/listings/${saved.id}`, { ...as, body: jumper() })).status,
    ).toBe(404);
    expect(
      (
        await call("PUT", `/account/listings/${saved.id}/state`, {
          ...as,
          body: { status: "published" },
        })
      ).status,
    ).toBe(404);
    expect((await call("DELETE", `/account/listings/${saved.id}`, as)).status).toBe(404);
    expect((await ok<Dashboard>(call("GET", "/account", as))).listings).toEqual([]);

    const horse = await ok<Saved>(
      call("POST", "/account/horses", { cookie: owner.cookie, body: horseInput() }),
    );
    expect((await call("GET", `/account/horses/${horse.id}`, as)).status).toBe(404);
    expect((await call("DELETE", `/account/horses/${horse.id}`, as)).status).toBe(404);
    // A post can't be about someone else's horse.
    const post = await call("POST", "/account/posts", {
      ...as,
      body: {
        title: "Not mine",
        body: "Text",
        language: "en",
        image: null,
        horseId: horse.id,
        status: "published",
      },
    });
    expect(post.status).toBe(400);

    // Still there for its owner.
    expect((await call("GET", `/account/listings/${saved.id}`, owner)).status).toBe(200);
    expect((await call("GET", `/account/horses/${horse.id}`, owner)).status).toBe(200);
  });
});

const horseInput = (overrides: Partial<HorseInput> = {}): HorseInput => ({
  name: "Testfeld Comet",
  role: "stallion",
  breed: "holsteiner",
  studbook: "Holsteiner Verband",
  sex: "stallion",
  birthYear: 2012,
  heightCm: 170,
  color: "grey",
  levelCm: 150,
  sire: "Cornet Obolensky",
  dam: "Testfeld Una",
  damSire: "Casall",
  sireSire: "Clinton",
  sireDam: "Rabanna van Costa",
  damDam: "Testfeld Ora",
  damLine: "Stam 776",
  studFee: 900,
  studCurrency: "EUR",
  semen: ["frozen"],
  description: "Our own stallion.",
  language: "en",
  images: [],
  results: [
    {
      date: "2026-06-14",
      event: "Test Spring Show",
      country: "DE",
      className: "1.50 m",
      placing: 1,
      score: "0 / 41.20 s",
    },
  ],
  status: "published",
  ...overrides,
});

describe("my stable", () => {
  it("edits the store, adds horses with results and news", async () => {
    const { cookie, account } = await signUp("Testfeld Stud");
    const store: StoreInput = {
      name: "Testfeld Stud & Sales",
      tagline: "Jumpers bred on the marsh",
      bio: "We breed Holsteiners.",
      bioLanguage: "en",
      cover: "/api/uploads/abc-123",
      avatar: null,
      sellerType: "breeder",
      country: "DE",
      region: "Schleswig-Holstein",
      city: "Testdorf",
      languages: ["de", "en"],
      founded: 1990,
      website: "https://example.com",
    };
    expect(await ok<StoreInput>(call("PUT", "/account/store", { cookie, body: store }))).toEqual(
      store,
    );
    const page = await ok<Store>(call("GET", `/sellers/${account.slug}`));
    expect(page).toMatchObject({
      name: "Testfeld Stud & Sales",
      type: "breeder",
      cover: "/api/uploads/abc-123",
      languages: ["de", "en"],
      horseCount: 0,
    });

    const stallion = await ok<Saved>(
      call("POST", "/account/horses", { cookie, body: horseInput() }),
    );
    await ok<Saved>(
      call("POST", "/account/horses", {
        cookie,
        body: horseInput({ name: "Hidden Filly", role: "youngster", status: "draft", results: [] }),
      }),
    );
    const horse = await ok<Horse>(call("GET", `/sellers/${account.slug}/horses/${stallion.slug}`));
    expect(horse).toMatchObject({
      name: "Testfeld Comet",
      studFee: 900,
      semen: ["frozen"],
      resultCount: 1,
      wins: 1,
      results: [expect.objectContaining({ event: "Test Spring Show", className: "1.50 m" })],
    });
    // Drafts stay off the store.
    const horses = await ok<Horse[]>(call("GET", `/sellers/${account.slug}/horses`));
    expect(horses.map((h) => h.name)).toEqual(["Testfeld Comet"]);

    const stallions = await ok<Array<{ slug: string }>>(call("GET", "/stallions"));
    expect(stallions.map((s) => s.slug)).toContain(stallion.slug);

    // Results are replaced as a whole on save.
    await ok<Saved>(
      call("PUT", `/account/horses/${stallion.id}`, {
        cookie,
        body: horseInput({ results: [] }),
      }),
    );
    expect(
      (await ok<Horse>(call("GET", `/sellers/${account.slug}/horses/${stallion.slug}`))).results,
    ).toEqual([]);

    const post = await ok<Saved>(
      call("POST", "/account/posts", {
        cookie,
        body: {
          title: "Comet wins the Grand Prix",
          body: "A clear round and the fastest jump-off.",
          language: "en",
          image: null,
          horseId: stallion.id,
          status: "published",
        },
      }),
    );
    const read = await ok<Post>(call("GET", `/sellers/${account.slug}/posts/${post.slug}`));
    expect(read).toMatchObject({
      title: "Comet wins the Grand Prix",
      horse: { slug: stallion.slug, name: "Testfeld Comet" },
    });
    await call("PUT", `/account/posts/${post.id}/state`, { cookie, body: { status: "draft" } });
    expect((await call("GET", `/sellers/${account.slug}/posts/${post.slug}`)).status).toBe(404);

    const dashboard = await ok<Dashboard>(call("GET", "/account", { cookie }));
    expect(dashboard.horses.map((h) => [h.name, h.status])).toEqual(
      expect.arrayContaining([
        ["Testfeld Comet", "published"],
        ["Hidden Filly", "draft"],
      ]),
    );
    expect(dashboard.posts).toEqual([expect.objectContaining({ id: post.id, status: "draft" })]);
  });
});

const shopInput = (overrides: Partial<ShopInput> = {}): ShopInput => ({
  name: "Testfeld Saddlery",
  kind: "saddlery",
  tagline: "Saddles fitted at the show",
  about: "Hand-made in our workshop.",
  language: "en",
  cover: null,
  logo: null,
  country: "DE",
  city: "Testdorf",
  languages: ["de", "en"],
  shippingFee: 9.5,
  freeShippingOver: 150,
  shipDaysMin: 2,
  shipDaysMax: 4,
  shipsTo: ["DE", "NL"],
  returnDays: 30,
  status: "draft",
  ...overrides,
});

const productInput = (overrides: Partial<ProductInput> = {}): ProductInput => ({
  name: "Test close-contact saddle",
  description: "Calfskin, made to measure.",
  language: "en",
  department: "saddles",
  price: 2400,
  wasPrice: 2650,
  images: [],
  options: [{ name: "seat-size", values: ['17"', '17.5"', ""] }],
  monogramFee: 25,
  stock: null,
  makeDays: 20,
  status: "published",
  ...overrides,
});

describe("a stand in the village", () => {
  it("needs a stand before it takes products", async () => {
    const { cookie } = await signUp();
    expect(await ok<unknown>(call("GET", "/account/shop", { cookie }))).toBeNull();
    const res = await call("POST", "/account/products", { cookie, body: productInput() });
    expect(res.status).toBe(404);
  });

  it("opens a stand with a product, and the village shows it once published", async () => {
    const { cookie } = await signUp();
    const shop = await ok<{ slug: string; stand: string }>(
      call("PUT", "/account/shop", { cookie, body: shopInput() }),
    );
    expect(shop.stand).toMatch(/^N \d+$/);
    const product = await ok<Saved>(
      call("POST", "/account/products", { cookie, body: productInput() }),
    );

    // The stand is still a draft: nothing shows.
    expect((await call("GET", `/village/shops/${shop.slug}`)).status).toBe(404);
    const hidden = await ok<ProductPage>(call("GET", `/village/products?shop=${shop.slug}`));
    expect(hidden.total).toBe(0);

    await ok(call("PUT", "/account/shop", { cookie, body: shopInput({ status: "published" }) }));
    const overview = await ok<VillageOverview>(call("GET", "/village"));
    expect(overview.shops.map((s) => s.slug)).toContain(shop.slug);
    expect(overview.shops.some((s) => s.demo)).toBe(true);
    const page = await ok<Shop>(call("GET", `/village/shops/${shop.slug}`));
    expect(page).toMatchObject({
      name: "Testfeld Saddlery",
      demo: false,
      productCount: 1,
      delivery: { shippingFee: 9.5, freeShippingOver: 150, shipsTo: ["DE", "NL"], returnDays: 30 },
    });
    const item = await ok<Product>(
      call("GET", `/village/shops/${shop.slug}/products/${product.slug}`),
    );
    expect(item).toMatchObject({
      price: 2400,
      wasPrice: 2650,
      stock: null,
      makeDays: 20,
      monogramFee: 25,
      // Empty option values are dropped.
      options: [{ name: "seat-size", values: ['17"', '17.5"'] }],
    });

    // The bag can price it like any other product.
    const quote = await ok<{ ok: boolean; total: number }>(
      call("POST", "/village/quote", {
        body: {
          lines: [
            {
              shop: shop.slug,
              product: product.slug,
              options: { "seat-size": '17"' },
              quantity: 1,
            },
          ],
          delivery: "collect",
        },
      }),
    );
    expect(quote).toMatchObject({ ok: true, total: 2400 });

    // Unpublishing a product takes it off the village.
    await call("PUT", `/account/products/${product.id}/state`, {
      cookie,
      body: { status: "draft" },
    });
    expect((await call("GET", `/village/shops/${shop.slug}/products/${product.slug}`)).status).toBe(
      404,
    );

    // Someone else can't touch it.
    const other = await signUp();
    expect(
      (await call("GET", `/account/products/${product.id}`, { cookie: other.cookie })).status,
    ).toBe(404);
    expect(
      (await call("DELETE", `/account/products/${product.id}`, { cookie: other.cookie })).status,
    ).toBe(404);

    const dashboard = await ok<Dashboard>(call("GET", "/account", { cookie }));
    expect(dashboard.shop).toMatchObject({ slug: shop.slug, status: "published" });
    expect(dashboard.products).toEqual([
      expect.objectContaining({ id: product.id, status: "draft" }),
    ]);
  });
});

/** A tiny valid JPEG header and some bytes: enough for the type check. */
const jpeg = () => {
  const bytes = new Uint8Array(2048);
  bytes.set([0xff, 0xd8, 0xff, 0xe0]);
  for (let i = 4; i < bytes.length; i++) bytes[i] = i % 251;
  return bytes;
};

describe("photos", () => {
  it("uploads a photo and serves it back with a long cache", async () => {
    const { cookie } = await signUp();
    const bytes = jpeg();
    const { url } = await ok<{ url: string }>(
      call("POST", "/account/uploads", { cookie, raw: bytes }),
    );
    expect(url).toMatch(/^\/api\/uploads\/[a-z0-9-]+$/);
    const res = await handleApi(new Request(`${ORIGIN}${url}`), env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toMatch(/immutable/);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);

    // The URL goes on a listing like any other photo.
    const saved = await ok<Saved>(
      call("POST", "/account/listings", {
        cookie,
        body: jumper({ status: "published", images: [url] }),
      }),
    );
    const listing = await ok<Listing>(call("GET", `/listings/${saved.slug}`));
    expect(listing.images).toEqual([url]);
  });

  it("refuses anything that isn't a photo, and strangers", async () => {
    const { cookie } = await signUp();
    const text = new TextEncoder().encode("<script>alert(1)</script>");
    expect((await call("POST", "/account/uploads", { cookie, raw: text })).status).toBe(400);
    expect((await call("POST", "/account/uploads", { raw: jpeg() })).status).toBe(401);
    const huge = new Uint8Array(700 * 1024);
    huge.set([0xff, 0xd8, 0xff]);
    expect((await call("POST", "/account/uploads", { cookie, raw: huge })).status).toBe(400);
    expect((await handleApi(new Request(`${ORIGIN}/api/uploads/missing`), env)).status).toBe(404);
  });
});

describe("the demo data", () => {
  it("is cleared without touching what sellers made", async () => {
    const { cookie, account } = await signUp();
    const saved = await ok<Saved>(
      call("POST", "/account/listings", { cookie, body: jumper({ status: "published" }) }),
    );
    await ok(call("PUT", "/account/shop", { cookie, body: shopInput({ status: "published" }) }));
    // Run the demo migration's clean-up, as the next demo migration will.
    const demo = readFileSync(join(import.meta.dirname, "../migrations/0008_demo.sql"), "utf8");
    const cleanUp = statements(demo).filter((s) => s.startsWith("DELETE"));
    expect(cleanUp.length).toBeGreaterThan(0);
    await env.DB.batch(cleanUp.map((s) => env.DB.prepare(s)));

    expect((await call("GET", `/listings/${saved.slug}`)).status).toBe(200);
    expect((await call("GET", `/sellers/${account.slug}`)).status).toBe(200);
    const overview = await ok<VillageOverview>(call("GET", "/village"));
    expect(overview.shops.every((s) => !s.demo)).toBe(true);
    expect(overview.shops.length).toBeGreaterThan(0);
  });
});
