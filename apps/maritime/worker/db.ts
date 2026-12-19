import { D1Client } from "@effect/sql-d1";
import { String } from "effect";

/** SQL client for the D1 database. Columns are snake_case in SQL and camelCase in results. */
export const DatabaseLive = (db: D1Database) =>
  D1Client.layer({
    db,
    transformResultNames: String.snakeToCamel,
    transformQueryNames: String.camelToSnake,
  });

/** Parse a JSON column, falling back when it is empty or malformed. */
export const parseJson = <A>(value: unknown, fallback: A): A => {
  if (typeof value !== "string" || value === "") return fallback;
  try {
    return JSON.parse(value) as A;
  } catch {
    return fallback;
  }
};

export const toBool = (value: unknown): boolean => value === 1 || value === true || value === "1";
