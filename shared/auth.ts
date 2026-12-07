import { Context } from "effect";
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api";
import { type SessionUser, Unauthorized } from "./domain";

/** The httpOnly cookie holding the session token. */
export const sessionCookie = HttpApiSecurity.apiKey({ key: "mm_session", in: "cookie" });

/** The signed-in user, provided to handlers of endpoints that use `Authentication`. */
export class CurrentUser extends Context.Service<CurrentUser, SessionUser>()("CurrentUser") {}

/** Requires a valid session cookie; fails with 401 otherwise. */
export class Authentication extends HttpApiMiddleware.Service<
  Authentication,
  { provides: CurrentUser }
>()("Authentication", { error: Unauthorized, security: { session: sessionCookie } }) {}
