import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import { handleApi } from "./api";
import { createTestDb } from "./test/d1";

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createTestDb();
  env = { DB: db.db } as Env;
  dispose = db.dispose;
}, 30_000);
afterAll(() => dispose());

const get = async (path: string) => {
  const res = await handleApi(new Request(`http://localhost${path}`), env);
  return { status: res.status, body: (await res.json()) as any };
};

describe("mexicomarino.com import", () => {
  it("imports every listing, user and post", async () => {
    expect((await get("/api/listings?perPage=1")).body.total).toBe(236);
    expect((await get("/api/posts")).body).toHaveLength(3);
    const users = (await get("/api/users")).body;
    expect(users.length).toBe(147);
  });

  it("keeps listing details intact", async () => {
    const { status, body } = await get("/api/listings/silvertone-yate-11342");
    expect(status).toBe(200);
    expect(body).toMatchObject({
      title: "2007 Silvertone 44 Convertible",
      price: 290000,
      currency: "USD",
      category: "yate",
      condition: "usado",
      state: "Yucatan",
      city: "Progreso",
      year: 2007,
      lengthFt: 44,
      engineBrand: "Yanmar",
      seller: { slug: "alejandro-lopez" },
    });
    expect(body.images.length).toBeGreaterThan(5);
    expect(body.equipment).toContain("GPS");
    expect(body.description).toContain("SILVERTONE");
  });

  it("lists the featured brokers and distributors", async () => {
    const featured = (await get("/api/users?featured=true")).body.map((u: any) => u.slug);
    expect(featured).toEqual(
      expect.arrayContaining(["gulfmarine", "imemsa-yamaha-mkt", "marina-silcer"]),
    );
    const brokers = (await get("/api/users?type=broker")).body;
    expect(brokers.length).toBeGreaterThanOrEqual(4);
  });

  it("builds facets from the imported data", async () => {
    const { body } = await get("/api/listings/facets");
    expect(body.categories[0]).toMatchObject({ value: "lancha", label: "Lancha" });
    expect(body.states[0].value).toBe("Yucatan");
  });

  it("marks featured listings and sold ones", async () => {
    expect((await get("/api/listings?featured=true")).body.total).toBe(8);
    expect((await get("/api/listings/hobie-12314")).body.saleStatus).toBe("vendido");
  });
});
