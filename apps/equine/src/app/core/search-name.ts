import type { Currency } from "../../../shared/currency";
import type { ListingQuery } from "../../../shared/domain";
import { breedName, LEVEL_BANDS } from "../../../shared/vocabulary";
import type { I18n } from "../i18n/i18n";
import { bandQuery } from "./search-query";

/** A saved search's name is at most this long. */
const MAX_NAME = 120;

/**
 * A name for a search, from its filters: "1.35–1.45 m · Holsteiner · under €50,000".
 * The buyer can change it before saving.
 */
export function searchName(i18n: I18n, query: ListingQuery): string {
  const m = i18n.m;
  const s = m.buyer.searches;
  const parts: string[] = [];
  const range = (min: number | undefined, max: number | undefined, show: (n: number) => string) => {
    if (min !== undefined && max !== undefined) {
      parts.push(min === max ? show(min) : `${show(min)}–${show(max)}`);
    } else if (min !== undefined) parts.push(s.from(show(min)));
    else if (max !== undefined) parts.push(s.upTo(show(max)));
  };

  if (query.category !== "transport") {
    const band = LEVEL_BANDS.find((b) => {
      const want = bandQuery(b.slug);
      return (
        query.levelMin === want.levelMin &&
        query.levelMax === want.levelMax &&
        query.ageMax === want.ageMax
      );
    });
    if (band && (query.levelMin ?? query.levelMax ?? query.ageMax) !== undefined) {
      parts.push(m.levelBands[band.slug]);
    } else {
      range(query.levelMin, query.levelMax, (cm) => i18n.jump(cm));
    }
    if (query.breed) parts.push(breedName(query.breed));
    if (query.sex) parts.push(m.sexes[query.sex]);
    if (query.sire) parts.push(s.by(query.sire));
    if (!band || band.slug !== "young") {
      if (query.ageMin !== undefined && query.ageMax !== undefined) {
        parts.push(
          s.age(
            query.ageMin === query.ageMax ? `${query.ageMin}` : `${query.ageMin}–${query.ageMax}`,
          ),
        );
      } else if (query.ageMin !== undefined) parts.push(s.age(s.from(`${query.ageMin}`)));
      else if (query.ageMax !== undefined) parts.push(s.age(s.upTo(`${query.ageMax}`)));
    }
    range(query.heightMin, query.heightMax, (cm) => i18n.height(cm));
    if (query.suitability) parts.push(m.suitabilities[query.suitability]);
    if (query.trait) parts.push(m.traits[query.trait]);
  } else {
    if (query.vehicleType) parts.push(m.vehicleTypes[query.vehicleType]);
    if (query.capacityMin !== undefined) parts.push(m.search.capacityAtLeast(query.capacityMin));
    if (query.living) parts.push(m.living[query.living]);
    if (query.yearMin !== undefined) parts.push(s.from(`${query.yearMin}`));
    if (query.mileageMax !== undefined) parts.push(s.upTo(`${i18n.number(query.mileageMax)} km`));
    if (query.condition) parts.push(m.conditions[query.condition]);
  }
  if (query.country) parts.push(i18n.country(query.country));

  const currency: Currency = query.currency ?? "EUR";
  const price = (n: number) => i18n.price(n, currency);
  if (query.priceMin !== undefined && query.priceMax !== undefined) {
    parts.push(`${price(query.priceMin)}–${price(query.priceMax)}`);
  } else if (query.priceMax !== undefined) parts.push(s.under(price(query.priceMax)));
  else if (query.priceMin !== undefined) parts.push(s.over(price(query.priceMin)));
  if (query.q) parts.unshift(`“${query.q}”`);

  const name = parts.length
    ? parts.join(" · ")
    : m.categoryTitles[query.category === "transport" ? "transport" : "horses"];
  return name.length > MAX_NAME ? `${name.slice(0, MAX_NAME - 1)}…` : name;
}

/** The URL query a saved search keeps: its filters, without paging or sorting. */
export function savedQuery(query: ListingQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query).sort(([a], [b]) => a.localeCompare(b))) {
    if (value === undefined || ["category", "page", "perPage", "sort"].includes(key)) continue;
    params.set(key, String(value));
  }
  return params.toString();
}
