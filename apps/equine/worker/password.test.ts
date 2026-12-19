import type { MailEnv } from "@markets/platform/mailer";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vite-plus/test";
import type { Account } from "../shared/account";
import { handleApi } from "./api";
import { MAX_RESETS_PER_EMAIL, MAX_RESETS_PER_IP } from "./repos/accounts";
import { createTestDb } from "./test/d1";

type Sent = EmailMessageBuilder;

let env: Env & MailEnv;
let dispose: () => Promise<void>;
const outbox: Array<Sent> = [];

beforeAll(async () => {
  const db = await createTestDb();
  // A test Mailer: the EMAIL binding keeps what it is asked to send.
  const EMAIL = {
    send: async (message: Sent) => {
      outbox.push(message);
      return { messageId: `m${outbox.length}` };
    },
  } as unknown as SendEmail;
  env = { DB: db.db, EMAIL, MAIL_FROM: "no-reply@example.com" } as unknown as Env & MailEnv;
  dispose = db.dispose;
});
afterAll(() => dispose());
beforeEach(() => void (outbox.length = 0));

const ORIGIN = "https://example.com";

/** A request to the API, as a page of the site makes it. */
const call = (
  method: string,
  path: string,
  options: { body?: unknown; cookie?: string; ip?: string; origin?: string } = {},
) => {
  const headers = new Headers({ origin: options.origin ?? ORIGIN });
  if (options.cookie) headers.set("cookie", options.cookie);
  if (options.ip) headers.set("cf-connecting-ip", options.ip);
  if (options.body !== undefined) headers.set("content-type", "application/json");
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  return handleApi(new Request(`${ORIGIN}/api${path}`, { method, headers, body }), env);
};

const sessionOf = (res: Response): string => {
  const match = /eq_session=([^;]+)/.exec(res.headers.get("set-cookie") ?? "");
  if (!match) throw new Error("No session cookie");
  return `eq_session=${match[1]}`;
};
const me = async (cookie: string) =>
  (await (await call("GET", "/auth/me", { cookie })).json()) as Account | null;
const tokenFrom = (mail: Sent) => /token=([\w-]+)/.exec(mail.text ?? "")?.[1];

const PASSWORD = "correct horse battery";
let n = 0;
/** A new seller, signed in. */
const signUp = async () => {
  n += 1;
  const email = `reset${n}@example.com`;
  const res = await call("POST", "/auth/sign-up", {
    body: { name: `Reset Stable ${n}`, email, password: PASSWORD },
  });
  expect(res.status).toBe(200);
  return { email, cookie: sessionOf(res) };
};
const signIn = (email: string, password: string) =>
  call("POST", "/auth/sign-in", { body: { email, password } });
const forgot = (email: string, options: { locale?: string; ip?: string } = {}) =>
  call("POST", "/auth/forgot-password", {
    body: { email, locale: options.locale ?? "en" },
    ip: options.ip,
  });
const reset = (token: string, password: string) =>
  call("POST", "/auth/reset-password", { body: { token, password } });

/** Asks for a reset link and returns its token. */
const resetToken = async (email: string) => {
  outbox.length = 0;
  expect((await forgot(email)).status).toBe(204);
  expect(outbox).toHaveLength(1);
  return tokenFrom(outbox[0]!)!;
};

describe("forgot password", () => {
  it("emails a link with the token to the account's address, in the page's language", async () => {
    const { email } = await signUp();
    const res = await forgot(email.toUpperCase(), { locale: "de" });
    expect(res.status).toBe(204);
    expect(outbox).toHaveLength(1);
    const mail = outbox[0]!;
    expect(mail.to).toBe(email);
    expect(mail.from).toEqual({ name: "Equine", email: "no-reply@example.com" });
    expect(mail.subject).toBe("Setze dein Equine-Passwort zurück");
    expect(mail.text).toContain(`${ORIGIN}/de/reset-password?token=`);
    expect(mail.text).toContain("Equine");
    expect(mail.text).toContain("ignoriere diese E-Mail");
    const token = tokenFrom(mail)!;
    expect(token.length).toBeGreaterThan(20);
    expect(mail.html).toContain(`token=${token}`);
    expect(mail.html).toContain('lang="de"');
    // Only the token's hash is stored.
    const row = await env.DB.prepare(
      "SELECT r.id FROM password_resets r JOIN users u ON u.id = r.user_id WHERE u.email = ?",
    )
      .bind(email)
      .first<{ id: string }>();
    expect(row?.id).toBeTruthy();
    expect(row?.id).not.toBe(token);
  });

  it("answers the same for unknown emails, and sends nothing", async () => {
    const res = await forgot("nobody-here@example.com");
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(outbox).toHaveLength(0);
    // Demo sellers can't sign in, so they get no link either.
    const demo = await env.DB.prepare(
      "SELECT email FROM users WHERE demo = 1 AND email IS NOT NULL LIMIT 1",
    ).first<{ email: string }>();
    if (demo) {
      expect((await forgot(demo.email)).status).toBe(204);
      expect(outbox).toHaveLength(0);
    }
  });

  it("refuses an invalid email, a missing language and cross-site requests", async () => {
    expect((await forgot("not-an-email")).status).toBe(400);
    expect(
      (await call("POST", "/auth/forgot-password", { body: { email: "a@example.com" } })).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/auth/forgot-password", {
          body: { email: "a@example.com", locale: "en" },
          origin: "https://evil.example",
        })
      ).status,
    ).toBe(403);
  });
});

describe("rate limits", () => {
  it(`allows ${MAX_RESETS_PER_EMAIL} requests per email an hour, known or not`, async () => {
    const { email } = await signUp();
    for (let i = 0; i < MAX_RESETS_PER_EMAIL; i++) {
      expect((await forgot(email, { ip: `198.51.100.${i}` })).status).toBe(204);
    }
    expect(outbox).toHaveLength(MAX_RESETS_PER_EMAIL);
    const res = await forgot(email, { ip: "198.51.100.99" });
    expect(res.status).toBe(429);
    expect(((await res.json()) as { _tag: string })._tag).toBe("TooManyAttempts");
    expect(outbox).toHaveLength(MAX_RESETS_PER_EMAIL);

    for (let i = 0; i < MAX_RESETS_PER_EMAIL; i++) {
      expect((await forgot("unknown-limit@example.com")).status).toBe(204);
    }
    expect((await forgot("UNKNOWN-limit@example.com")).status).toBe(429);

    // An hour later, it works again.
    await env.DB.prepare(
      "UPDATE password_reset_requests SET created_at = '2000-01-01T00:00:00.000Z' WHERE key = ?",
    )
      .bind(`email:${email}`)
      .run();
    expect((await forgot(email)).status).toBe(204);
  });

  it(`allows ${MAX_RESETS_PER_IP} requests per IP an hour`, async () => {
    const ip = "203.0.113.7";
    for (let i = 0; i < MAX_RESETS_PER_IP; i++) {
      expect((await forgot(`ip-limit-${i}@example.com`, { ip })).status).toBe(204);
    }
    expect((await forgot("ip-limit-last@example.com", { ip })).status).toBe(429);
    // Another address is not affected.
    expect((await forgot("ip-limit-last@example.com", { ip: "203.0.113.8" })).status).toBe(204);
  });
});

describe("reset password", () => {
  it("works once, signs out every session and signs in with a new one", async () => {
    const { email, cookie: first } = await signUp();
    const second = sessionOf(await signIn(email, PASSWORD));
    expect(await me(second)).toMatchObject({ email });
    const token = await resetToken(email);

    // Too short: refused, and the link still works.
    expect((await reset(token, "short")).status).toBe(400);

    const res = await reset(token, "a brand new password");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ email });
    const fresh = sessionOf(res);
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i);

    expect(await me(first)).toBeNull();
    expect(await me(second)).toBeNull();
    expect(await me(fresh)).toMatchObject({ email });

    expect((await signIn(email, PASSWORD)).status).toBe(401);
    expect((await signIn(email, "a brand new password")).status).toBe(200);

    const again = await reset(token, "yet another password");
    expect(again.status).toBe(410);
    expect(((await again.json()) as { _tag: string })._tag).toBe("ResetLinkInvalid");
  });

  it("refuses an expired link", async () => {
    const { email } = await signUp();
    const token = await resetToken(email);
    await env.DB.prepare(
      `UPDATE password_resets SET expires_at = '2000-01-01T00:00:00.000Z'
       WHERE user_id = (SELECT id FROM users WHERE email = ?)`,
    )
      .bind(email)
      .run();
    expect((await reset(token, "a brand new password")).status).toBe(410);
    expect((await signIn(email, PASSWORD)).status).toBe(200);
  });

  it("refuses a made-up token", async () => {
    expect((await reset("not-a-real-token", "a brand new password")).status).toBe(410);
  });

  it("lifts a sign-in lockout", async () => {
    const { email } = await signUp();
    for (let i = 0; i < 5; i++) await signIn(email, "wrong password");
    expect((await signIn(email, PASSWORD)).status).toBe(429);
    const token = await resetToken(email);
    expect((await reset(token, "a brand new password")).status).toBe(200);
    expect((await signIn(email, "a brand new password")).status).toBe(200);
  });
});

describe("change password", () => {
  const change = (cookie: string | undefined, current: string, next: string) =>
    call("PUT", "/account/password", { body: { current, next }, cookie });

  it("needs a session", async () => {
    expect((await change(undefined, PASSWORD, "a brand new password")).status).toBe(401);
  });

  it("needs the right current password", async () => {
    const { email, cookie } = await signUp();
    const res = await change(cookie, "not my password", "a brand new password");
    expect(res.status).toBe(400);
    expect(((await res.json()) as { _tag: string })._tag).toBe("WrongPassword");
    expect((await change(cookie, PASSWORD, "short")).status).toBe(400);
    expect((await signIn(email, PASSWORD)).status).toBe(200);
  });

  it("signs out other sessions and keeps this one", async () => {
    const { email, cookie } = await signUp();
    const other = sessionOf(await signIn(email, PASSWORD));
    expect((await change(cookie, PASSWORD, "a brand new password")).status).toBe(204);
    expect(await me(cookie)).toMatchObject({ email });
    expect(await me(other)).toBeNull();
    expect((await signIn(email, PASSWORD)).status).toBe(401);
    expect((await signIn(email, "a brand new password")).status).toBe(200);
  });

  it("locks out after too many wrong current passwords", async () => {
    const { cookie } = await signUp();
    for (let i = 0; i < 5; i++) {
      expect((await change(cookie, "wrong", "a brand new password")).status).toBe(400);
    }
    expect((await change(cookie, PASSWORD, "a brand new password")).status).toBe(429);
  });
});

describe("without email configured", () => {
  it("still answers, and sends nothing", async () => {
    const { email } = await signUp();
    const bare = { DB: env.DB } as unknown as Env;
    const res = await handleApi(
      new Request(`${ORIGIN}/api/auth/forgot-password`, {
        method: "POST",
        headers: { origin: ORIGIN, "content-type": "application/json" },
        body: JSON.stringify({ email, locale: "en" }),
      }),
      bare,
    );
    expect(res.status).toBe(204);
    expect(outbox).toHaveLength(0);
  });
});
