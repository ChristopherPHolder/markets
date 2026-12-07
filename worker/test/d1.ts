import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";

const MIGRATIONS_DIR = join(import.meta.dirname, "../../migrations");

/** Split a migration file into statements (no semicolons inside our string literals). */
const statements = (sql: string) =>
  sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * A local, non-persisted D1 database (via wrangler's platform proxy) with the migrations
 * applied, optionally followed by fixture SQL.
 */
export async function createTestDb(
  options: { migrations?: (file: string) => boolean; fixtures?: string } = {},
) {
  // A throwaway config with just the D1 binding. The empty `.dev.vars` sidesteps wrangler
  // failing to detect a missing file under Vitest.
  const dir = mkdtempSync(join(tmpdir(), "markets-test-"));
  writeFileSync(
    join(dir, "wrangler.json"),
    JSON.stringify({
      name: "markets-test",
      compatibility_date: "2026-12-01",
      d1_databases: [{ binding: "DB", database_name: "test", database_id: "test" }],
    }),
  );
  writeFileSync(join(dir, ".dev.vars"), "");
  const proxy = await getPlatformProxy<Env>({
    configPath: join(dir, "wrangler.json"),
    persist: false,
  });
  const db = proxy.env.DB;

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .filter(options.migrations ?? (() => true))
    .sort();
  for (const file of files) {
    const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    await db.batch(statements(sql).map((s) => db.prepare(s)));
  }
  if (options.fixtures) await db.batch(statements(options.fixtures).map((s) => db.prepare(s)));

  return {
    db,
    dispose: async () => {
      await proxy.dispose();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
