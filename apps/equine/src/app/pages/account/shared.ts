import { LOCALE_NAMES, LOCALES, type Locale } from "../../../../shared/locales";
import { COUNTRIES } from "../../../../shared/vocabulary";
import { errorTag } from "../../core/auth";
import type { I18n } from "../../i18n/i18n";
import type { Messages } from "../../i18n/messages/en";

/** The list with `value` added, or taken out if it was there. */
export const toggle = <T>(list: ReadonlyArray<T>, value: T): ReadonlyArray<T> =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/** Countries by name in the page's language, for a select. */
export const countryOptions = (i18n: I18n) =>
  COUNTRIES.map((code) => ({ code, name: i18n.country(code) })).sort((a, b) =>
    a.name.localeCompare(b.name, i18n.locale),
  );

/** The site's languages, each in its own name. */
export const LANGUAGE_OPTIONS: ReadonlyArray<{ readonly code: Locale; readonly name: string }> =
  LOCALES.map((code) => ({ code, name: LOCALE_NAMES[code] }));

/** A number field's value: `null` when empty (ngModel gives `null` or `""` for an empty field). */
export const numberOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/** What to tell the seller when a save fails. */
export function saveError(m: Messages, error: unknown): string {
  const tag = errorTag(error);
  if (tag === "NotFound") return m.account.errors.notFound;
  if (tag === "InvalidInput" || tag === "SchemaError" || tag === "ParseError") {
    return m.account.errors.invalid;
  }
  return m.account.errors.generic;
}
