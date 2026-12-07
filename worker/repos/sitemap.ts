import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";

export interface SitemapEntry {
  readonly slug: string;
  readonly lastmod: string | null;
}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  /** Every public page backed by data: published listings, sellers with listings and posts. */
  const entries = Effect.fn("SitemapRepo.entries")(function* () {
    const [listings, sellers, posts] = yield* Effect.all(
      [
        sql<SitemapEntry>`
          SELECT slug, COALESCE(updated_at, created_at) AS lastmod FROM listings
          WHERE status = 'published' ORDER BY created_at DESC, id DESC`,
        sql<SitemapEntry>`
          SELECT u.slug, MAX(COALESCE(l.updated_at, l.created_at)) AS lastmod
          FROM users u JOIN listings l ON l.user_id = u.id AND l.status = 'published'
          GROUP BY u.id ORDER BY u.slug`,
        sql<SitemapEntry>`
          SELECT slug, published_at AS lastmod FROM posts ORDER BY published_at DESC`,
      ],
      { concurrency: "unbounded" },
    );
    return { listings, sellers, posts };
  });

  return { entries } as const;
});

export class SitemapRepo extends Context.Service<SitemapRepo, Effect.Success<typeof make>>()(
  "SitemapRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
