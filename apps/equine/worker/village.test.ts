import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import type {
  BagLine,
  Order,
  Product,
  ProductPage,
  Quote,
  Shop,
  VillageOverview,
} from "../shared/domain";
import { handleApi } from "./api";
import { createTestDb } from "./test/d1";
import { SHOPS } from "./test/fixtures";

// The demo stands (scripts/demo/village.ts, migrations/0007) double as the fixtures.
let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createTestDb();
  env = { DB: db.db } as unknown as Env;
  dispose = db.dispose;
});
afterAll(() => dispose());

const get = (path: string) => handleApi(new Request(`https://example.com/api${path}`), env);
const post = (path: string, body: unknown) =>
  handleApi(
    new Request(`https://example.com/api${path}`, {
      method: "POST",
      // Browsers send the page's origin with every POST; the API refuses one without it.
      headers: { "content-type": "application/json", origin: "https://example.com" },
      body: JSON.stringify(body),
    }),
    env,
  );
const json = async <T>(res: Response | Promise<Response>): Promise<T> => {
  const r = await res;
  expect(r.status).toBe(200);
  return (await r.json()) as T;
};

const PRODUCTS = SHOPS.flatMap((shop) => shop.products.map((product) => ({ shop, product })));
/** A product in stock with options, and the first value of each. */
const inStock = PRODUCTS.find(
  ({ shop, product }) =>
    (product.stock ?? 0) > 2 && product.options.length > 0 && shop.shipsTo.length === 0,
)!;
const firstChoices = Object.fromEntries(
  inStock.product.options.map((o) => [o.name, o.values[0]!]),
) as Record<string, string>;
const line = (overrides: Partial<BagLine> = {}): BagLine => ({
  shop: inStock.shop.slug,
  product: inStock.product.slug,
  options: firstChoices,
  quantity: 1,
  ...overrides,
});

describe("the village", () => {
  it("has its stands, departments and picks", async () => {
    const overview = await json<VillageOverview>(get("/village"));
    expect(overview.shops.map((s) => s.slug).sort()).toEqual(SHOPS.map((s) => s.slug).sort());
    const counts = new Map(overview.departments.map((d) => [d.department, d.count]));
    for (const d of new Set(PRODUCTS.map((p) => p.product.department))) {
      expect(counts.get(d)).toBe(PRODUCTS.filter((p) => p.product.department === d).length);
    }
    expect(overview.picks.length).toBeGreaterThan(0);
  });

  it("has a stand with its delivery terms", async () => {
    const fixture = SHOPS.find((s) => s.shipsTo.length > 0)!;
    const shop = await json<Shop>(get(`/village/shops/${fixture.slug}`));
    expect(shop).toMatchObject({
      name: fixture.name,
      stand: fixture.stand,
      productCount: fixture.products.length,
      delivery: {
        shippingFee: fixture.shippingFee,
        shipsTo: [...fixture.shipsTo],
        returnDays: fixture.returnDays,
      },
    });
    expect((await get("/village/shops/nope")).status).toBe(404);
  });

  it("lists products by department and stand, and sorts them", async () => {
    const department = PRODUCTS[0]!.product.department;
    const page = await json<ProductPage>(get(`/village/products?department=${department}`));
    expect(page.total).toBe(PRODUCTS.filter((p) => p.product.department === department).length);
    expect(page.items.every((p) => p.department === department)).toBe(true);
    const shop = SHOPS[0]!;
    const byShop = await json<ProductPage>(get(`/village/products?shop=${shop.slug}`));
    expect(byShop.total).toBe(shop.products.length);
    const cheap = await json<ProductPage>(get("/village/products?sort=price-asc"));
    const prices = cheap.items.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("has a product with its options", async () => {
    const product = await json<Product>(
      get(`/village/shops/${inStock.shop.slug}/products/${inStock.product.slug}`),
    );
    expect(product).toMatchObject({
      name: inStock.product.name,
      price: inStock.product.price,
      stock: inStock.product.stock,
      options: inStock.product.options.map((o) => ({ name: o.name, values: [...o.values] })),
      shop: { slug: inStock.shop.slug, stand: inStock.shop.stand },
    });
    expect((await get(`/village/shops/${inStock.shop.slug}/products/nope`)).status).toBe(404);
  });
});

describe("the bag", () => {
  it("prices a bag, per stand, and needs a country to ship", async () => {
    const quote = await json<Quote>(post("/village/quote", { lines: [line()], delivery: "ship" }));
    expect(quote.ok).toBe(false);
    expect(quote.groups[0]?.lines[0]).toMatchObject({
      unitPrice: inStock.product.price,
      problem: null,
    });
    const collect = await json<Quote>(
      post("/village/quote", { lines: [line({ quantity: 2 })], delivery: "collect" }),
    );
    expect(collect).toMatchObject({ ok: true, shipping: 0, itemCount: 2 });
    expect(collect.total).toBeCloseTo(inStock.product.price * 2, 2);
  });

  it("flags lines it can't sell", async () => {
    const soldOut = PRODUCTS.find((p) => p.product.stock === 0)!;
    const low = PRODUCTS.find((p) => (p.product.stock ?? 0) > 0 && (p.product.stock ?? 0) <= 3)!;
    const choices = (p: (typeof PRODUCTS)[number]) =>
      Object.fromEntries(p.product.options.map((o) => [o.name, o.values[0]]));
    const quote = await json<Quote>(
      post("/village/quote", {
        lines: [
          line({ options: { ...firstChoices, [inStock.product.options[0]!.name]: "XXXL" } }),
          {
            shop: soldOut.shop.slug,
            product: soldOut.product.slug,
            options: choices(soldOut),
            quantity: 1,
          },
          {
            shop: low.shop.slug,
            product: low.product.slug,
            options: choices(low),
            quantity: low.product.stock! + 1,
          },
          { shop: "nope", product: "nope", options: {}, quantity: 1 },
        ],
        delivery: "collect",
      }),
    );
    expect(quote.ok).toBe(false);
    const problems = quote.groups.flatMap((g) => g.lines.map((l) => l.problem));
    // Sold out and unknown products are unavailable; more than the stand has is a stock problem.
    expect(problems.sort((a, b) => String(a).localeCompare(String(b)))).toEqual([
      "option",
      "stock",
      "unavailable",
      "unavailable",
    ]);
  });

  it("rejects an empty bag", async () => {
    expect((await post("/village/quote", { lines: [], delivery: "collect" })).status).toBe(400);
  });
});

describe("checkout", () => {
  it("places a test order for a bag it can sell", async () => {
    const order = await json<Order>(
      post("/village/orders", {
        lines: [line()],
        delivery: "ship",
        country: "DE",
        payment: "card",
      }),
    );
    expect(order.number).toMatch(/^EQ-[A-Z0-9]{6}$/);
    expect(order).toMatchObject({ ok: true, payment: "card", country: "DE" });
  });

  it("refuses an order the bag can't fill", async () => {
    const res = await post("/village/orders", {
      lines: [line()],
      delivery: "ship",
      payment: "card",
    });
    expect(res.status).toBe(400);
  });
});
