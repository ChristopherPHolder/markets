import { isCurrency } from "../../../shared/currency";
import type { ListingQuery } from "../../../shared/domain";
import {
  type Category,
  COLORS,
  CONDITIONS,
  DISCIPLINES,
  isBreed,
  isCountry,
  LEVEL_BANDS,
  type LevelBand,
  LEVELS,
  LIVING,
  SEXES,
  SORTS,
  SUITABILITIES,
  TRAITS,
  VEHICLE_TYPES,
  YOUNG_MAX_AGE,
} from "../../../shared/vocabulary";

/** The search page's URL query parameters, read with `get` (like Angular's `ParamMap`). */
export interface QueryParams {
  get(name: string): string | null;
}

/** Listings per search page. */
export const PER_PAGE = 24;

const oneOf =
  <T extends string>(values: ReadonlyArray<T>) =>
  (value: string | null): T | undefined =>
    value !== null && (values as ReadonlyArray<string>).includes(value) ? (value as T) : undefined;

const positive = (value: string | null): number | undefined => {
  if (value === null || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

const flag = (value: string | null): "true" | undefined => (value === "true" ? "true" : undefined);

/**
 * The search request for a category page and its URL query. Values that aren't valid
 * (a hand-edited URL, an old link) are dropped rather than failing the whole search.
 */
export function parseSearch(category: Category, params: QueryParams): ListingQuery {
  const q = params.get("q")?.trim();
  const sire = params.get("sire")?.trim();
  const breed = params.get("breed");
  const country = params.get("country");
  const currency = params.get("currency");
  const page = positive(params.get("page"));
  const query: Record<string, unknown> = {
    category,
    q: q || undefined,
    breed: isBreed(breed) ? breed : undefined,
    discipline: oneOf(DISCIPLINES)(params.get("discipline")),
    sex: oneOf(SEXES)(params.get("sex")),
    color: oneOf(COLORS)(params.get("color")),
    level: oneOf(LEVELS)(params.get("level")),
    suitability: oneOf(SUITABILITIES)(params.get("suitability")),
    country: isCountry(country) ? country : undefined,
    condition: oneOf(CONDITIONS)(params.get("condition")),
    sire: sire || undefined,
    levelMin: positive(params.get("levelMin")),
    levelMax: positive(params.get("levelMax")),
    trait: oneOf(TRAITS)(params.get("trait")),
    trial: flag(params.get("trial")),
    vehicleType: oneOf(VEHICLE_TYPES)(params.get("vehicleType")),
    capacityMin: positive(params.get("capacityMin")),
    living: oneOf(LIVING)(params.get("living")),
    yearMin: positive(params.get("yearMin")),
    mileageMax: positive(params.get("mileageMax")),
    ageMin: positive(params.get("ageMin")),
    ageMax: positive(params.get("ageMax")),
    heightMin: positive(params.get("heightMin")),
    heightMax: positive(params.get("heightMax")),
    priceMin: positive(params.get("priceMin")),
    priceMax: positive(params.get("priceMax")),
    currency: isCurrency(currency) ? currency : undefined,
    video: flag(params.get("video")),
    xrays: flag(params.get("xrays")),
    sold: flag(params.get("sold")),
    sort: oneOf(SORTS)(params.get("sort")),
    page: page !== undefined && page >= 1 ? Math.floor(page) : undefined,
    perPage: PER_PAGE,
  };
  for (const key of Object.keys(query)) if (query[key] === undefined) delete query[key];
  return query as ListingQuery;
}

/** Whether any filter (beyond the category, sort and page) is set. */
export const hasFilters = (query: ListingQuery): boolean =>
  Object.keys(query).some((key) => !["category", "sort", "page", "perPage"].includes(key));

/** The filters that list a level band's horses: young horses by age, the rest by level jumped. */
export function bandQuery(band: LevelBand): {
  readonly levelMin?: number;
  readonly levelMax?: number;
  readonly ageMax?: number;
} {
  if (band === "young") return { ageMax: YOUNG_MAX_AGE };
  const { min, max } = LEVEL_BANDS.find((b) => b.slug === band)!;
  return { ...(min === null ? {} : { levelMin: min }), ...(max === null ? {} : { levelMax: max }) };
}
