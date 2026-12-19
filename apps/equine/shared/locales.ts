/**
 * The languages the site is available in. Every page lives under its language's prefix
 * (`/de/horses`), and `/` redirects to the visitor's language.
 */
export const LOCALES = ["en", "de", "fr", "es", "nl", "it", "pt", "pl", "sv"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Each language's name in that language, for the language menu. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  nl: "Nederlands",
  it: "Italiano",
  pt: "Português",
  pl: "Polski",
  sv: "Svenska",
};

/** Open Graph locale tags (`og:locale`). */
export const OG_LOCALES: Readonly<Record<Locale, string>> = {
  en: "en_GB",
  de: "de_DE",
  fr: "fr_FR",
  es: "es_ES",
  nl: "nl_NL",
  it: "it_IT",
  pt: "pt_PT",
  pl: "pl_PL",
  sv: "sv_SE",
};

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (LOCALES as ReadonlyArray<string>).includes(value);

/** The language at the start of a path (`/de/horses` → `de`), if it is one we have. */
export const localeOfPath = (pathname: string): Locale | undefined => {
  const first = pathname.split("/")[1];
  return isLocale(first) ? first : undefined;
};

/**
 * The best language for an `Accept-Language` header, e.g. `de-CH,de;q=0.9,en;q=0.8` → `de`.
 * Falls back to English.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  const ranked = (acceptLanguage ?? "")
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.slice(2)) : 1, index };
    })
    .filter((entry) => entry.tag && Number.isFinite(entry.q) && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/** The same page in another language: `/de/horses?x=1` → `/fr/horses?x=1`. */
export const switchLocale = (pathAndQuery: string, locale: Locale): string => {
  const [path = "/", query] = pathAndQuery.split(/\?(.*)/s);
  const rest = localeOfPath(path) ? path.split("/").slice(2).join("/") : path.replace(/^\//, "");
  return `/${locale}${rest ? `/${rest}` : ""}${query ? `?${query}` : ""}`;
};
