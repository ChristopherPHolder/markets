import type { ListingSummary } from "../../../shared/domain";
import { breedName } from "../../../shared/vocabulary";
import type { I18n } from "../i18n/i18n";

/** "7 years", or "Foal" for a horse born this year. */
export function age(i18n: I18n, birthYear: number, now = new Date()): string {
  const years = now.getUTCFullYear() - birthYear;
  return years <= 0 ? i18n.m.common.foal : i18n.m.common.years(years);
}

/** The short facts under a card's title: breed, sex, age and height, or the condition. */
export function cardFacts(i18n: I18n, listing: ListingSummary): ReadonlyArray<string> {
  const { m } = i18n;
  if (listing.category !== "horses") {
    return listing.condition ? [m.conditions[listing.condition]] : [];
  }
  return [
    listing.breed ? breedName(listing.breed) : null,
    listing.sex ? m.sexes[listing.sex] : null,
    listing.birthYear ? age(i18n, listing.birthYear) : null,
    listing.heightCm ? i18n.height(listing.heightCm) : null,
  ].filter((fact): fact is string => fact !== null);
}

/** "Lüneburg, Niedersachsen, Germany" style place, most specific first. */
export const place = (i18n: I18n, listing: { region: string | null; country: string }) =>
  [listing.region, i18n.country(listing.country)].filter(Boolean).join(", ");
