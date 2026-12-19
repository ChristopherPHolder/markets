import { type Currency, currencyForCountry, isCurrency } from "./currency";
import { type HeightUnit, heightUnitForCountry, isHeightUnit } from "./units";

/** How a visitor wants prices and heights shown. Kept in a cookie, so server renders match. */
export interface Preferences {
  readonly currency: Currency;
  readonly height: HeightUnit;
}

export const PREFERENCES_COOKIE = "eq_prefs";

/** One year. */
const MAX_AGE = 31_536_000;

/** The defaults for a visitor's country: its currency and its unit for horse heights. */
export const defaultPreferences = (country: string | null | undefined): Preferences => ({
  currency: currencyForCountry(country),
  height: heightUnitForCountry(country),
});

/** `EUR-cm` */
export const serializePreferences = (prefs: Preferences): string =>
  `${prefs.currency}-${prefs.height}`;

/** The preferences in a `Cookie` header (or `document.cookie`), if it has valid ones. */
export function parsePreferences(cookie: string | null | undefined): Preferences | undefined {
  const value = (cookie ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${PREFERENCES_COOKIE}=`))
    ?.slice(PREFERENCES_COOKIE.length + 1);
  const [currency, height] = (value ?? "").split("-");
  return isCurrency(currency) && isHeightUnit(height) ? { currency, height } : undefined;
}

/** A `Set-Cookie` value (or a `document.cookie` assignment) that stores the preferences. */
export const preferencesCookie = (prefs: Preferences): string =>
  `${PREFERENCES_COOKIE}=${serializePreferences(prefs)}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax`;
