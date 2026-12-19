import { describe, expect, it } from "vite-plus/test";
import type { BagLine } from "../shared/domain";
import { addWorkingDays, orderNumber, type PricedProduct, priceBag, productKey } from "./pricing";

const delivery = {
  shippingFee: 7.9,
  freeShippingOver: 150,
  shipDaysMin: 2,
  shipDaysMax: 4,
  shipsTo: ["DE", "NL"],
  returnDays: 30,
};
const saddler = { slug: "saddler", name: "Saddler", stand: "A 1", logo: null, delivery };
const feed = {
  slug: "feed",
  name: "Feed",
  stand: "D 4",
  logo: null,
  delivery: { ...delivery, shippingFee: 12, freeShippingOver: null, shipsTo: [] },
};

const products = new Map<string, PricedProduct>(
  (
    [
      {
        shop: saddler,
        slug: "pad",
        name: "Saddle pad",
        image: null,
        price: 89.9,
        options: [{ name: "size", values: ["Pony", "Full"] }],
        monogramFee: 12,
        stock: 5,
        makeDays: null,
      },
      {
        shop: saddler,
        slug: "saddle",
        name: "Jumping saddle",
        image: null,
        price: 4200,
        options: [{ name: "seat-size", values: ['17"', '17.5"'] }],
        monogramFee: null,
        stock: null,
        makeDays: 15,
      },
      {
        shop: saddler,
        slug: "rug",
        name: "Turnout rug",
        image: "/rug-navy.svg",
        images: ["/rug-navy.svg", "/rug-green.svg"],
        price: 189,
        options: [{ name: "colour", values: ["Navy", "Bottle green"] }],
        monogramFee: null,
        stock: 4,
        makeDays: null,
      },
      {
        shop: feed,
        slug: "muesli",
        name: "Muesli",
        image: null,
        price: 24.5,
        options: [],
        monogramFee: null,
        stock: 0,
        makeDays: null,
      },
    ] satisfies ReadonlyArray<PricedProduct>
  ).map((p) => [productKey(p.shop.slug, p.slug), p]),
);

// A Friday.
const today = new Date("2026-12-18T10:00:00Z");

describe("pricing a bag", () => {
  it("prices from the database, adds monograms and groups by stand", () => {
    const quote = priceBag(
      [
        {
          shop: "saddler",
          product: "pad",
          options: { size: "Full" },
          monogram: " HT ",
          quantity: 2,
        },
      ],
      products,
      "collect",
      undefined,
      today,
    );
    expect(quote.ok).toBe(true);
    expect(quote.groups).toHaveLength(1);
    expect(quote.groups[0]!.lines[0]).toMatchObject({
      name: "Saddle pad",
      monogram: "HT",
      unitPrice: 89.9,
      total: 203.8,
      problem: null,
    });
    expect(quote).toMatchObject({ subtotal: 203.8, shipping: 0, total: 203.8, itemCount: 2 });
  });

  it("shows the photo of the colour chosen", () => {
    const line = (colour: string) =>
      priceBag(
        [{ shop: "saddler", product: "rug", options: { colour }, quantity: 1 }],
        products,
        "collect",
        undefined,
        today,
      ).groups[0]!.lines[0]!.image;
    expect(line("Bottle green")).toBe("/rug-green.svg");
    expect(line("Navy")).toBe("/rug-navy.svg");
  });

  it("charges each stand's shipping, free over its threshold, and needs a country", () => {
    const lines: ReadonlyArray<BagLine> = [
      { shop: "saddler", product: "pad", options: { size: "Pony" }, quantity: 1 },
      { shop: "saddler", product: "saddle", options: { "seat-size": '17"' }, quantity: 1 },
    ];
    expect(priceBag(lines, products, "ship", undefined, today).ok).toBe(false);
    const quote = priceBag(lines, products, "ship", "DE", today);
    expect(quote).toMatchObject({ ok: true, shipping: 0, total: 4289.9 });

    const small = priceBag([lines[0]!], products, "ship", "NL", today);
    expect(small.shipping).toBe(7.9);
    expect(small.groups[0]!.freeShippingGap).toBe(60.1);
  });

  it("flags what can't be bought", () => {
    const quote = priceBag(
      [
        { shop: "saddler", product: "pad", options: { size: "XXL" }, quantity: 1 },
        { shop: "saddler", product: "pad", options: { size: "Full" }, quantity: 9 },
        {
          shop: "saddler",
          product: "saddle",
          options: { "seat-size": '17"' },
          monogram: "X",
          quantity: 1,
        },
        { shop: "feed", product: "muesli", options: {}, quantity: 1 },
        { shop: "feed", product: "gone", options: {}, quantity: 1 },
      ],
      products,
      "collect",
      undefined,
      today,
    );
    expect(quote.ok).toBe(false);
    expect(quote.groups.flatMap((g) => g.lines.map((l) => l.problem))).toEqual([
      "option",
      "stock",
      "monogram",
      "unavailable",
      "unavailable",
    ]);
  });

  it("only ships where the stand ships", () => {
    const quote = priceBag(
      [{ shop: "saddler", product: "pad", options: { size: "Full" }, quantity: 1 }],
      products,
      "ship",
      "US",
      today,
    );
    expect(quote.groups[0]!.lines[0]!.problem).toBe("ships-to");
    expect(quote.ok).toBe(false);
  });

  it("dates delivery in working days, after any making time", () => {
    const quote = priceBag(
      [{ shop: "saddler", product: "saddle", options: { "seat-size": '17"' }, quantity: 1 }],
      products,
      "ship",
      "DE",
      today,
    );
    expect(quote.groups[0]).toMatchObject({ readyFrom: "2027-01-12", readyBy: "2027-01-14" });
    expect(addWorkingDays(today, 0)).toBe("2026-12-18");
    expect(addWorkingDays(today, 1)).toBe("2026-12-21");
  });

  it("caps quantities", () => {
    const quote = priceBag(
      [{ shop: "saddler", product: "saddle", options: { "seat-size": '17"' }, quantity: 99 }],
      products,
      "collect",
      undefined,
      today,
    );
    expect(quote.itemCount).toBe(10);
  });
});

describe("order numbers", () => {
  it("are short and unambiguous", () => {
    expect(orderNumber()).toMatch(/^EQ-[2-9A-HJKMNP-Z]{6}$/);
  });
});
