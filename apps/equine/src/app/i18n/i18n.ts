import { DOCUMENT } from "@angular/common";
import { inject, Injectable, InjectionToken, signal } from "@angular/core";
import { type Currency, convert } from "../../../shared/currency";
import { type Locale, DEFAULT_LOCALE } from "../../../shared/locales";
import {
  defaultPreferences,
  type Preferences,
  preferencesCookie,
} from "../../../shared/preferences";
import { formatHeight } from "../../../shared/units";
import type { Messages } from "./messages/en";

/**
 * The page's language, from its URL. It is fixed for the app's lifetime: switching language
 * is a full page load, which also loads that language's messages.
 */
export const LOCALE = new InjectionToken<Locale>("LOCALE", {
  providedIn: "platform",
  factory: () => DEFAULT_LOCALE,
});

/** The messages of `LOCALE`, loaded before the app starts. */
export const MESSAGES = new InjectionToken<Messages>("MESSAGES");

/** The visitor's display preferences, from their cookie (set by the Worker on a first visit). */
export const PREFERENCES = new InjectionToken<Preferences>("PREFERENCES", {
  providedIn: "platform",
  factory: () => defaultPreferences(null),
});

/** BCP 47 tags for number and date formatting. */
const FORMAT_LOCALES: Readonly<Record<Locale, string>> = {
  en: "en-GB",
  de: "de-DE",
  fr: "fr-FR",
  es: "es-ES",
  nl: "nl-NL",
  it: "it-IT",
  pt: "pt-PT",
  pl: "pl-PL",
  sv: "sv-SE",
};

/**
 * The page's language and the visitor's preferences, with formatters for prices, heights,
 * dates and country and language names.
 */
@Injectable({ providedIn: "root" })
export class I18n {
  readonly locale = inject(LOCALE);
  readonly m = inject(MESSAGES);
  private readonly document = inject(DOCUMENT);
  private readonly tag = FORMAT_LOCALES[this.locale];

  private readonly prefs = signal(inject(PREFERENCES));
  readonly preferences = this.prefs.asReadonly();

  private readonly regions = new Intl.DisplayNames(this.tag, { type: "region" });
  private readonly languages = new Intl.DisplayNames(this.tag, { type: "language" });
  private readonly numbers = new Intl.NumberFormat(this.tag);
  private readonly dates = new Intl.DateTimeFormat(this.tag, { dateStyle: "medium" });
  private readonly months = new Intl.DateTimeFormat(this.tag, { month: "long", year: "numeric" });
  private readonly money = new Map<Currency, Intl.NumberFormat>();
  private readonly cents = new Map<Currency, Intl.NumberFormat>();

  constructor() {
    this.document.documentElement.lang = this.locale;
  }

  /** A path in the page's language: `path("horses")` → `/de/horses`. */
  path(...segments: ReadonlyArray<string>): string {
    return ["", this.locale, ...segments].join("/");
  }

  /** "€12,000" in the page's number format. */
  price(amount: number, currency: Currency): string {
    let format = this.money.get(currency);
    if (!format) {
      format = new Intl.NumberFormat(this.tag, {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      });
      this.money.set(currency, format);
    }
    return format.format(amount);
  }

  /** An exact amount, with cents when it has any: "€24.90", "€1,450". For the village. */
  amount(amount: number, currency: Currency = "EUR"): string {
    if (Number.isInteger(amount)) return this.price(amount, currency);
    let format = this.cents.get(currency);
    if (!format) {
      format = new Intl.NumberFormat(this.tag, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      this.cents.set(currency, format);
    }
    return format.format(amount);
  }

  /**
   * The price in the visitor's currency, when it differs from the seller's: "≈ £10,050".
   * Undefined when there is nothing to convert.
   */
  converted(amount: number | null, currency: Currency): string | undefined {
    const target = this.prefs().currency;
    if (amount === null || target === currency) return undefined;
    const value = convert(amount, currency, target);
    // Round to 2–3 significant figures: the rate is only indicative.
    const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(value, 1))) - 2);
    return `≈ ${this.price(Math.round(value / magnitude) * magnitude, target)}`;
  }

  /** A class height: 140 → "1.40 m" ("1,40 m" in German). */
  jump(cm: number): string {
    return this.m.common.metres(
      new Intl.NumberFormat(this.tag, { minimumFractionDigits: 2 }).format(cm / 100),
    );
  }

  height(cm: number): string {
    return formatHeight(cm, this.prefs().height);
  }

  number(value: number): string {
    return this.numbers.format(value);
  }

  date(iso: string): string {
    return this.dates.format(new Date(iso));
  }

  month(iso: string): string {
    return this.months.format(new Date(iso));
  }

  /** "Germany", in the page's language. */
  country(code: string): string {
    try {
      return this.regions.of(code) ?? code;
    } catch {
      return code;
    }
  }

  /** "German", in the page's language. */
  language(code: string): string {
    try {
      return this.languages.of(code) ?? code;
    } catch {
      return code;
    }
  }

  /** Change the display preferences, and keep them for the next visit. */
  setPreferences(changes: Partial<Preferences>): void {
    const next = { ...this.prefs(), ...changes };
    this.prefs.set(next);
    this.document.cookie = preferencesCookie(next);
  }
}

/** The flag emoji of a country: "DE" → 🇩🇪. */
export const flag = (code: string): string =>
  /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(0x1f1a5 + code.charCodeAt(0), 0x1f1a5 + code.charCodeAt(1))
    : "";
