import { join } from "node:path";
import { createTestDb as createPlatformTestDb } from "@markets/platform/testing";
import type { MediaEnv } from "../media";

export { statements } from "@markets/platform/testing";

/**
 * A local, non-persisted D1 database with maritime's migrations applied (optionally followed
 * by fixture SQL), and an R2 bucket bound as `MEDIA`.
 */
export async function createTestDb(
  options: { migrations?: (file: string) => boolean; fixtures?: string } = {},
) {
  const { db, env, dispose } = await createPlatformTestDb<Env & Required<MediaEnv>>({
    migrationsDir: join(import.meta.dirname, "../../migrations"),
    r2: ["MEDIA"],
    ...options,
  });
  return { db, media: env.MEDIA, dispose };
}
