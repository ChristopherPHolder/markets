import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import { handleApi } from "./api";
import { createTestDb } from "./test/d1";
import { FIXTURES } from "./test/fixtures";

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  // Only the schema migration: the data import is exercised separately.
  const db = await createTestDb({ migrations: (f) => f.startsWith("0001_"), fixtures: FIXTURES });
  env = { DB: db.db } as Env;
  dispose = db.dispose;
});
afterAll(() => dispose());

const get = async (path: string) => {
  const res = await handleApi(new Request(`http://localhost${path}`), env);
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : null) as any };
};

describe("system", () => {
  it("GET /api/health returns ok", async () => {
    const { status, body } = await get("/api/health");
    expect(status).toBe(200);
    expect(body).toMatchObject({ status: "ok" });
  });

  it("unknown /api routes return 404", async () => {
    const res = await handleApi(new Request("http://localhost/api/does-not-exist"), env);
    expect(res.status).toBe(404);
  });
});

describe("listings", () => {
  it("searches published listings, featured first", async () => {
    const { status, body } = await get("/api/listings");
    expect(status).toBe(200);
    expect(body.total).toBe(4);
    expect(body.items[0].slug).toBe("sea-ray-1");
    expect(body.items[0]).toMatchObject({
      image: "https://img/1.jpg",
      imageCount: 2,
      featured: true,
    });
  });

  it("filters by category, state, price and keyword", async () => {
    expect((await get("/api/listings?category=yate")).body.items.map((l: any) => l.slug)).toEqual([
      "azimut-2",
    ]);
    expect((await get("/api/listings?state=yucatan")).body.total).toBe(2);
    expect((await get("/api/listings?type=motores")).body.items[0].slug).toBe("yamaha-3");
    expect((await get("/api/listings?priceMin=100000&currency=MXN")).body.total).toBe(2);
    expect((await get("/api/listings?q=beneteau")).body.items[0].slug).toBe("velero-4");
    expect((await get("/api/listings?seller=juan-perez")).body.total).toBe(2);
  });

  it("sorts USD and MXN prices together", async () => {
    // 85,000 USD (~1.5M MXN) sits between 200,000 MXN and 9.5M MXN.
    const { body } = await get("/api/listings?sort=price-desc");
    expect(body.items.map((l: any) => l.slug)).toEqual([
      "azimut-2",
      "sea-ray-1",
      "yamaha-3",
      "velero-4",
    ]);
  });

  it("sorts and paginates", async () => {
    const asc = await get("/api/listings?sort=price-asc&perPage=2&page=1");
    expect(asc.body).toMatchObject({ total: 4, pages: 2, perPage: 2, page: 1 });
    expect(asc.body.items.map((l: any) => l.slug)).toEqual(["yamaha-3", "sea-ray-1"]);
    const page2 = await get("/api/listings?sort=price-asc&perPage=2&page=2");
    // Listings without a price sort last.
    expect(page2.body.items.map((l: any) => l.slug)).toEqual(["azimut-2", "velero-4"]);
  });

  it("rejects invalid query values", async () => {
    expect((await get("/api/listings?sort=bogus")).status).toBe(400);
  });

  it("gets a listing with its seller and counts the view", async () => {
    const first = await get("/api/listings/sea-ray-1");
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      title: "2020 Sea Ray 250",
      images: ["https://img/1.jpg", "https://img/2.jpg"],
      equipment: ["GPS"],
      seller: { slug: "marina-azul", accountType: "distribuidor", whatsapp: true },
    });
    const second = await get("/api/listings/sea-ray-1");
    expect(second.body.views).toBe(first.body.views + 1);
  });

  it("hides drafts and returns 404 for unknown slugs", async () => {
    expect((await get("/api/listings/draft-5")).status).toBe(404);
    const missing = await get("/api/listings/nope");
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ _tag: "NotFound" });
  });

  it("returns related listings", async () => {
    const { body } = await get("/api/listings/velero-4/related");
    expect(body.map((l: any) => l.slug)).not.toContain("velero-4");
    expect(body.length).toBeGreaterThan(0);
  });

  it("gets listings by slugs in the given order with their specs", async () => {
    const { status, body } = await get("/api/listings/by-slugs?slugs=velero-4,sea-ray-1,yamaha-3");
    expect(status).toBe(200);
    expect(body.map((l: any) => l.slug)).toEqual(["velero-4", "sea-ray-1", "yamaha-3"]);
    expect(body[1]).toMatchObject({
      title: "2020 Sea Ray 250",
      brand: "Sea Ray",
      lengthFt: 25,
      sellerSummary: { slug: "marina-azul" },
    });
    expect(body[1]).not.toHaveProperty("seller");
    expect(body[1]).not.toHaveProperty("description");
  });

  it("skips unknown, draft, duplicate and empty slugs", async () => {
    const { body } = await get("/api/listings/by-slugs?slugs=nope,azimut-2,draft-5,,azimut-2");
    expect(body.map((l: any) => l.slug)).toEqual(["azimut-2"]);
    expect((await get("/api/listings/by-slugs?slugs=")).body).toEqual([]);
    expect((await get("/api/listings/by-slugs")).body).toEqual([]);
  });

  it("caps by-slugs at 48 listings", async () => {
    // The known slug sits past the cap, so it is dropped with the filler.
    const slugs = [...Array.from({ length: 48 }, (_, i) => `missing-${i}`), "sea-ray-1"];
    const { status, body } = await get(`/api/listings/by-slugs?slugs=${slugs.join(",")}`);
    expect(status).toBe(200);
    expect(body).toEqual([]);
    const within = await get(`/api/listings/by-slugs?slugs=${["sea-ray-1", ...slugs].join(",")}`);
    expect(within.body.map((l: any) => l.slug)).toEqual(["sea-ray-1"]);
  });

  it("returns facets with labels and counts", async () => {
    const { body } = await get("/api/listings/facets");
    expect(body.categories).toContainEqual({ value: "lancha", label: "Lancha", count: 1 });
    expect(body.states[0]).toEqual({ value: "Yucatan", label: "Yucatan", count: 2 });
    expect(body.types).toContainEqual({ value: "motores", label: "Motores", count: 1 });
  });
});

describe("listing messages", () => {
  const post = (path: string, body: unknown) =>
    handleApi(
      new Request(`http://localhost${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      env,
    );

  it("stores a message for the seller", async () => {
    const res = await post("/api/listings/sea-ray-1/messages", {
      name: "Ana",
      email: "ana@example.com",
      phone: null,
      message: "¿Sigue disponible?",
    });
    expect(res.status).toBe(201);
    const rows = await env.DB.prepare(
      "SELECT * FROM listing_messages WHERE seller_id = 'u1'",
    ).all();
    expect(rows.results).toHaveLength(1);
    expect(rows.results[0]).toMatchObject({ name: "Ana", listing_id: 1 });
  });

  it("validates the message", async () => {
    const res = await post("/api/listings/sea-ray-1/messages", {
      name: "A",
      email: "nope",
      phone: null,
      message: "",
    });
    expect(res.status).toBe(400);
  });

  it("returns 404 for unknown listings", async () => {
    const res = await post("/api/listings/nope/messages", {
      name: "Ana",
      email: "ana@example.com",
      phone: null,
      message: "Hola, me interesa",
    });
    expect(res.status).toBe(404);
  });

  it("gives the WhatsApp link only when the seller enabled it", async () => {
    const ok = await get("/api/listings/sea-ray-1/whatsapp");
    expect(ok.status).toBe(200);
    expect(ok.body.url).toMatch(/^https:\/\/wa\.me\/529990000000\?text=/);
    expect((await get("/api/listings/yamaha-3/whatsapp")).status).toBe(404);
  });
});

describe("users", () => {
  it("lists brokers and distributors with listing counts", async () => {
    const { body } = await get("/api/users?featured=true");
    expect(body.map((u: any) => u.slug)).toEqual(["marina-azul", "yachts-mx"]);
    const distribuidores = await get("/api/users?type=distribuidor");
    expect(distribuidores.body).toHaveLength(1);
    expect(distribuidores.body[0]).toMatchObject({
      listingCount: 1,
      socials: { instagram: "https://instagram.com/marinaazul" },
    });
  });

  it("never exposes phone numbers or emails", async () => {
    const { body } = await get("/api/users/marina-azul");
    expect(body).not.toHaveProperty("phone");
    expect(body).not.toHaveProperty("email");
    expect(body).not.toHaveProperty("passwordHash");
  });

  it("returns 404 for unknown users", async () => {
    expect((await get("/api/users/nope")).status).toBe(404);
  });
});

describe("posts", () => {
  it("lists posts newest first and filters by tag or category", async () => {
    expect((await get("/api/posts")).body.map((p: any) => p.slug)).toEqual([
      "muelle",
      "mercury-600",
    ]);
    expect((await get("/api/posts?tag=mercury")).body).toHaveLength(1);
    expect((await get("/api/posts?category=motores")).body[0].slug).toBe("mercury-600");
  });

  it("gets a post with its content", async () => {
    const { body } = await get("/api/posts/muelle");
    expect(body).toMatchObject({
      title: "El muelle mas largo del mundo",
      contentHtml: "<p>Muelle</p>",
    });
    expect((await get("/api/posts/nope")).status).toBe(404);
  });
});

describe("contact", () => {
  const post = (body: unknown) =>
    handleApi(
      new Request("http://localhost/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      env,
    );

  it("stores a valid message and returns 204", async () => {
    const res = await post({
      name: "Ana López",
      email: "ana@example.com",
      phone: "  ",
      subject: "Publicidad",
      message: "Quiero anunciar mi marina.",
    });
    expect(res.status).toBe(204);
    const row = await env.DB.prepare(
      "SELECT * FROM contact_messages WHERE email = 'ana@example.com'",
    ).first<Record<string, unknown>>();
    expect(row).toMatchObject({
      name: "Ana López",
      phone: null,
      subject: "Publicidad",
      message: "Quiero anunciar mi marina.",
    });
    expect(row?.["id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("rejects invalid input with 400 and stores nothing", async () => {
    const before = await env.DB.prepare("SELECT COUNT(*) AS n FROM contact_messages").first<{
      n: number;
    }>();
    const res = await post({
      name: "A",
      email: "not-an-email",
      phone: null,
      subject: null,
      message: "Hi",
    });
    expect(res.status).toBe(400);
    expect((await post({ name: "Ana" })).status).toBe(400);
    const after = await env.DB.prepare("SELECT COUNT(*) AS n FROM contact_messages").first<{
      n: number;
    }>();
    expect(after?.n).toBe(before?.n);
  });
});

describe("auth", () => {
  const call = (method: string, path: string, body?: unknown, cookie?: string) =>
    handleApi(
      new Request(`http://localhost${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { "content-type": "application/json" }),
          ...(cookie ? { cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
    );
  const sessionFrom = (res: Response) =>
    /mm_session=([^;]*)/.exec(res.headers.get("set-cookie") ?? "")?.[1];
  const account = {
    name: "Ana López",
    email: "ana@example.com",
    password: "una-clave-segura",
    phone: "+52 9991234567",
    whatsapp: true,
    accountType: "particular",
    acceptTerms: true,
    marketing: false,
  };

  it("registers, sets an httpOnly session cookie and stores only a hash", async () => {
    const res = await call("POST", "/api/auth/register", account);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      name: "Ana López",
      slug: "ana-lopez",
      whatsapp: true,
    });
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    const row = await env.DB.prepare("SELECT password_hash FROM users WHERE email = ?")
      .bind("ana@example.com")
      .first<{ password_hash: string }>();
    expect(row?.password_hash).toMatch(/^pbkdf2-sha256\$/);
    expect(row?.password_hash).not.toContain(account.password);
  });

  it("rejects a second account with the same email, case-insensitively", async () => {
    const res = await call("POST", "/api/auth/register", { ...account, email: "ANA@example.com" });
    expect(res.status).toBe(409);
  });

  it("requires accepting the terms and a valid email", async () => {
    expect(
      (await call("POST", "/api/auth/register", { ...account, acceptTerms: false })).status,
    ).toBe(400);
    expect((await call("POST", "/api/auth/register", { ...account, email: "nope" })).status).toBe(
      400,
    );
  });

  it("gives a unique slug to users with the same name", async () => {
    const res = await call("POST", "/api/auth/register", { ...account, email: "ana2@example.com" });
    expect(((await res.json()) as { slug: string }).slug).toBe("ana-lopez-2");
  });

  it("logs in, resolves the session and logs out", async () => {
    expect(
      (await call("POST", "/api/auth/login", { email: account.email, password: "wrong-password" }))
        .status,
    ).toBe(401);
    expect(
      (await call("POST", "/api/auth/login", { email: "nobody@example.com", password: "x" }))
        .status,
    ).toBe(401);

    const login = await call("POST", "/api/auth/login", {
      email: account.email,
      password: account.password,
    });
    expect(login.status).toBe(200);
    const token = sessionFrom(login);
    expect(token).toBeTruthy();

    const me = await call("GET", "/api/auth/me", undefined, `mm_session=${token}`);
    expect(await me.json()).toMatchObject({ email: "ana@example.com" });
    expect(await (await call("GET", "/api/auth/me")).json()).toBeNull();

    const logout = await call("POST", "/api/auth/logout", undefined, `mm_session=${token}`);
    expect(logout.status).toBe(204);
    expect(logout.headers.get("set-cookie")).toMatch(/mm_session=;.*Max-Age=0/i);
    expect(
      await (await call("GET", "/api/auth/me", undefined, `mm_session=${token}`)).json(),
    ).toBeNull();
  });

  it("imported users without a password cannot log in", async () => {
    await env.DB.prepare("UPDATE users SET email = 'old@example.com' WHERE id = 'u2'").run();
    const res = await call("POST", "/api/auth/login", { email: "old@example.com", password: "" });
    expect(res.status).toBe(401);
  });
});
