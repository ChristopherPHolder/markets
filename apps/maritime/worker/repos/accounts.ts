import { Context, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import type { AccountType, ProfileInput, ProfileSettings, SessionUser } from "../../shared/domain";
import { slugify } from "@markets/platform/slug";
import { toBool } from "@markets/platform/db";

/** How long a login lasts. */
export const SESSION_DAYS = 30;

/** How long a password reset link works. */
export const RESET_MINUTES = 60;

/** At most one reset email per account in this window, so the form can't flood an inbox. */
export const RESET_COOLDOWN_MINUTES = 2;

interface AccountRow {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly email: string;
  readonly accountType: AccountType;
  readonly avatar: string | null;
  readonly phone: string | null;
  readonly whatsapp: number;
  readonly passwordHash: string | null;
}

const toSessionUser = (row: AccountRow): SessionUser => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  email: row.email,
  accountType: row.accountType,
  avatar: row.avatar,
  phone: row.phone,
  whatsapp: toBool(row.whatsapp),
});

const ACCOUNT_COLUMNS =
  "u.id, u.slug, u.name, u.email, u.account_type, u.avatar, u.phone, u.whatsapp";

export interface NewAccount {
  readonly name: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly accountType: AccountType;
  readonly phone: string | null;
  readonly whatsapp: boolean;
  readonly marketing: boolean;
}

/** Registered users and their login sessions. */
const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const findByEmail = Effect.fn("AccountsRepo.findByEmail")(function* (email: string) {
    const rows = yield* sql<AccountRow>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)}, u.password_hash
      FROM users u WHERE u.email = ${email.trim()}`;
    return Option.fromNullishOr(rows[0]).pipe(
      Option.map((row) => ({ user: toSessionUser(row), passwordHash: row.passwordHash })),
    );
  });

  /** A slug from the name that no other user has ("ana-lopez", then "ana-lopez-2"...). */
  const freeSlug = Effect.fn("AccountsRepo.freeSlug")(function* (name: string) {
    const base = slugify(name);
    const taken = yield* sql<{ slug: string }>`
      SELECT slug FROM users WHERE slug = ${base} OR slug LIKE ${`${base}-%`}`;
    const used = new Set(taken.map((r) => r.slug));
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  });

  const create = Effect.fn("AccountsRepo.create")(function* (account: NewAccount) {
    const id = crypto.randomUUID();
    const slug = yield* freeSlug(account.name);
    yield* sql`
      INSERT INTO users (id, slug, name, email, password_hash, account_type, phone, whatsapp, marketing)
      VALUES (${id}, ${slug}, ${account.name.trim()}, ${account.email.trim()}, ${account.passwordHash},
        ${account.accountType}, ${account.phone}, ${account.whatsapp ? 1 : 0}, ${account.marketing ? 1 : 0})`;
    const rows = yield* sql<AccountRow>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)}, NULL AS password_hash FROM users u WHERE u.id = ${id}`;
    return toSessionUser(rows[0]!);
  });

  const createSession = Effect.fn("AccountsRepo.createSession")(function* (
    id: string,
    userId: string,
  ) {
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
    yield* sql`DELETE FROM sessions WHERE user_id = ${userId} AND expires_at < ${new Date().toISOString()}`;
    yield* sql`INSERT INTO sessions (id, user_id, expires_at) VALUES (${id}, ${userId}, ${expiresAt})`;
  });

  const userForSession = Effect.fn("AccountsRepo.userForSession")(function* (id: string) {
    const rows = yield* sql<AccountRow>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)}, NULL AS password_hash
      FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ${id} AND s.expires_at > ${new Date().toISOString()}`;
    return Option.fromNullishOr(rows[0]).pipe(Option.map(toSessionUser));
  });

  const deleteSession = Effect.fn("AccountsRepo.deleteSession")(function* (id: string) {
    yield* sql`DELETE FROM sessions WHERE id = ${id}`;
  });

  const settings = Effect.fn("AccountsRepo.settings")(function* (userId: string) {
    const rows = yield* sql<{
      name: string;
      email: string;
      accountType: AccountType;
      avatar: string | null;
      description: string | null;
      phone: string | null;
      whatsapp: number;
      marketing: number;
      facebook: string | null;
      instagram: string | null;
      tiktok: string | null;
      website: string | null;
    }>`
      SELECT name, email, account_type, avatar, description, phone, whatsapp, marketing,
        facebook, instagram, tiktok, website
      FROM users WHERE id = ${userId}`;
    const row = rows[0]!;
    return {
      name: row.name,
      email: row.email,
      accountType: row.accountType,
      avatar: row.avatar,
      description: row.description,
      phone: row.phone,
      whatsapp: toBool(row.whatsapp),
      marketing: toBool(row.marketing),
      socials: {
        facebook: row.facebook,
        instagram: row.instagram,
        tiktok: row.tiktok,
        website: row.website,
      },
    } satisfies ProfileSettings;
  });

  const updateProfile = Effect.fn("AccountsRepo.updateProfile")(function* (
    userId: string,
    input: ProfileInput,
  ) {
    const phone = input.phone?.trim() || null;
    yield* sql`
      UPDATE users SET ${sql.update({
        name: input.name.trim(),
        account_type: input.accountType,
        avatar: input.avatar,
        description: input.description?.trim() || null,
        phone,
        whatsapp: input.whatsapp && phone ? 1 : 0,
        marketing: input.marketing ? 1 : 0,
        facebook: input.socials.facebook,
        instagram: input.socials.instagram,
        tiktok: input.socials.tiktok,
        website: input.socials.website,
      })}
      WHERE id = ${userId}`;
    return yield* settings(userId);
  });

  const passwordHash = Effect.fn("AccountsRepo.passwordHash")(function* (userId: string) {
    const rows = yield* sql<{ passwordHash: string | null }>`
      SELECT password_hash FROM users WHERE id = ${userId}`;
    return rows[0]?.passwordHash ?? null;
  });

  /** Sets a new password and signs out every other session. */
  const setPassword = Effect.fn("AccountsRepo.setPassword")(function* (
    userId: string,
    hash: string,
    keepSessionId: string | null,
  ) {
    yield* sql`UPDATE users SET password_hash = ${hash} WHERE id = ${userId}`;
    yield* sql`DELETE FROM sessions WHERE user_id = ${userId} AND id IS NOT ${keepSessionId}`;
    yield* sql`DELETE FROM password_resets WHERE user_id = ${userId}`;
  });

  /** Store a reset token (by hash), unless one was issued moments ago. Returns false then. */
  const createPasswordReset = Effect.fn("AccountsRepo.createPasswordReset")(function* (
    id: string,
    userId: string,
  ) {
    const now = Date.now();
    const recent = yield* sql<{ n: number }>`
      SELECT COUNT(*) AS n FROM password_resets
      WHERE user_id = ${userId}
        AND created_at > ${new Date(now - RESET_COOLDOWN_MINUTES * 60_000).toISOString()}`;
    if ((recent[0]?.n ?? 0) > 0) return false;
    yield* sql`DELETE FROM password_resets WHERE user_id = ${userId}`;
    yield* sql`
      INSERT INTO password_resets (id, user_id, expires_at, created_at)
      VALUES (${id}, ${userId}, ${new Date(now + RESET_MINUTES * 60_000).toISOString()},
        ${new Date(now).toISOString()})`;
    return true;
  });

  /** Use up a reset token: the account it belongs to, if it's still valid. */
  const consumePasswordReset = Effect.fn("AccountsRepo.consumePasswordReset")(function* (
    id: string,
  ) {
    const rows = yield* sql<{ userId: string }>`
      DELETE FROM password_resets
      WHERE id = ${id} AND expires_at > ${new Date().toISOString()}
      RETURNING user_id`;
    return Option.fromNullishOr(rows[0]?.userId);
  });

  /** The account's public user, by id. */
  const sessionUser = Effect.fn("AccountsRepo.sessionUser")(function* (userId: string) {
    const rows = yield* sql<AccountRow>`
      SELECT ${sql.literal(ACCOUNT_COLUMNS)}, NULL AS password_hash FROM users u WHERE u.id = ${userId}`;
    return toSessionUser(rows[0]!);
  });

  return {
    findByEmail,
    createPasswordReset,
    consumePasswordReset,
    sessionUser,
    create,
    createSession,
    userForSession,
    deleteSession,
    settings,
    updateProfile,
    passwordHash,
    setPassword,
  } as const;
});

export class AccountsRepo extends Context.Service<AccountsRepo, Effect.Success<typeof make>>()(
  "AccountsRepo",
  { make },
) {
  static readonly layer = Layer.effect(this, make);
}
