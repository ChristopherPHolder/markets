import type { Locale } from "../../../shared/locales";
import type { Messages } from "./messages/en";

/** Each language's messages in its own chunk, so a page only downloads its language. */
const LOADERS: Readonly<Record<Locale, () => Promise<Messages>>> = {
  en: () => import("./messages/en").then((m) => m.en),
  de: () => import("./messages/de").then((m) => m.de),
  fr: () => import("./messages/fr").then((m) => m.fr),
  es: () => import("./messages/es").then((m) => m.es),
  nl: () => import("./messages/nl").then((m) => m.nl),
  it: () => import("./messages/it").then((m) => m.it),
  pt: () => import("./messages/pt").then((m) => m.pt),
  pl: () => import("./messages/pl").then((m) => m.pl),
  sv: () => import("./messages/sv").then((m) => m.sv),
};

export const loadMessages = (locale: Locale): Promise<Messages> => LOADERS[locale]();
