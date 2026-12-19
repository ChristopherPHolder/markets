import type { ListingSummary } from "../../../shared/domain";
import { breedName } from "../../../shared/vocabulary";
import type { I18n } from "../i18n/i18n";

/** "7 years", or "Foal" for a horse born this year. */
export function age(i18n: I18n, birthYear: number, now = new Date()): string {
  const years = now.getUTCFullYear() - birthYear;
  return years <= 0 ? i18n.m.common.foal : i18n.m.common.years(years);
}

/**
 * The short facts under a card's title: a horse's breed, sex, age and height; a vehicle's
 * type, year, mileage, how many horses it carries and its living.
 */
export function cardFacts(i18n: I18n, listing: ListingSummary): ReadonlyArray<string> {
  const { m } = i18n;
  if (listing.category !== "horses") {
    return [
      listing.vehicleType ? m.vehicleType[listing.vehicleType] : null,
      listing.vehicleYear ? String(listing.vehicleYear) : null,
      listing.mileageKm === null ? null : m.common.km(i18n.number(listing.mileageKm)),
      listing.horseCapacity ? m.common.horses(listing.horseCapacity) : null,
      listing.living && listing.living !== "none" ? m.living[listing.living] : null,
      !listing.vehicleType && listing.condition ? m.conditions[listing.condition] : null,
    ].filter((fact): fact is string => fact !== null);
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

/** "Cornet Obolensky × Casall": a jumper's sire and dam sire, the way the trade writes them. */
export function sireLine(listing: {
  readonly sire: string | null;
  readonly damSire: string | null;
}): string | null {
  if (!listing.sire) return null;
  return listing.damSire ? `${listing.sire} × ${listing.damSire}` : listing.sire;
}
