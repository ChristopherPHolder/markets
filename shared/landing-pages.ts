import type { ListingQuery } from "./domain";

/**
 * SEO landing pages carried over from the original site (`/yates-en-venta`, ...). Each one is
 * the search page with fixed filters, its own heading and its own canonical URL.
 */
export interface LandingPage {
  readonly slug: string;
  /** `<title>` and H1. */
  readonly title: string;
  /** Small line above the H1, as on the original. */
  readonly eyebrow: string;
  readonly description: string;
  readonly filters: Partial<ListingQuery>;
}

const BOATS = { type: "embarcaciones-venta" } as const;

const stateBoats = (slug: string, place: string, state: string): LandingPage => ({
  slug,
  title: `Lanchas en venta ${place}`,
  eyebrow: "Embarcaciones en venta cerca de ti",
  description: `Lanchas, yates, veleros y motos acuáticas en venta en ${place}. Compara precios y contacta directamente a vendedores y brokers en Mexico Marino.`,
  filters: { ...BOATS, state },
});

export const LANDING_PAGES: ReadonlyArray<LandingPage> = [
  stateBoats("lanchas-en-venta-yucatan", "Yucatan", "Yucatan"),
  stateBoats("lanchas-en-venta-cancun-mexico", "Cancun Mexico", "Quintana Roo"),
  stateBoats("lanchas-en-venta-quintana-roo", "Quintana Roo", "Quintana Roo"),
  stateBoats("lanchas-en-venta-jalisco", "Jalisco", "Jalisco"),
  stateBoats("lanchas-en-venta-baja-california-sur", "Baja California Sur", "Baja California Sur"),
  {
    slug: "lanchas-usadas-en-venta",
    title: "Lanchas usadas en venta",
    eyebrow: "Embarcaciones cerca de ti",
    description:
      "Lanchas y embarcaciones usadas en venta en todo México. Encuentra tu próxima lancha de segunda mano con fotos, precio y ubicación.",
    filters: { ...BOATS, condition: "usado" },
  },
  {
    slug: "yates-en-venta",
    title: "Yates en venta",
    eyebrow: "Embarcaciones cerca de ti",
    description:
      "Yates nuevos y usados en venta en México. Compara eslora, año y precio, y contacta al vendedor o broker directamente.",
    filters: { ...BOATS, category: "yate" },
  },
  {
    slug: "veleros-en-venta",
    title: "Veleros en venta",
    eyebrow: "Embarcaciones cerca de ti",
    description:
      "Veleros nuevos y usados en venta en México, de vendedores particulares y brokers.",
    filters: { ...BOATS, category: "velero" },
  },
  {
    slug: "venta-motores-fuera-de-borda",
    title: "Motores fuera de borda",
    eyebrow: "Motores en venta",
    description:
      "Motores fuera de borda nuevos y usados en venta en México: Mercury, Yamaha, Suzuki y más, de 2 y 4 tiempos.",
    filters: { type: "motores" },
  },
];

export const landingPage = (slug: string | undefined): LandingPage | undefined =>
  LANDING_PAGES.find((p) => p.slug === slug);
