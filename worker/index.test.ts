import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import { handleApi } from "./api";
import type { MediaEnv } from "./media";
import { createTestDb } from "./test/d1";
import { FIXTURES } from "./test/fixtures";

let env: Env & Required<MediaEnv>;
let dispose: () => Promise<void>;

beforeAll(async () => {
  // Only the schema migration: the data import is exercised separately.
  const db = await createTestDb({ migrations: (f) => !f.startsWith("0002_"), fixtures: FIXTURES });
  env = { DB: db.db, MEDIA: db.media } as unknown as Env & Required<MediaEnv>;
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

  it("filters by sale status", async () => {
    expect(
      (await get("/api/listings?saleStatus=vendido")).body.items.map((l: any) => l.slug),
    ).toEqual(["azimut-2"]);
    expect((await get("/api/listings?saleStatus=en-venta")).body.total).toBe(2);
    expect((await get("/api/listings?saleStatus=otro")).status).toBe(400);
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
    expect(body.motorTypes).toEqual([
      { value: "Fuera de borda", label: "Fuera de borda", count: 1 },
    ]);
  });

  it("filters motors by type, horsepower and engine hours", async () => {
    const slugs = async (qs: string) =>
      (await get(`/api/listings?type=motores&${qs}`)).body.items.map((l: any) => l.slug);
    expect(await slugs("motorType=fuera%20de%20borda")).toEqual(["yamaha-3"]);
    expect(await slugs("motorType=Estacionario")).toEqual([]);
    expect(await slugs("hpMin=100&hpMax=200")).toEqual(["yamaha-3"]);
    expect(await slugs("hpMin=200")).toEqual([]);
    expect(await slugs("hoursMax=50")).toEqual(["yamaha-3"]);
    expect(await slugs("hoursMin=50")).toEqual([]);
  });

  it("returns spec sheet attachments", async () => {
    expect((await get("/api/listings/yamaha-3")).body.attachments).toEqual([
      "https://example.com/uploads/Ficha-Tecnica-F150.pdf",
    ]);
    expect((await get("/api/listings/sea-ray-1")).body.attachments).toEqual([]);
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

describe("panel", () => {
  let cookie = "";
  const call = (
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) =>
    handleApi(
      new Request(`http://localhost${path}`, {
        method,
        headers: {
          ...(body === undefined || body instanceof Uint8Array
            ? {}
            : { "content-type": "application/json" }),
          ...(cookie ? { cookie } : {}),
          ...headers,
        },
        body:
          body === undefined
            ? undefined
            : body instanceof Uint8Array
              ? (body as BodyInit)
              : JSON.stringify(body),
      }),
      env,
    );
  const json = async (res: Response) => (await res.json()) as any;
  const input = {
    title: "Lancha Sea Fox 23",
    description: "Lista para navegar.\nMotor recién afinado.",
    listingType: "embarcaciones-venta",
    category: "lancha",
    price: 450000,
    currency: "MXN",
    condition: "usado",
    brand: "Sea Fox",
    model: "23",
    boatType: null,
    state: "Yucatan",
    city: "Progreso",
    year: 2015,
    lengthFt: 23,
    fuel: "Gasolina",
    engineBrand: "Yamaha",
    engineHours: 300,
    horsepower: "200",
    equipment: ["GPS", "GPS", " Toldo "],
    images: [] as string[],
    thumbnail: null,
    status: "published",
    saleStatus: "en-venta",
  };
  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2, 3, 4,
  ]);

  beforeAll(async () => {
    const res = await call("POST", "/api/auth/register", {
      name: "Vendedor Panel",
      email: "panel@example.com",
      password: "clave-segura-123",
      phone: null,
      whatsapp: false,
      accountType: "particular",
      acceptTerms: true,
      marketing: false,
    });
    cookie = `mm_session=${/mm_session=([^;]*)/.exec(res.headers.get("set-cookie") ?? "")?.[1]}`;
  });

  it("requires a session", async () => {
    const saved = cookie;
    cookie = "";
    expect((await call("GET", "/api/panel/listings")).status).toBe(401);
    cookie = "mm_session=forged";
    expect((await call("GET", "/api/panel/listings")).status).toBe(401);
    cookie = saved;
  });

  it("uploads photos after checking their bytes", async () => {
    const bad = await call(
      "POST",
      "/api/panel/images",
      new TextEncoder().encode("<svg onload=alert(1)>"),
      {
        "content-type": "image/webp",
      },
    );
    expect(bad.status).toBe(400);
    const ok = await call("POST", "/api/panel/images", webp, { "content-type": "image/webp" });
    expect(ok.status).toBe(200);
    const { url } = await json(ok);
    expect(url).toMatch(/^\/media\/listings\/[\w-]+\/[\w-]+\.webp$/);
    expect(await env.MEDIA.get(url.slice("/media/".length))).not.toBeNull();
    input.images = [url];
    input.thumbnail = url;
  });

  it("rejects image URLs that are not uploads or https", async () => {
    const res = await call("POST", "/api/panel/listings", {
      ...input,
      images: ["javascript:alert(1)"],
    });
    expect(res.status).toBe(400);
  });

  let id = 0;
  let slug = "";
  it("creates a listing with a readable slug and deduplicated equipment", async () => {
    const res = await call("POST", "/api/panel/listings", input);
    expect(res.status).toBe(200);
    ({ id, slug } = await json(res));
    expect(slug).toBe(`lancha-sea-fox-23-${id}`);
    const pub = await get(`/api/listings/${slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body).toMatchObject({
      title: "Lancha Sea Fox 23",
      equipment: ["GPS", "Toldo"],
      seller: { name: "Vendedor Panel" },
    });
  });

  it("lists the seller's own listings, drafts included", async () => {
    await call("POST", "/api/panel/listings", { ...input, title: "Borrador", status: "draft" });
    const mine = await json(await call("GET", "/api/panel/listings"));
    expect(mine.map((l: any) => [l.title, l.status])).toEqual(
      expect.arrayContaining([
        ["Lancha Sea Fox 23", "published"],
        ["Borrador", "draft"],
      ]),
    );
    expect(mine).toHaveLength(2);
  });

  it("updates in place, keeping the slug, and hides drafts from the public", async () => {
    const res = await call("PUT", `/api/panel/listings/${id}`, {
      ...input,
      title: "Nuevo título",
      status: "draft",
    });
    expect(await json(res)).toEqual({ id, slug });
    expect((await get(`/api/listings/${slug}`)).status).toBe(404);
    const edit = await json(await call("GET", `/api/panel/listings/${id}`));
    expect(edit).toMatchObject({
      title: "Nuevo título",
      status: "draft",
      thumbnail: input.thumbnail,
    });
  });

  it("never touches other sellers' listings", async () => {
    expect((await call("GET", "/api/panel/listings/1")).status).toBe(404);
    expect((await call("PUT", "/api/panel/listings/1", input)).status).toBe(404);
    expect((await call("DELETE", "/api/panel/listings/1")).status).toBe(404);
    expect(
      (await call("PUT", "/api/panel/listings/1/sale-status", { saleStatus: "vendido" })).status,
    ).toBe(404);
    expect((await get("/api/listings/sea-ray-1")).status).toBe(200);
  });

  it("marks a listing as sold", async () => {
    expect(
      (await call("PUT", `/api/panel/listings/${id}/sale-status`, { saleStatus: "vendido" }))
        .status,
    ).toBe(204);
    expect((await json(await call("GET", `/api/panel/listings/${id}`))).saleStatus).toBe("vendido");
  });

  it("deletes a listing and its uploaded photos", async () => {
    expect((await call("DELETE", `/api/panel/listings/${id}`)).status).toBe(204);
    expect((await call("GET", `/api/panel/listings/${id}`)).status).toBe(404);
    expect(await env.MEDIA.get(input.images[0]!.slice("/media/".length))).toBeNull();
  });
});

describe("panel inbox and profile", () => {
  const request = (method: string, path: string, cookie: string, body?: unknown) =>
    handleApi(
      new Request(`http://localhost${path}`, {
        method,
        headers: { cookie, ...(body === undefined ? {} : { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env,
    );
  const tokenOf = (res: Response) =>
    `mm_session=${/mm_session=([^;]*)/.exec(res.headers.get("set-cookie") ?? "")?.[1]}`;
  let cookie = "";
  const profile = {
    name: "Marina Perfil",
    accountType: "broker",
    avatar: null,
    description: "Venta de yates en el Caribe.",
    phone: "+52 9981112233",
    whatsapp: true,
    marketing: true,
    socials: {
      facebook: "https://facebook.com/marina",
      instagram: null,
      tiktok: null,
      website: null,
    },
  };

  beforeAll(async () => {
    const res = await request("POST", "/api/auth/register", "", {
      name: "Marina Inbox",
      email: "inbox@example.com",
      password: "clave-segura-123",
      phone: null,
      whatsapp: false,
      accountType: "particular",
      acceptTerms: true,
      marketing: false,
    });
    cookie = tokenOf(res);
  });

  it("shows buyers' messages to the seller and lets them delete one", async () => {
    const created = (await (
      await request("POST", "/api/panel/listings", cookie, {
        title: "Velero Hunter 30",
        description: "",
        listingType: "embarcaciones-venta",
        category: "velero",
        price: null,
        currency: null,
        condition: null,
        brand: null,
        model: null,
        boatType: null,
        state: null,
        city: null,
        year: null,
        lengthFt: null,
        fuel: null,
        engineBrand: null,
        engineHours: null,
        horsepower: null,
        equipment: [],
        images: [],
        thumbnail: null,
        status: "published",
        saleStatus: null,
      })
    ).json()) as { slug: string };
    await request("POST", `/api/listings/${created.slug}/messages`, "", {
      name: "Comprador",
      email: "comprador@example.com",
      phone: null,
      message: "¿Acepta cambios?",
    });
    const inbox = (await (await request("GET", "/api/panel/messages", cookie)).json()) as any[];
    expect(inbox).toHaveLength(1);
    expect(inbox[0]).toMatchObject({
      listingTitle: "Velero Hunter 30",
      email: "comprador@example.com",
    });
    // Another seller can't see or delete it.
    expect((await request("DELETE", `/api/panel/messages/${inbox[0].id}`, "")).status).toBe(401);
    expect((await request("DELETE", `/api/panel/messages/${inbox[0].id}`, cookie)).status).toBe(
      204,
    );
    expect(await (await request("GET", "/api/panel/messages", cookie)).json()).toEqual([]);
  });

  it("updates the profile shown on the public page", async () => {
    const res = await request("PUT", "/api/panel/profile", cookie, profile);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      name: "Marina Perfil",
      accountType: "broker",
      whatsapp: true,
    });
    const pub = await get("/api/users/marina-inbox");
    expect(pub.body).toMatchObject({
      name: "Marina Perfil",
      description: "Venta de yates en el Caribe.",
    });
    expect(JSON.stringify(pub.body)).not.toContain("9981112233");
  });

  it("rejects non-https social links and drops WhatsApp without a phone", async () => {
    const bad = await request("PUT", "/api/panel/profile", cookie, {
      ...profile,
      socials: { ...profile.socials, website: "javascript:alert(1)" },
    });
    expect(bad.status).toBe(400);
    const noPhone = await request("PUT", "/api/panel/profile", cookie, { ...profile, phone: " " });
    expect(await noPhone.json()).toMatchObject({ phone: null, whatsapp: false });
  });

  it("changes the password and signs out other sessions", async () => {
    const other = tokenOf(
      await request("POST", "/api/auth/login", "", {
        email: "inbox@example.com",
        password: "clave-segura-123",
      }),
    );
    const wrong = await request("PUT", "/api/panel/password", cookie, {
      current: "nope",
      next: "otra-clave-456",
    });
    expect(wrong.status).toBe(400);
    const ok = await request("PUT", "/api/panel/password", cookie, {
      current: "clave-segura-123",
      next: "otra-clave-456",
    });
    expect(ok.status).toBe(204);
    expect((await request("GET", "/api/panel/profile", cookie)).status).toBe(200);
    expect((await request("GET", "/api/panel/profile", other)).status).toBe(401);
    const login = await request("POST", "/api/auth/login", "", {
      email: "inbox@example.com",
      password: "otra-clave-456",
    });
    expect(login.status).toBe(200);
  });
});
