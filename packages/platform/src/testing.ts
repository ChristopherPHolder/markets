import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";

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

export interface TestDbOptions {
  /** The app's D1 migrations folder. */
  readonly migrationsDir: string;
  /** Which migration files to apply (default: all). */
  readonly migrations?: (file: string) => boolean;
  /** SQL run after the migrations. */
  readonly fixtures?: string;
  /** R2 buckets to bind, by binding name. */
  readonly r2?: ReadonlyArray<string>;
  /** KV namespaces to bind, by binding name. */
  readonly kv?: ReadonlyArray<string>;
}

/**
 * A local, non-persisted D1 database bound as `DB` (via wrangler's platform proxy) with the
 * migrations applied, optionally followed by fixture SQL. Extra R2 and KV bindings are
 * available on `env`.
 */
export async function createTestDb<E extends { DB: D1Database } = { DB: D1Database }>(
  options: TestDbOptions,
) {
  // A throwaway config with just these bindings. The empty `.dev.vars` sidesteps wrangler
  // failing to detect a missing file under Vitest.
  const dir = mkdtempSync(join(tmpdir(), "markets-test-"));
  writeFileSync(
    join(dir, "wrangler.json"),
    JSON.stringify({
      name: "markets-test",
      compatibility_date: "2026-12-01",
      d1_databases: [{ binding: "DB", database_name: "test", database_id: "test" }],
      r2_buckets: (options.r2 ?? []).map((binding) => ({
        binding,
        bucket_name: `test-${binding.toLowerCase().replace(/_/g, "-")}`,
      })),
      kv_namespaces: (options.kv ?? []).map((binding) => ({ binding, id: binding })),
    }),
  );
  writeFileSync(join(dir, ".dev.vars"), "");
  const proxy = await getPlatformProxy<E>({
    configPath: join(dir, "wrangler.json"),
    persist: false,
  });
  const db = proxy.env.DB;

  const files = readdirSync(options.migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .filter(options.migrations ?? (() => true))
    .sort();
  for (const file of files) {
    const sql = readFileSync(join(options.migrationsDir, file), "utf8");
    await db.batch(statements(sql).map((s) => db.prepare(s)));
  }
  if (options.fixtures) await db.batch(statements(options.fixtures).map((s) => db.prepare(s)));

  return {
    db,
    env: proxy.env,
    dispose: async () => {
      await proxy.dispose();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
