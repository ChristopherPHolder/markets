import { describe, expect, it } from "vite-plus/test";
import { localeOfPath, negotiateLocale, switchLocale } from "./locales";

describe("negotiateLocale", () => {
  it("picks the first language we have, by quality", () => {
    expect(negotiateLocale("de-CH,de;q=0.9,en;q=0.8")).toBe("de");
    expect(negotiateLocale("ja,fr;q=0.5,en;q=0.7")).toBe("en");
    expect(negotiateLocale("pt-BR")).toBe("pt");
  });

  it("keeps the header's order for equal quality", () => {
    expect(negotiateLocale("sv, nl")).toBe("sv");
  });

  it("ignores languages refused with q=0, and falls back to English", () => {
    expect(negotiateLocale("fr;q=0, ja")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
    expect(negotiateLocale("*")).toBe("en");
  });
});

describe("paths", () => {
  it("reads the language from a path", () => {
    expect(localeOfPath("/de/horses")).toBe("de");
    expect(localeOfPath("/de")).toBe("de");
    expect(localeOfPath("/horses")).toBeUndefined();
    expect(localeOfPath("/")).toBeUndefined();
  });

  it("switches a page to another language, keeping the query", () => {
    expect(switchLocale("/de/horses?breed=friesian", "fr")).toBe("/fr/horses?breed=friesian");
    expect(switchLocale("/de", "en")).toBe("/en");
    expect(switchLocale("/horses", "nl")).toBe("/nl/horses");
  });
});
