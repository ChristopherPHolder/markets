import { Effect, Layer, Option, Redacted } from "effect";
import { HttpServerRequest } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { MarketsApi } from "../../shared/api";
import { Authentication, CurrentUser, sessionCookie } from "../../shared/auth";
import { Conflict, InvalidInput, Unauthorized } from "../../shared/domain";
import { passwordResetEmail } from "../emails";
import { Mailer, requestOrigin } from "@markets/platform/mailer";
import { AccountsRepo, SESSION_DAYS } from "../repos/accounts";
import { hashPassword, newSessionToken, sessionId, verifyPassword } from "@markets/platform/crypto";

const cookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: true,
} as const;

/** Spread out login attempts a little: a wrong password takes as long as a right one. */
const DUMMY_HASH =
  "pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

const promise = <A>(f: () => Promise<A>) => Effect.promise(f);

/** The session token from the request cookie, if any. */
const currentToken = Effect.map(
  HttpServerRequest.HttpServerRequest,
  (request) => request.cookies[sessionCookie.key],
);

export const AuthLive = HttpApiBuilder.group(MarketsApi, "auth", (handlers) =>
  Effect.gen(function* () {
    const accounts = yield* AccountsRepo;
    const mailer = yield* Mailer;

    const startSession = Effect.fn("auth.startSession")(function* (userId: string) {
      const token = newSessionToken();
      yield* accounts.createSession(yield* promise(() => sessionId(token)), userId);
      yield* HttpApiBuilder.securitySetCookie(sessionCookie, token, {
        ...cookieOptions,
        maxAge: `${SESSION_DAYS} days`,
      });
    });

    return handlers
      .handle("register", ({ payload }) =>
        Effect.gen(function* () {
          const existing = yield* accounts.findByEmail(payload.email);
          if (Option.isSome(existing)) {
            return yield* Effect.fail(
              new Conflict({ message: "Ya existe una cuenta con ese correo electrónico." }),
            );
          }
          const user = yield* accounts.create({
            name: payload.name,
            email: payload.email,
            passwordHash: yield* promise(() => hashPassword(payload.password)),
            accountType: payload.accountType,
            phone: payload.phone?.trim() || null,
            whatsapp: payload.whatsapp && Boolean(payload.phone?.trim()),
            marketing: payload.marketing,
          });
          yield* startSession(user.id);
          return user;
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("login", ({ payload }) =>
        Effect.gen(function* () {
          const found = yield* accounts.findByEmail(payload.email);
          const hash = Option.match(found, {
            onNone: () => DUMMY_HASH,
            onSome: (a) => a.passwordHash ?? DUMMY_HASH,
          });
          const valid = yield* promise(() => verifyPassword(payload.password, hash));
          if (!valid || Option.isNone(found) || !found.value.passwordHash) {
            return yield* Effect.fail(
              new Unauthorized({ message: "Correo electrónico o contraseña incorrectos." }),
            );
          }
          yield* startSession(found.value.user.id);
          return found.value.user;
        }).pipe(Effect.catchTag("SqlError", Effect.die)),
      )
      .handle("logout", () =>
        Effect.gen(function* () {
          const token = yield* currentToken;
          if (token) yield* accounts.deleteSession(yield* promise(() => sessionId(token)));
          yield* HttpApiBuilder.securitySetCookie(sessionCookie, "", {
            ...cookieOptions,
            maxAge: 0,
          });
        }).pipe(Effect.orDie),
      )
      .handle("forgotPassword", ({ payload }) =>
        Effect.gen(function* () {
          const found = yield* accounts.findByEmail(payload.email);
          // Imported sellers have no email or password yet; there is nothing to reset.
          if (Option.isNone(found) || !found.value.user.email) return;
          const { user } = found.value;
          const token = newSessionToken();
          const issued = yield* accounts.createPasswordReset(
            yield* promise(() => sessionId(token)),
            user.id,
          );
          if (!issued) return;
          const link = `${yield* requestOrigin}/recuperar-contrasena?token=${encodeURIComponent(token)}`;
          yield* mailer.send(passwordResetEmail({ name: user.name, email: user.email }, link));
        }).pipe(Effect.orDie),
      )
      .handle("resetPassword", ({ payload }) =>
        Effect.gen(function* () {
          const userId = yield* accounts
            .consumePasswordReset(yield* promise(() => sessionId(payload.token)))
            .pipe(Effect.orDie);
          if (Option.isNone(userId)) {
            return yield* Effect.fail(
              new InvalidInput({
                message: "El enlace para restablecer tu contraseña no es válido o ya venció.",
              }),
            );
          }
          const hash = yield* promise(() => hashPassword(payload.password));
          // Signs out every session, wherever it is, then signs in here.
          yield* accounts.setPassword(userId.value, hash, null).pipe(Effect.orDie);
          yield* startSession(userId.value).pipe(Effect.orDie);
          return yield* accounts.sessionUser(userId.value).pipe(Effect.orDie);
        }),
      )
      .handle("me", () =>
        Effect.gen(function* () {
          const token = yield* currentToken;
          if (!token) return null;
          const user = yield* accounts.userForSession(yield* promise(() => sessionId(token)));
          return Option.getOrNull(user);
        }).pipe(Effect.orDie),
      );
  }),
);

/** Resolves the session cookie to the signed-in user for endpoints behind `Authentication`. */
export const AuthenticationLive = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const accounts = yield* AccountsRepo;
    const unauthorized = new Unauthorized({ message: "Inicia sesión para continuar." });
    return {
      session: (httpEffect, { credential }) =>
        Effect.gen(function* () {
          const token = Redacted.value(credential);
          if (!token) return yield* Effect.fail(unauthorized);
          const user = yield* accounts
            .userForSession(yield* promise(() => sessionId(token)))
            .pipe(Effect.orDie);
          if (Option.isNone(user)) return yield* Effect.fail(unauthorized);
          return yield* Effect.provideService(httpEffect, CurrentUser, user.value);
        }),
    };
  }),
);
