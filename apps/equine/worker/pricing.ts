import type {
  BagLine,
  LineProblem,
  ProductOption,
  Quote,
  QuoteGroup,
  QuoteLine,
  ShopDelivery,
} from "../shared/domain";
import { type DeliveryMethod, MAX_MONOGRAM, MAX_QUANTITY } from "../shared/village";

/** What pricing needs to know about a product, and the stand that sells it. */
/** The photo of the colour chosen, when the product has one per colour; else its first. */
const imageFor = (product: PricedProduct, options: Readonly<Record<string, string>>) => {
  const colours = product.options.find((o) => o.name === "colour")?.values ?? [];
  const at = options["colour"] === undefined ? -1 : colours.indexOf(options["colour"]);
  const images = product.images ?? [];
  return at >= 0 && images.length === colours.length
    ? (images[at] ?? product.image)
    : product.image;
};

export interface PricedProduct {
  readonly shop: {
    readonly slug: string;
    readonly name: string;
    readonly stand: string;
    readonly logo: string | null;
    readonly delivery: ShopDelivery;
  };
  readonly slug: string;
  readonly name: string;
  readonly image: string | null;
  /** All its photos: a product drawn in each colour has one per colour choice, in order. */
  readonly images?: ReadonlyArray<string>;
  readonly price: number;
  readonly options: ReadonlyArray<ProductOption>;
  readonly monogramFee: number | null;
  readonly stock: number | null;
  readonly makeDays: number | null;
}

/** A bag line's key: one product of one stand. */
export const productKey = (shop: string, product: string) => `${shop}/${product}`;

const cents = (amount: number) => Math.round(amount * 100) / 100;

/** The date `days` working days (Monday to Friday) after `from`, as YYYY-MM-DD. */
export const addWorkingDays = (from: Date, days: number): string => {
  const date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  let left = days;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return date.toISOString().slice(0, 10);
};

/** Only the product's own options, with the values it offers. */
const cleanOptions = (
  product: PricedProduct,
  chosen: Readonly<Record<string, string>>,
): { readonly options: Record<string, string>; readonly ok: boolean } => {
  const options: Record<string, string> = {};
  let ok = true;
  for (const option of product.options) {
    const value = chosen[option.name];
    if (value !== undefined && option.values.includes(value)) options[option.name] = value;
    else ok = false;
  }
  return { options, ok };
};

const lineOf = (line: BagLine, product: PricedProduct | undefined): QuoteLine => {
  const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(line.quantity) || 1));
  const monogram = line.monogram?.trim() || undefined;
  if (!product) {
    return {
      ...line,
      monogram,
      quantity,
      name: null,
      image: null,
      unitPrice: 0,
      total: 0,
      problem: "unavailable",
    };
  }
  const { options, ok } = cleanOptions(product, line.options);
  let problem: LineProblem | null = null;
  if (!ok) problem = "option";
  else if (monogram && (product.monogramFee === null || monogram.length > MAX_MONOGRAM)) {
    problem = "monogram";
  } else if (product.stock !== null && quantity > product.stock) {
    problem = product.stock === 0 ? "unavailable" : "stock";
  }
  const unitPrice = product.price;
  const extra = monogram && product.monogramFee !== null ? product.monogramFee : 0;
  return {
    shop: line.shop,
    product: line.product,
    options,
    monogram,
    quantity,
    name: product.name,
    image: imageFor(product, options),
    unitPrice,
    total: cents((unitPrice + extra) * quantity),
    problem,
  };
};

/**
 * Prices a bag: every line from the database's prices (the browser's copy of the bag is
 * never trusted), grouped by stand, with each stand's delivery cost and dates.
 */
export const priceBag = (
  lines: ReadonlyArray<BagLine>,
  products: ReadonlyMap<string, PricedProduct>,
  delivery: DeliveryMethod,
  country: string | undefined,
  today: Date,
): Quote => {
  const groups = new Map<string, { shop: PricedProduct["shop"] | null; lines: QuoteLine[] }>();
  for (const line of lines) {
    const product = products.get(productKey(line.shop, line.product));
    const group = groups.get(line.shop) ?? { shop: null, lines: [] };
    group.shop ??= product?.shop ?? null;
    group.lines.push(lineOf(line, product));
    groups.set(line.shop, group);
  }

  const priced: QuoteGroup[] = [];
  for (const [slug, group] of groups) {
    const shop = group.shop;
    const shipsHere =
      delivery !== "ship" ||
      !shop ||
      !country ||
      shop.delivery.shipsTo.length === 0 ||
      shop.delivery.shipsTo.includes(country);
    const lines = group.lines.map((line): QuoteLine =>
      shipsHere || line.problem ? line : { ...line, problem: "ships-to" },
    );
    const subtotal = cents(lines.reduce((sum, line) => sum + line.total, 0));
    const threshold = shop?.delivery.freeShippingOver ?? null;
    const shipsFree = threshold !== null && subtotal >= threshold;
    const shipping = delivery === "ship" && shop && !shipsFree ? shop.delivery.shippingFee : 0;
    // Made-to-order items are ready once made; shipping adds the stand's delivery time.
    const makeDays = Math.max(
      0,
      ...lines.map((line) => products.get(productKey(slug, line.product))?.makeDays ?? 0),
    );
    const shipMin = delivery === "ship" && shop ? shop.delivery.shipDaysMin : 0;
    const shipMax = delivery === "ship" && shop ? shop.delivery.shipDaysMax : 0;
    priced.push({
      shop: shop
        ? { slug: shop.slug, name: shop.name, stand: shop.stand, logo: shop.logo }
        : { slug, name: slug, stand: "", logo: null },
      lines,
      subtotal,
      shipping,
      freeShippingGap:
        delivery === "ship" && threshold !== null && !shipsFree
          ? cents(threshold - subtotal)
          : null,
      readyFrom: addWorkingDays(today, makeDays + shipMin),
      readyBy: addWorkingDays(today, makeDays + shipMax),
    });
  }

  const subtotal = cents(priced.reduce((sum, group) => sum + group.subtotal, 0));
  const shipping = cents(priced.reduce((sum, group) => sum + group.shipping, 0));
  const problems = priced.some((group) => group.lines.some((line) => line.problem !== null));
  return {
    groups: priced,
    delivery,
    country: country ?? null,
    itemCount: priced.reduce(
      (sum, group) => sum + group.lines.reduce((n, line) => n + line.quantity, 0),
      0,
    ),
    subtotal,
    shipping,
    total: cents(subtotal + shipping),
    ok: priced.length > 0 && !problems && (delivery !== "ship" || country !== undefined),
  };
};

/** Letters and digits that can't be mistaken for each other. */
const ORDER_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A new order number, e.g. "EQ-7K3QX9". */
export const orderNumber = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `EQ-${Array.from(bytes, (b) => ORDER_ALPHABET[b % ORDER_ALPHABET.length]).join("")}`;
};
