import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vite-plus/test";
import { handleApi } from "./api";
import type { MailEnv } from "@markets/platform/mailer";
import { createTestDb } from "./test/d1";
import { FIXTURES } from "./test/fixtures";

type Sent = EmailMessageBuilder;

let env: Env & MailEnv;
let dispose: () => Promise<void>;
const outbox: Array<Sent> = [];

beforeAll(async () => {
  const db = await createTestDb({ migrations: (f) => !f.startsWith("0002_"), fixtures: FIXTURES });
  const EMAIL = {
    send: async (message: Sent) => {
      outbox.push(message);
      return { messageId: `m${outbox.length}` };
    },
  } as unknown as SendEmail;
  env = {
    DB: db.db,
    MEDIA: db.media,
    EMAIL,
    MAIL_FROM: "no-reply@example.mx",
    CONTACT_EMAIL: "owner@example.mx",
  } as unknown as Env & MailEnv;
  dispose = db.dispose;
});
afterAll(() => dispose());
beforeEach(() => void (outbox.length = 0));

const call = (method: string, path: string, body?: unknown, cookie?: string) =>
  handleApi(
    new Request(`https://example.mx${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...(cookie ? { cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
  );
const sessionFrom = (res: Response) =>
  /mm_session=([^;]*)/.exec(res.headers.get("set-cookie") ?? "")?.[1];
const tokenFrom = (mail: Sent) => /token=([\w-]+)/.exec(mail.text ?? "")?.[1];
const dbFirst = <T>(query: string) => env.DB.prepare(query).first<T>();

describe("password reset", () => {
  const account = {
    name: "Rosa Mar",
    email: "rosa@example.com",
    password: "clave-original-1",
    phone: null,
    whatsapp: false,
    accountType: "particular",
    acceptTerms: true,
    marketing: false,
  };
  let oldSession: string;

  beforeAll(async () => {
    oldSession = sessionFrom(await call("POST", "/api/auth/register", account))!;
  });

  it("emails a single-use link and stores only its hash", async () => {
    const res = await call("POST", "/api/auth/forgot-password", { email: "ROSA@example.com" });
    expect(res.status).toBe(204);
    expect(outbox).toHaveLength(1);
    const mail = outbox[0]!;
    expect(mail.to).toBe("rosa@example.com");
    expect(mail.from).toEqual({ name: "Mexico Marino", email: "no-reply@example.mx" });
    expect(mail.text).toContain("https://example.mx/recuperar-contrasena?token=");
    const token = tokenFrom(mail)!;
    const row = await dbFirst<{ id: string }>("SELECT id FROM password_resets");
    expect(row?.id).toBeTruthy();
    expect(row?.id).not.toBe(token);
  });

  it("answers the same for unknown emails and doesn't flood an inbox", async () => {
    expect(
      (await call("POST", "/api/auth/forgot-password", { email: "nadie@example.com" })).status,
    ).toBe(204);
    // A second request right after the first one is accepted but sends nothing.
    expect(
      (await call("POST", "/api/auth/forgot-password", { email: "rosa@example.com" })).status,
    ).toBe(204);
    expect(outbox).toHaveLength(0);
    expect((await call("POST", "/api/auth/forgot-password", { email: "nope" })).status).toBe(400);
  });

  it("sets the new password, signs out other sessions and signs in", async () => {
    await env.DB.prepare("DELETE FROM password_resets").run();
    await call("POST", "/api/auth/forgot-password", { email: account.email });
    const token = tokenFrom(outbox[0]!)!;

    expect(
      (await call("POST", "/api/auth/reset-password", { token, password: "corta" })).status,
    ).toBe(400);
    const res = await call("POST", "/api/auth/reset-password", {
      token,
      password: "clave-nueva-22",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ email: account.email, name: account.name });
    const newSession = sessionFrom(res);
    expect(newSession).toBeTruthy();

    // The old session is gone; the new one works.
    expect(
      await (await call("GET", "/api/auth/me", undefined, `mm_session=${oldSession}`)).json(),
    ).toBeNull();
    expect(
      await (await call("GET", "/api/auth/me", undefined, `mm_session=${newSession}`)).json(),
    ).toMatchObject({ email: account.email });

    // Only the new password logs in.
    expect(
      (await call("POST", "/api/auth/login", { email: account.email, password: account.password }))
        .status,
    ).toBe(401);
    expect(
      (await call("POST", "/api/auth/login", { email: account.email, password: "clave-nueva-22" }))
        .status,
    ).toBe(200);

    // The link is single use.
    const again = await call("POST", "/api/auth/reset-password", {
      token,
      password: "otra-clave-33",
    });
    expect(again.status).toBe(400);
    expect(((await again.json()) as { message: string }).message).toMatch(
      /no es válido o ya venció/,
    );
  });

  it("rejects expired links", async () => {
    await env.DB.prepare("DELETE FROM password_resets").run();
    await call("POST", "/api/auth/forgot-password", { email: account.email });
    const token = tokenFrom(outbox[0]!)!;
    await env.DB.prepare(
      "UPDATE password_resets SET expires_at = '2000-01-01T00:00:00.000Z'",
    ).run();
    expect(
      (await call("POST", "/api/auth/reset-password", { token, password: "clave-nueva-44" }))
        .status,
    ).toBe(400);
  });
});

describe("notifications", () => {
  const message = {
    name: "Comprador Uno",
    email: "comprador@example.com",
    phone: "+52 999 111 2222",
    message: "Hola, <b>sigue</b> disponible?",
  };

  it("emails the site owner about contact form messages, with reply-to the sender", async () => {
    const res = await call("POST", "/api/contact", { ...message, subject: "Banner publicitario" });
    expect(res.status).toBe(204);
    expect(outbox).toHaveLength(1);
    expect(outbox[0]).toMatchObject({
      to: "owner@example.mx",
      subject: "Contacto: Banner publicitario",
      replyTo: { name: "Comprador Uno", email: "comprador@example.com" },
    });
    expect(outbox[0]!.html).toContain("&lt;b&gt;sigue&lt;/b&gt;");
  });

  it("emails the seller about a buyer's message, when the seller has an email", async () => {
    // Fixture sellers are like imported ones: no email, so only the inbox gets it.
    expect((await call("POST", "/api/listings/sea-ray-1/messages", message)).status).toBe(201);
    expect(outbox).toHaveLength(0);

    await env.DB.prepare("UPDATE users SET email = 'marina@example.com' WHERE id = 'u1'").run();
    expect((await call("POST", "/api/listings/sea-ray-1/messages", message)).status).toBe(201);
    expect(outbox).toHaveLength(1);
    expect(outbox[0]).toMatchObject({
      to: "marina@example.com",
      subject: 'Nuevo mensaje sobre "2020 Sea Ray 250"',
      replyTo: { name: "Comprador Uno", email: "comprador@example.com" },
    });
    expect(outbox[0]!.text).toContain("https://example.mx/clasificado/sea-ray-1");
    expect(outbox[0]!.text).toContain("https://example.mx/panel/mensajes");
  });

  it("still succeeds when sending fails", async () => {
    const failing = {
      ...env,
      EMAIL: { send: async () => Promise.reject(new Error("smtp down")) },
    } as unknown as Env;
    const res = await handleApi(
      new Request("https://example.mx/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...message, subject: null }),
      }),
      failing,
    );
    expect(res.status).toBe(204);
  });
});
