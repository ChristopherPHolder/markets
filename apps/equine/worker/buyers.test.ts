import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import type { Account, ListingInput, Saved } from "../shared/account";
import type {
  CompareItem,
  EnquirySent,
  EnquiryThread,
  Inbox,
  SavedSearch,
  Unread,
  WatchEntry,
  WatchItem,
} from "../shared/buyers";
import { handleApi } from "./api";
import { bestResult, classHeight, parseSavedQuery } from "./repos/buyers";
import { compareIds } from "./buyers";
import { createTestDb } from "./test/d1";
import { HORSES_FOR_SALE, SHOPS, STABLES } from "./test/fixtures";

let env: Env;
let dispose: () => Promise<void>;

beforeAll(async () => {
  const db = await createTestDb();
  env = { DB: db.db } as unknown as Env;
  dispose = db.dispose;
});
afterAll(() => dispose());

const ORIGIN = "https://example.com";

let ips = 0;
/** A fresh IP address, so one test's messages don't count against another's limit. */
const newIp = () => `203.0.113.${++ips}`;

/** A request to the API, as a page of the site makes it, optionally signed in. */
const call = (
  method: string,
  path: string,
  options: { body?: unknown; cookie?: string; ip?: string } = {},
) => {
  const headers = new Headers({ origin: ORIGIN, "cf-connecting-ip": options.ip ?? newIp() });
  if (options.cookie) headers.set("cookie", options.cookie);
  let body: BodyInit | undefined;
  if (options.body !== undefined) {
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

const status = async (res: Response | Promise<Response>) => (await res).status;

let n = 0;
/** A new account, signed in. Every account can buy and sell. */
const signUp = async (name = "Test Person") => {
  n += 1;
  const email = `buyer${n}@example.com`;
  const res = await call("POST", "/auth/sign-up", {
    body: { name: `${name} ${n}`, email, password: "correct horse battery" },
  });
  expect(res.status).toBe(200);
  const match = /eq_session=([^;]+)/.exec(res.headers.get("set-cookie") ?? "");
  return {
    cookie: `eq_session=${match![1]}`,
    email,
    account: (await res.json()) as Account,
  };
};

const jumper = (overrides: Partial<ListingInput> = {}): ListingInput => ({
  category: "horses",
  title: "Testfeld Larissa, 8yo KWPN mare",
  description: "A careful, brave mare.",
  language: "en",
  price: 45_000,
  currency: "EUR",
  plusVat: false,
  country: "NL",
  region: null,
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
  dam: null,
  damSire: "Casall",
  sireSire: null,
  sireDam: null,
  damDam: null,
  damLine: null,
  breeder: null,
  traits: ["careful"],
  suitability: ["amateur"],
  trial: true,
  xrays: true,
  vetCheck: null,
  vehicleType: null,
  make: null,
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
  status: "published",
  ...overrides,
});

/** A seller with one published jumper. */
const sellerWithListing = async (overrides: Partial<ListingInput> = {}) => {
  const seller = await signUp("Seller");
  const saved = await ok<Saved>(
    call("POST", "/account/listings", { cookie: seller.cookie, body: jumper(overrides) }),
  );
  return { ...seller, listing: saved };
};

const enquiry = (slug: string, overrides: Record<string, unknown> = {}) => ({
  kind: "listing",
  slug,
  name: "Bea Buyer",
  email: "bea@example.com",
  phone: null,
  message: "Is she still available?",
  ...overrides,
});

const count = async (sql: string, ...values: unknown[]) =>
  (await env.DB.prepare(sql)
    .bind(...values)
    .first<{ n: number }>())!.n;

describe("enquiries", () => {
  it("takes an enquiry from a buyer without an account, for the seller's inbox", async () => {
    const seller = await sellerWithListing();
    const sent = await ok<EnquirySent>(
      call("POST", "/enquiries", {
        body: enquiry(seller.listing.slug, { email: "guest1@example.com", phone: "+31 6 1234" }),
      }),
    );
    // Signed out, there is no conversation to follow on the site.
    expect(sent).toEqual({ demo: false, threadId: null });

    expect(await ok<Unread>(call("GET", "/account/messages/unread", seller))).toEqual({
      received: 1,
      sent: 0,
    });
    const inbox = await ok<Inbox>(call("GET", "/account/messages", seller));
    expect(inbox.sent).toEqual([]);
    expect(inbox.received).toHaveLength(1);
    const [summary] = inbox.received;
    expect(summary).toMatchObject({
      role: "seller",
      kind: "listing",
      subjectTitle: "Testfeld Larissa, 8yo KWPN mare",
      subjectPath: `listing/${seller.listing.slug}`,
      otherName: "Bea Buyer",
      lastMessage: "Is she still available?",
      lastAuthor: "buyer",
      unread: 1,
      demo: false,
    });

    // The seller sees how to reach the buyer, and opening it marks it read.
    const thread = await ok<EnquiryThread>(call("GET", `/account/messages/${summary!.id}`, seller));
    expect(thread.buyerEmail).toBe("guest1@example.com");
    expect(thread.buyerPhone).toBe("+31 6 1234");
    expect(thread.messages.map((m) => m.author)).toEqual(["buyer"]);
    expect((await ok<Unread>(call("GET", "/account/messages/unread", seller))).received).toBe(0);

    const replied = await ok<EnquiryThread>(
      call("POST", `/account/messages/${summary!.id}`, {
        ...seller,
        body: { message: "Yes, come and try her." },
      }),
    );
    expect(replied.messages.map((m) => [m.author, m.body])).toEqual([
      ["buyer", "Is she still available?"],
      ["seller", "Yes, come and try her."],
    ]);

    // A second message from the same buyer joins the same conversation.
    await ok(
      call("POST", "/enquiries", {
        body: enquiry(seller.listing.slug, {
          email: "GUEST1@example.com",
          message: "When can I come?",
        }),
      }),
    );
    const again = await ok<Inbox>(call("GET", "/account/messages", seller));
    expect(again.received).toHaveLength(1);
    expect(again.received[0]).toMatchObject({ unread: 1, lastMessage: "When can I come?" });
  });

  it("follows a signed-in buyer's enquiry and the seller's reply in both accounts", async () => {
    const seller = await sellerWithListing();
    const buyer = await signUp("Buyer");
    const sent = await ok<EnquirySent>(
      call("POST", "/enquiries", {
        cookie: buyer.cookie,
        // Signed in, the account's email is used whatever the form says.
        body: enquiry(seller.listing.slug, {
          email: "someone-else@example.com",
          message: "Are X-rays available?",
        }),
      }),
    );
    expect(sent.demo).toBe(false);
    expect(sent.threadId).toEqual(expect.any(Number));
    const id = sent.threadId!;

    const forSeller = await ok<EnquiryThread>(call("GET", `/account/messages/${id}`, seller));
    expect(forSeller.buyerEmail).toBe(buyer.email);

    const buyerInbox = await ok<Inbox>(call("GET", "/account/messages", buyer));
    expect(buyerInbox.received).toEqual([]);
    expect(buyerInbox.sent).toHaveLength(1);
    expect(buyerInbox.sent[0]).toMatchObject({
      id,
      role: "buyer",
      otherName: seller.account.name,
      unread: 0,
    });

    await ok(
      call("POST", `/account/messages/${id}`, {
        ...seller,
        body: { message: "Yes, from last month." },
      }),
    );
    expect(await ok<Unread>(call("GET", "/account/messages/unread", buyer))).toEqual({
      received: 0,
      sent: 1,
    });

    // The buyer reads the reply; they never see their own contact details echoed back.
    const forBuyer = await ok<EnquiryThread>(call("GET", `/account/messages/${id}`, buyer));
    expect(forBuyer.role).toBe("buyer");
    expect(forBuyer.buyerEmail).toBeNull();
    expect(forBuyer.messages.map((m) => m.body)).toEqual([
      "Are X-rays available?",
      "Yes, from last month.",
    ]);
    expect((await ok<Unread>(call("GET", "/account/messages/unread", buyer))).sent).toBe(0);

    // The buyer answers, and it's unread for the seller.
    await ok(
      call("POST", `/account/messages/${id}`, { ...buyer, body: { message: "Thank you!" } }),
    );
    expect((await ok<Unread>(call("GET", "/account/messages/unread", seller))).received).toBe(1);
  });

  it("only lets the two sides read or answer a conversation", async () => {
    const seller = await sellerWithListing();
    const buyer = await signUp("Buyer");
    const stranger = await signUp("Stranger");
    const { threadId } = await ok<EnquirySent>(
      call("POST", "/enquiries", { cookie: buyer.cookie, body: enquiry(seller.listing.slug) }),
    );
    expect(await status(call("GET", `/account/messages/${threadId}`, stranger))).toBe(404);
    expect(
      await status(
        call("POST", `/account/messages/${threadId}`, { ...stranger, body: { message: "Hi" } }),
      ),
    ).toBe(404);
    const strangers = await ok<Inbox>(call("GET", "/account/messages", stranger));
    expect(strangers).toEqual({ received: [], sent: [] });
    expect(await status(call("GET", "/account/messages"))).toBe(401);
    expect(await status(call("GET", `/account/messages/${threadId}`))).toBe(401);
  });

  it("keeps enquiries to demo sellers, and says nobody will read them", async () => {
    const sample = HORSES_FOR_SALE.filter((h) => h.sale.saleStatus !== "sold")[0]!;
    const before = await count("SELECT COUNT(*) AS n FROM enquiries WHERE demo = 1");
    const sent = await ok<EnquirySent>(
      call("POST", "/enquiries", {
        body: enquiry(sample.sale.slug, { email: "demo@example.com" }),
      }),
    );
    expect(sent.demo).toBe(true);
    expect(await count("SELECT COUNT(*) AS n FROM enquiries WHERE demo = 1")).toBe(before + 1);
  });

  it("asks about a stallion at stud, and writes to a village stand", async () => {
    const stable = STABLES.find((s) => s.horses.some((h) => h.role === "stallion"))!;
    const stallion = stable.horses.find((h) => h.role === "stallion")!;
    const horse = await ok<EnquirySent>(
      call("POST", "/enquiries", {
        body: enquiry(stallion.slug, {
          kind: "horse",
          parent: stable.slug,
          message: "I'd like to ask about a covering.",
        }),
      }),
    );
    expect(horse.demo).toBe(true);
    // The demo stands are run by nobody.
    const stand = await ok<EnquirySent>(
      call("POST", "/enquiries", {
        body: enquiry(SHOPS[0]!.slug, { kind: "shop", message: "Do you ship to Ireland?" }),
      }),
    );
    expect(stand.demo).toBe(true);
    expect(
      await status(
        call("POST", "/enquiries", {
          body: enquiry(stallion.slug, { kind: "horse", parent: "no-such-stable" }),
        }),
      ),
    ).toBe(404);
    expect(await status(call("POST", "/enquiries", { body: enquiry("no-such-listing") }))).toBe(
      404,
    );
  });

  it("drops what a bot sends through the hidden field", async () => {
    const seller = await sellerWithListing();
    const sent = await ok<EnquirySent>(
      call("POST", "/enquiries", {
        body: enquiry(seller.listing.slug, { website: "https://spam.example" }),
      }),
    );
    expect(sent).toEqual({ demo: false, threadId: null });
    expect((await ok<Inbox>(call("GET", "/account/messages", seller))).received).toEqual([]);
  });

  it("limits messages per email and per IP address", async () => {
    const seller = await sellerWithListing();
    for (let i = 0; i < 5; i++) {
      expect(
        await status(
          call("POST", "/enquiries", {
            body: enquiry(seller.listing.slug, { email: "chatty@example.com" }),
          }),
        ),
      ).toBe(200);
    }
    expect(
      await status(
        call("POST", "/enquiries", {
          body: enquiry(seller.listing.slug, { email: "Chatty@example.com" }),
        }),
      ),
    ).toBe(429);

    const ip = newIp();
    for (let i = 0; i < 10; i++) {
      expect(
        await status(
          call("POST", "/enquiries", {
            ip,
            body: enquiry(seller.listing.slug, { email: `ip${i}@example.com` }),
          }),
        ),
      ).toBe(200);
    }
    expect(
      await status(
        call("POST", "/enquiries", {
          ip,
          body: enquiry(seller.listing.slug, { email: "ip-last@example.com" }),
        }),
      ),
    ).toBe(429);
  });

  it("refuses long, empty or self-addressed messages and other sites", async () => {
    const seller = await sellerWithListing();
    const post = (body: unknown, cookie?: string) => call("POST", "/enquiries", { body, cookie });
    expect(await status(post(enquiry(seller.listing.slug, { message: "x".repeat(2001) })))).toBe(
      400,
    );
    expect(await status(post(enquiry(seller.listing.slug, { message: "   " })))).toBe(400);
    expect(await status(post(enquiry(seller.listing.slug, { email: "nope" })))).toBe(400);
    expect(await status(post(enquiry(seller.listing.slug), seller.cookie))).toBe(400);
    const crossSite = await handleApi(
      new Request(`${ORIGIN}/api/enquiries`, {
        method: "POST",
        headers: { origin: "https://evil.example", "content-type": "application/json" },
        body: JSON.stringify(enquiry(seller.listing.slug)),
      }),
      env,
    );
    expect(crossSite.status).toBe(403);
  });
});

describe("the watchlist", () => {
  const sample = HORSES_FOR_SALE.filter((h) => h.sale.saleStatus !== "sold")[0]!;
  const stable = STABLES[0]!;
  const horse = stable.horses[0]!;
  const shop = SHOPS[0]!;
  const product = shop.products[0]!;

  it("saves, lists and removes listings, horses and products", async () => {
    const buyer = await signUp("Watcher");
    const watch = (body: unknown) => call("POST", "/account/watchlist", { ...buyer, body });
    expect(await status(watch({ kind: "listing", parent: "", slug: sample.sale.slug }))).toBe(204);
    expect(await status(watch({ kind: "horse", parent: stable.slug, slug: horse.slug }))).toBe(204);
    expect(await status(watch({ kind: "product", parent: shop.slug, slug: product.slug }))).toBe(
      204,
    );
    // Saving twice keeps one.
    expect(await status(watch({ kind: "listing", parent: "", slug: sample.sale.slug }))).toBe(204);
    expect(await status(watch({ kind: "listing", parent: "", slug: "no-such-listing" }))).toBe(404);

    const items = await ok<WatchItem[]>(call("GET", "/account/watchlist", buyer));
    expect(items).toHaveLength(3);
    const listing = items.find((i) => i.kind === "listing")!;
    expect(listing).toMatchObject({
      found: true,
      tab: "horses",
      path: `listing/${sample.sale.slug}`,
      demo: true,
      status: sample.sale.saleStatus ?? "available",
    });
    expect(listing.savedPrice).toBe(listing.priceEur);
    expect(items.find((i) => i.kind === "horse")).toMatchObject({
      tab: "horses",
      title: horse.name,
      path: `stables/${stable.slug}/horses/${horse.slug}`,
    });
    expect(items.find((i) => i.kind === "product")).toMatchObject({
      tab: "products",
      title: product.name,
      owner: shop.name,
    });

    expect(
      await status(
        call("POST", "/account/watchlist/remove", {
          ...buyer,
          body: { kind: "horse", parent: stable.slug, slug: horse.slug },
        }),
      ),
    ).toBe(204);
    expect(await ok<WatchItem[]>(call("GET", "/account/watchlist", buyer))).toHaveLength(2);
    // Another account's watchlist is its own.
    const other = await signUp("Other");
    expect(await ok<WatchItem[]>(call("GET", "/account/watchlist", other))).toEqual([]);
    expect(await status(call("GET", "/account/watchlist"))).toBe(401);
  });

  it("merges what was saved in the browser before signing in, keeping its old price", async () => {
    const buyer = await signUp("Merger");
    expect(
      await status(
        call("POST", "/account/watchlist", {
          ...buyer,
          body: { kind: "listing", parent: "", slug: sample.sale.slug },
        }),
      ),
    ).toBe(204);
    const local: WatchEntry[] = [
      // Already on the account: stays as it was.
      {
        kind: "listing",
        parent: "",
        slug: sample.sale.slug,
        savedPrice: 1,
        savedStatus: "available",
        savedAt: "2026-01-01T00:00:00.000Z",
      },
      // Saved when it cost more: the watchlist shows the price drop.
      {
        kind: "product",
        parent: shop.slug,
        slug: product.slug,
        savedPrice: product.price + 50,
        savedStatus: "available",
        savedAt: "2026-02-01T00:00:00.000Z",
      },
    ];
    const merged = await ok<WatchItem[]>(
      call("POST", "/account/watchlist/merge", { ...buyer, body: { items: local } }),
    );
    expect(merged).toHaveLength(2);
    const listing = merged.find((i) => i.kind === "listing")!;
    expect(listing.savedPrice).not.toBe(1);
    const saved = merged.find((i) => i.kind === "product")!;
    expect(saved.savedPrice).toBe(product.price + 50);
    expect(saved.priceEur).toBe(product.price);
    expect(saved.savedAt).toBe("2026-02-01T00:00:00.000Z");
  });

  it("tells a signed-out visitor how the items in their browser are doing now", async () => {
    const items = await ok<WatchItem[]>(
      call("POST", "/watchlist", {
        body: {
          items: [
            {
              kind: "listing",
              parent: "",
              slug: sample.sale.slug,
              savedPrice: null,
              savedStatus: null,
              savedAt: "2026-03-01T00:00:00.000Z",
            },
            {
              kind: "listing",
              parent: "",
              slug: "taken-down",
              savedPrice: 1000,
              savedStatus: "available",
              savedAt: "2026-03-01T00:00:00.000Z",
            },
          ],
        },
      }),
    );
    expect(items.map((i) => [i.slug, i.found])).toEqual([
      [sample.sale.slug, true],
      ["taken-down", false],
    ]);
  });

  it("shows a listing's sale after it was saved", async () => {
    const seller = await sellerWithListing({ price: 60_000 });
    const buyer = await signUp("Watcher");
    const ref = { kind: "listing", parent: "", slug: seller.listing.slug };
    expect(await status(call("POST", "/account/watchlist", { ...buyer, body: ref }))).toBe(204);
    await ok(
      call("PUT", `/account/listings/${seller.listing.id}`, {
        cookie: seller.cookie,
        body: jumper({ price: 50_000 }),
      }),
    );
    await call("PUT", `/account/listings/${seller.listing.id}/state`, {
      cookie: seller.cookie,
      body: { saleStatus: "reserved" },
    });
    const [item] = await ok<WatchItem[]>(call("GET", "/account/watchlist", buyer));
    expect(item).toMatchObject({
      savedPrice: 60_000,
      savedStatus: "available",
      priceEur: 50_000,
      status: "reserved",
    });
  });
});

describe("comparing horses", () => {
  it("returns the listings in the order asked for, with their records", async () => {
    const horses = HORSES_FOR_SALE.filter((h) => h.sale.saleStatus !== "sold").slice(0, 3);
    const page = await ok<{ items: Array<{ id: number; slug: string }> }>(
      call("GET", "/listings?category=horses&perPage=48"),
    );
    const ids = horses.map((h) => page.items.find((i) => i.slug === h.sale.slug)?.id);
    expect(ids.every((id) => typeof id === "number")).toBe(true);
    const reversed = [...ids].reverse();
    const items = await ok<CompareItem[]>(
      call("GET", `/listings/compare?ids=${reversed.join(",")},999999,abc`),
    );
    expect(items.map((i) => i.id)).toEqual(reversed);
    for (const item of items) {
      const demo = horses.find((h) => h.sale.slug === item.slug)!;
      expect(item.resultCount).toBe(demo.horse.results?.length ?? 0);
      if (item.resultCount && demo.horse.results?.some((r) => r.placing)) {
        expect(item.bestResult).not.toBeNull();
      }
      expect(item.seller.slug).toBe(demo.stable.slug);
    }
  });

  it("reads ids and ranks results", () => {
    expect(compareIds("3, 1,3,x,-2,0,7,8,9")).toEqual([3, 1, 7, 8]);
    expect(classHeight("1.45 m")).toBe(145);
    expect(classHeight("1,30 m")).toBe(130);
    expect(classHeight("Grand Prix")).toBe(160);
    expect(classHeight(null)).toBe(0);
    const result = (className: string, placing: number | null, date = "2026-01-01") => ({
      date,
      event: "Show",
      country: null,
      discipline: "show-jumping" as const,
      className,
      placing,
      score: null,
    });
    expect(
      bestResult([result("1.30 m", 1), result("1.45 m", 4), result("1.50 m", null)]),
    ).toMatchObject({ className: "1.45 m", placing: 4 });
    expect(bestResult([result("1.30 m", null)])).toBeNull();
  });
});

describe("saved searches", () => {
  it("parses only what a search takes", () => {
    const parsed = parseSavedQuery("horses", "page=2&sort=newest&breed=holsteiner&levelMin=135");
    expect(parsed._tag).toBe("Some");
    if (parsed._tag === "Some") {
      expect(parsed.value.normalized).toBe("breed=holsteiner&levelMin=135");
      expect(parsed.value.query).toMatchObject({
        category: "horses",
        breed: "holsteiner",
        levelMin: 135,
      });
    }
    expect(parseSavedQuery("horses", "levelMin=lots")._tag).toBe("None");
    expect(parseSavedQuery("horses", "sex=unicorn")._tag).toBe("None");
  });

  it("saves a search, counts what's new since it was last run, renames and deletes it", async () => {
    const buyer = await signUp("Searcher");
    const query = "breed=oldenburg&levelMin=140&sort=price-asc";
    const saved = await ok<SavedSearch>(
      call("POST", "/account/searches", {
        ...buyer,
        body: { category: "horses", name: "1.40 m+ · Oldenburg", query },
      }),
    );
    expect(saved).toMatchObject({
      name: "1.40 m+ · Oldenburg",
      query: "breed=oldenburg&levelMin=140",
      newCount: 0,
    });
    const before = saved.total;

    // A seller lists a horse that matches.
    await sellerWithListing({ breed: "oldenburg", levelCompetedCm: 145 });
    // And one that doesn't.
    await sellerWithListing({ breed: "oldenburg", levelCompetedCm: 120 });

    const [listed] = await ok<SavedSearch[]>(call("GET", "/account/searches", buyer));
    expect(listed).toMatchObject({ id: saved.id, total: before + 1, newCount: 1 });

    expect(await status(call("POST", `/account/searches/${saved.id}/seen`, buyer))).toBe(204);
    const [seen] = await ok<SavedSearch[]>(call("GET", "/account/searches", buyer));
    expect(seen!.newCount).toBe(0);

    expect(
      await status(
        call("PUT", `/account/searches/${saved.id}`, { ...buyer, body: { name: "My Oldenburgs" } }),
      ),
    ).toBe(204);
    expect((await ok<SavedSearch[]>(call("GET", "/account/searches", buyer)))[0]!.name).toBe(
      "My Oldenburgs",
    );

    // Nobody else can touch it.
    const other = await signUp("Other");
    expect(
      await status(
        call("PUT", `/account/searches/${saved.id}`, { ...other, body: { name: "Mine" } }),
      ),
    ).toBe(404);
    expect(await status(call("DELETE", `/account/searches/${saved.id}`, other))).toBe(404);
    expect(await ok<SavedSearch[]>(call("GET", "/account/searches", other))).toEqual([]);

    expect(await status(call("DELETE", `/account/searches/${saved.id}`, buyer))).toBe(204);
    expect(await ok<SavedSearch[]>(call("GET", "/account/searches", buyer))).toEqual([]);
  });

  it("refuses searches it can't run, and visitors who aren't signed in", async () => {
    const buyer = await signUp("Searcher");
    expect(
      await status(
        call("POST", "/account/searches", {
          ...buyer,
          body: { category: "horses", name: "Bad", query: "levelMin=lots" },
        }),
      ),
    ).toBe(400);
    expect(
      await status(
        call("POST", "/account/searches", {
          body: { category: "horses", name: "Anon", query: "" },
        }),
      ),
    ).toBe(401);
  });
});
