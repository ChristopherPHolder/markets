/** Currencies a seller can price a listing in, and a visitor can see prices in. */
export const CURRENCIES = [
  "EUR",
  "USD",
  "GBP",
  "CHF",
  "SEK",
  "NOK",
  "DKK",
  "PLN",
  "CZK",
  "AUD",
  "NZD",
  "CAD",
  "MXN",
  "BRL",
  "ZAR",
  "AED",
] as const;
export type Currency = (typeof CURRENCIES)[number];

export const isCurrency = (value: unknown): value is Currency =>
  typeof value === "string" && (CURRENCIES as ReadonlyArray<string>).includes(value);

/**
 * Units of each currency per euro: the European Central Bank's reference rates. AED, which
 * the ECB doesn't publish, follows its fixed peg of 3.6725 per US dollar.
 *
 * Converted prices are only indicative ("≈ €12,000"); listings keep the seller's own price and
 * currency. Search filters and sorting compare `price_eur`, computed with these rates when a
 * listing is saved.
 */
export const RATES_DATE = "2026-12-18";
export const EUR_RATES: Readonly<Record<Currency, number>> = {
  EUR: 1,
  USD: 1.0704,
  GBP: 0.83648,
  CHF: 0.9293,
  SEK: 11.283,
  NOK: 10.7,
  DKK: 7.4756,
  PLN: 4.4383,
  CZK: 24.5,
  AUD: 1.6548,
  NZD: 1.9989,
  CAD: 1.5453,
  MXN: 21.3959,
  BRL: 6.0752,
  ZAR: 18.9676,
  AED: 1.0704 * 3.6725,
};

/** Convert between currencies through the euro. */
export const convert = (amount: number, from: Currency, to: Currency): number =>
  from === to ? amount : (amount / EUR_RATES[from]) * EUR_RATES[to];

export const toEur = (amount: number, from: Currency): number => convert(amount, from, "EUR");

/** The usual currency for a visitor's country (ISO 3166-1 alpha-2), defaulting to the euro. */
export function currencyForCountry(country: string | null | undefined): Currency {
  const code = (country ?? "").toUpperCase();
  const direct: Readonly<Record<string, Currency>> = {
    US: "USD",
    GB: "GBP",
    CH: "CHF",
    LI: "CHF",
    SE: "SEK",
    NO: "NOK",
    DK: "DKK",
    PL: "PLN",
    CZ: "CZK",
    AU: "AUD",
    NZ: "NZD",
    CA: "CAD",
    MX: "MXN",
    BR: "BRL",
    ZA: "ZAR",
    AE: "AED",
  };
  if (direct[code]) return direct[code];
  return EUROZONE.has(code) ? "EUR" : code === "" ? "EUR" : "USD";
}

const EUROZONE = new Set([
  "AT",
  "BE",
  "BG",
  "CY",
  "DE",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PT",
  "SI",
  "SK",
  "AD",
  "MC",
  "SM",
  "VA",
  "ME",
  "XK",
]);
