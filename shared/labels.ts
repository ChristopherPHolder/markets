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

export const ACCOUNT_TYPE_LABELS: Readonly<Record<string, string>> = {
  particular: "Particular",
  empresarial: "Empresarial",
  broker: "Broker",
  distribuidor: "Distribuidor",
};

/** Labels for the free-form `extra` attributes of a listing, in display order. */
export const EXTRA_LABELS: Readonly<Record<string, string>> = {
  nombreEmbarcacion: "Nombre de la embarcación",
  propulsion: "Propulsión",
  numeroMotores: "Número de motores",
  velocidadMaxima: "Velocidad máxima",
  velocidadCrucero: "Velocidad crucero",
  tanqueCombustible: "Tanque de combustible",
  tanqueAgua: "Tanque de agua",
  camarotes: "Camarotes",
  categoriaMotor: "Categoría de motor",
  marca: "Marca",
  tipo: "Tipo",
  potencia: "Potencia",
  horasMotor: "Horas de motor",
  nombreArticulo: "Artículo",
  categoriaArticulo: "Categoría de artículo",
};
