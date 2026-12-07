import type { ListingType } from "./domain";

/** Human (Spanish) labels for category slugs. Unknown slugs fall back to the slug. */
export const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  lancha: "Lancha",
  yate: "Yate",
  velero: "Velero",
  "moto-acuatica": "Moto Acuática",
  menores: "Menores",
  motor: "Motor",
  "articulo-marino": "Artículo Marino",
  pangas: "Panga",
  catamaran: "Catamarán",
};

export const LISTING_TYPE_LABELS: Readonly<Record<ListingType, string>> = {
  "embarcaciones-venta": "Embarcaciones en venta",
  motores: "Motores",
  "articulos-marinos": "Artículos Marinos",
};

export const categoryLabel = (slug: string): string => CATEGORY_LABELS[slug] ?? slug;
