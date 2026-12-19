import { Pipe, type PipeTransform } from "@angular/core";
import type { Currency } from "../../../shared/domain";

const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 });

/** "$1,090,000", or "Solicitar Precio" when there is no price. */
export const formatPrice = (price: number | null | undefined): string =>
  price === null || price === undefined ? "Solicitar Precio" : `$${number.format(price)}`;

/** "$290,000 USD" style, for places without a separate currency chip. */
export const formatPriceWithCurrency = (price: number | null, currency: Currency | null): string =>
  price === null ? "Solicitar Precio" : `${formatPrice(price)}${currency ? ` ${currency}` : ""}`;

export const formatNumber = (value: number): string => number.format(value);

const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

/** "hace 3 años", for "Miembro hace: 3 años". */
export const timeAgo = (iso: string, now = Date.now()): string => {
  const seconds = (new Date(iso).getTime() - now) / 1000;
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return "ahora";
};

const longDate = new Intl.DateTimeFormat("es-MX", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
export const formatDate = (iso: string): string => longDate.format(new Date(iso));

@Pipe({ name: "price" })
export class PricePipe implements PipeTransform {
  transform(price: number | null | undefined): string {
    return formatPrice(price);
  }
}

@Pipe({ name: "timeAgo" })
export class TimeAgoPipe implements PipeTransform {
  transform(iso: string): string {
    return timeAgo(iso);
  }
}

@Pipe({ name: "shortDate" })
export class ShortDatePipe implements PipeTransform {
  transform(iso: string): string {
    return formatDate(iso);
  }
}
