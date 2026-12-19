import { join } from "node:path";
import { createTestDb as createPlatformTestDb } from "@markets/platform/testing";

/** A local, non-persisted D1 database with every migration applied, demo data included. */
export async function createTestDb() {
  const { db, dispose } = await createPlatformTestDb({
    migrationsDir: join(import.meta.dirname, "../../migrations"),
  });
  return { db, dispose };
}
