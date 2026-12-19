import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import type { MediaEnv } from "../media";

const MIGRATIONS_DIR = join(import.meta.dirname, "../../migrations");

/** Split SQL into statements, respecting quoted strings and `--` comments. */
export const statements = (sql: string): string[] => {
  const out: string[] = [];
  let current = "";
  let inString = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i]!;
    if (inString) {
      current += ch;
      if (ch === "'") {
        if (sql[i + 1] === "'") current += sql[++i];
        else inString = false;
      }
    } else if (ch === "'") {
      inString = true;
      current += ch;
    } else if (ch === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
    } else if (ch === ";") {
      if (current.trim()) out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
};

/**
 * A local, non-persisted D1 database (via wrangler's platform proxy) with the migrations
 * applied, optionally followed by fixture SQL.
 */
export async function createTestDb(
  options: { migrations?: (file: string) => boolean; fixtures?: string } = {},
) {
  // A throwaway config with just the D1 and R2 bindings. The empty `.dev.vars` sidesteps wrangler
  // failing to detect a missing file under Vitest.
  const dir = mkdtempSync(join(tmpdir(), "markets-test-"));
  writeFileSync(
    join(dir, "wrangler.json"),
    JSON.stringify({
      name: "markets-test",
      compatibility_date: "2026-12-01",
      d1_databases: [{ binding: "DB", database_name: "test", database_id: "test" }],
      r2_buckets: [{ binding: "MEDIA", bucket_name: "test-media" }],
    }),
  );
  writeFileSync(join(dir, ".dev.vars"), "");
  const proxy = await getPlatformProxy<Env & Required<MediaEnv>>({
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
    media: proxy.env.MEDIA,
    dispose: async () => {
      await proxy.dispose();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
