import { describe, expect, it } from "vite-plus/test";
import { convert } from "./currency";
import { parsePreferences, serializePreferences } from "./preferences";
import { cmToHands, formatHeight, handsToCm } from "./units";

describe("heights", () => {
  it("writes hands as hands.inches", () => {
    expect(cmToHands(165)).toEqual({ hands: 16, inches: 1 });
    expect(formatHeight(168, "hh")).toBe("16.2 hh");
    expect(formatHeight(165.4, "cm")).toBe("165 cm");
  });

  it("reads hands back to centimetres", () => {
    expect(handsToCm(16.2)).toBe(168);
    expect(handsToCm(14)).toBe(142);
  });
});

describe("currencies", () => {
  it("converts through the euro", () => {
    expect(convert(100, "EUR", "EUR")).toBe(100);
    expect(convert(convert(100, "GBP", "SEK"), "SEK", "GBP")).toBeCloseTo(100, 6);
  });
});

describe("preferences cookie", () => {
  it("round-trips, and ignores anything invalid", () => {
    const cookie = `a=1; eq_prefs=${serializePreferences({ currency: "GBP", height: "hh" })}; b=2`;
    expect(parsePreferences(cookie)).toEqual({ currency: "GBP", height: "hh" });
    expect(parsePreferences("eq_prefs=XXX-cm")).toBeUndefined();
    expect(parsePreferences("")).toBeUndefined();
  });
});
