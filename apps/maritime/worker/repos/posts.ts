import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type { Post, PostSummary } from "../../shared/domain";
import { parseJson } from "@markets/platform/db";

interface PostRow {
  readonly slug: string;
  readonly title: string;
  readonly author: string;
  readonly publishedAt: string;
  readonly excerpt: string;
  readonly contentHtml: string;
  readonly image: string | null;
  readonly categories: string;
  readonly tags: string;
}

const toSummary = (row: PostRow): PostSummary => ({
  slug: row.slug,
  title: row.title,
  author: row.author,
  publishedAt: row.publishedAt,
  excerpt: row.excerpt,
  image: row.image,
  categories: parseJson<string[]>(row.categories, []),
  tags: parseJson<string[]>(row.tags, []),
});

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const list = Effect.fn("PostsRepo.list")(function* (filter: {
    readonly category?: string | undefined;
    readonly tag?: string | undefined;
  }) {
    const clauses = [sql`1 = 1`];
    if (filter.category) {
      clauses.push(
        sql`EXISTS (SELECT 1 FROM json_each(p.categories) WHERE lower(value) = lower(${filter.category}))`,
      );
    }
    if (filter.tag) {
      clauses.push(
        sql`EXISTS (SELECT 1 FROM json_each(p.tags) WHERE lower(value) = lower(${filter.tag}))`,
      );
    }
    const rows = yield* sql<PostRow>`
      SELECT p.* FROM posts p WHERE ${sql.and(clauses)} ORDER BY p.published_at DESC`;
    return rows.map(toSummary);
  });

  const findBySlug = Effect.fn("PostsRepo.findBySlug")(function* (slug: string) {
    const rows = yield* sql<PostRow>`SELECT * FROM posts WHERE slug = ${slug}`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((row): Post => ({ ...toSummary(row), contentHtml: row.contentHtml })),
    );
  });

  return { list, findBySlug } as const;
});

export class PostsRepo extends Context.Service<PostsRepo, Effect.Success<typeof make>>()(
  "PostsRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
