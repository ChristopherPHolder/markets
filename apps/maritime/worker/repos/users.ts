import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type { AccountType, UserProfile } from "../../shared/domain";
import { toBool } from "@markets/platform/db";

export interface UserRow {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly email: string | null;
  readonly passwordHash: string | null;
  readonly accountType: AccountType;
  readonly avatar: string | null;
  readonly description: string | null;
  readonly phone: string | null;
  readonly whatsapp: number;
  readonly facebook: string | null;
  readonly instagram: string | null;
  readonly tiktok: string | null;
  readonly website: string | null;
  readonly featured: number;
  readonly createdAt: string;
}

export const toProfile = (row: UserRow & { readonly listingCount: number }): UserProfile => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  accountType: row.accountType,
  avatar: row.avatar,
  description: row.description,
  socials: {
    facebook: row.facebook,
    instagram: row.instagram,
    tiktok: row.tiktok,
    website: row.website,
  },
  featured: toBool(row.featured),
  whatsapp: toBool(row.whatsapp) && row.phone !== null,
  listingCount: row.listingCount,
  createdAt: row.createdAt,
});

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const withCount = sql.literal(`u.*, (
    SELECT COUNT(*) FROM listings l WHERE l.user_id = u.id AND l.status = 'published'
  ) AS listing_count`);

  const list = Effect.fn("UsersRepo.list")(function* (filter: {
    readonly type?: AccountType | undefined;
    readonly featured?: boolean | undefined;
  }) {
    const clauses = [sql`1 = 1`];
    if (filter.type) clauses.push(sql`u.account_type = ${filter.type}`);
    if (filter.featured !== undefined) clauses.push(sql`u.featured = ${filter.featured ? 1 : 0}`);
    const rows = yield* sql<UserRow & { readonly listingCount: number }>`
      SELECT ${withCount} FROM users u
      WHERE ${sql.and(clauses)}
      ORDER BY u.featured DESC, listing_count DESC, u.name ASC`;
    return rows.map(toProfile);
  });

  const findBySlug = Effect.fn("UsersRepo.findBySlug")(function* (slug: string) {
    const rows = yield* sql<UserRow & { readonly listingCount: number }>`
      SELECT ${withCount} FROM users u WHERE u.slug = ${slug}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toProfile));
  });

  return { list, findBySlug } as const;
});

export class UsersRepo extends Context.Service<UsersRepo, Effect.Success<typeof make>>()(
  "UsersRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
