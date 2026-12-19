import type { Params } from "@angular/router";
import { Option, Schema } from "effect";
import {
  Condition,
  Currency,
  ListingSort,
  ListingType,
  SaleStatus,
  type ListingQuery,
} from "../../../shared/domain";

/**
 * The search page keeps its filters in the URL, with the original site's Spanish parameter
 * names (e.g. `/clasificados?categoria=lancha&ubicacion=Yucatan`). This maps them to the
 * API's `ListingQuery` and back.
 */
const KEYS = {
  q: "q",
  type: "tipo-de-anuncio",
  category: "categoria",
  brand: "marca",
  boatType: "tipo",
  state: "ubicacion",
  condition: "condicion",
  saleStatus: "tipo-de-oferta",
  currency: "divisa",
  seller: "vendedor",
  featured: "destacados",
  priceMin: "precio-min",
  priceMax: "precio-max",
  yearMin: "ano-min",
  yearMax: "ano-max",
  lengthMin: "eslora-min",
  lengthMax: "eslora-max",
  motorType: "tipo-motor",
  hpMin: "potencia-min",
  hpMax: "potencia-max",
  hoursMin: "horas-min",
  hoursMax: "horas-max",
  articleCategory: "categoria-articulo",
  sort: "orden",
  page: "pagina",
  perPage: "por-pagina",
} as const satisfies Record<keyof ListingQuery, string>;

const NUMERIC = new Set<keyof ListingQuery>([
  "priceMin",
  "priceMax",
  "yearMin",
  "yearMax",
  "lengthMin",
  "lengthMax",
  "hpMin",
  "hpMax",
  "hoursMin",
  "hoursMax",
  "page",
  "perPage",
]);

const literal = <S extends Schema.Top>(
  schema: S,
  value: string | undefined,
): S["Type"] | undefined =>
  value === undefined
    ? undefined
    : Option.getOrUndefined(Schema.decodeUnknownOption(schema as never)(value));

const first = (value: unknown): string | undefined => {
  const v = Array.isArray(value) ? value[0] : value;
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
};

/** Read search filters from URL query params. Invalid values are dropped. */
export function queryFromParams(params: Params): ListingQuery {
  const get = (key: keyof ListingQuery) => first(params[KEYS[key]]);
  const num = (key: keyof ListingQuery) => {
    const n = Number(get(key));
    return get(key) !== undefined && Number.isFinite(n) ? n : undefined;
  };
  const query: Record<string, unknown> = {
    q: get("q"),
    type: literal(ListingType, get("type")),
    category: get("category"),
    brand: get("brand"),
    boatType: get("boatType"),
    state: get("state"),
    condition: literal(Condition, get("condition")),
    saleStatus: literal(SaleStatus, get("saleStatus")),
    currency: literal(Currency, get("currency")),
    seller: get("seller"),
    motorType: get("motorType"),
    articleCategory: get("articleCategory"),
    featured: get("featured") === "true" ? "true" : undefined,
    sort: literal(ListingSort, get("sort")),
  };
  for (const key of NUMERIC) query[key] = num(key);
  return Object.fromEntries(
    Object.entries(query).filter(([, v]) => v !== undefined),
  ) as ListingQuery;
}

/** Write search filters as URL query params (omitting empty ones). */
export function paramsFromQuery(query: ListingQuery): Params {
  const params: Params = {};
  for (const [key, name] of Object.entries(KEYS) as Array<[keyof ListingQuery, string]>) {
    const value = query[key];
    if (value !== undefined && value !== "") params[name] = String(value);
  }
  return params;
}

/** Fixed filters for the original site's section URLs. */
export const SECTION_FILTERS: Readonly<Record<string, Partial<ListingQuery>>> = {
  "embarcaciones-venta": { type: "embarcaciones-venta" },
  motores: { type: "motores" },
  "articulos-marinos": { type: "articulos-marinos" },
};
