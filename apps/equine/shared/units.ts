/** How a horse's height is shown: centimetres, or hands as used in the UK, Ireland, the US and Australia. */
export const HEIGHT_UNITS = ["cm", "hh"] as const;
export type HeightUnit = (typeof HEIGHT_UNITS)[number];

export const isHeightUnit = (value: unknown): value is HeightUnit =>
  value === "cm" || value === "hh";

const CM_PER_INCH = 2.54;

/**
 * Hands and inches, as written: 16.2 hh is 16 hands and 2 inches (a hand is 4 inches), not
 * 16.2 hands.
 */
export function cmToHands(cm: number): { hands: number; inches: number } {
  const totalInches = Math.round(cm / CM_PER_INCH);
  return { hands: Math.floor(totalInches / 4), inches: totalInches % 4 };
}

/** `16.2` → 165 cm. The part after the dot is inches (0–3). */
export function handsToCm(value: number): number {
  const hands = Math.floor(value);
  const inches = Math.round((value - hands) * 10);
  return Math.round((hands * 4 + Math.min(inches, 3)) * CM_PER_INCH);
}

/** "165 cm" or "16.1 hh". */
export function formatHeight(cm: number, unit: HeightUnit): string {
  if (unit === "cm") return `${Math.round(cm)} cm`;
  const { hands, inches } = cmToHands(cm);
  return `${hands}.${inches} hh`;
}

/** Countries that measure horses in hands. */
const HANDS_COUNTRIES = new Set(["GB", "IE", "US", "CA", "AU", "NZ", "ZA"]);

export const heightUnitForCountry = (country: string | null | undefined): HeightUnit =>
  HANDS_COUNTRIES.has((country ?? "").toUpperCase()) ? "hh" : "cm";
