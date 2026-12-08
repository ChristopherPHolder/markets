import { computed, inject, Injectable, linkedSignal } from "@angular/core";
import type {
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SessionUser,
} from "../../../shared/domain";
import { Api } from "./api";
import { apiResource } from "./api-resource";

/**
 * The signed-in user. The session lives in an httpOnly cookie, which the server-side render
 * forwards to the API, so the first paint already knows who is signed in.
 */
@Injectable({ providedIn: "root" })
export class Auth {
  private readonly api = inject(Api);
  private readonly me = apiResource({
    params: () => ({}),
    load: (client) => client.auth.me(),
  });

  /** The user, `null` when signed out. */
  readonly user = linkedSignal<SessionUser | null>(() => this.me.data() ?? null);
  /** False until the session has been checked. */
  readonly ready = computed(() => this.me.hasValue() || this.me.error() !== undefined);

  async login(payload: LoginInput): Promise<SessionUser> {
    const user = await this.api.run((client) => client.auth.login({ payload }));
    this.user.set(user);
    return user;
  }

  async register(payload: RegisterInput): Promise<SessionUser> {
    const user = await this.api.run((client) => client.auth.register({ payload }));
    this.user.set(user);
    return user;
  }

  /** Email a reset link. Succeeds whether or not the email has an account. */
  async forgotPassword(email: string): Promise<void> {
    await this.api.run((client) => client.auth.forgotPassword({ payload: { email } }));
  }

  /** Set a new password from a reset link; this signs in. */
  async resetPassword(payload: ResetPasswordInput): Promise<SessionUser> {
    const user = await this.api.run((client) => client.auth.resetPassword({ payload }));
    this.user.set(user);
    return user;
  }

  async logout(): Promise<void> {
    await this.api.run((client) => client.auth.logout());
    this.user.set(null);
  }

  /** Re-read the session, e.g. after the profile changes. */
  reload(): void {
    this.me.reload();
  }
}

/** The message of an API error (`Unauthorized`, `Conflict`...), or a generic one. */
export function errorMessage(
  error: unknown,
  fallback = "Algo salió mal. Inténtalo de nuevo.",
): string {
  if (typeof error === "object" && error !== null && "_tag" in error && "message" in error) {
    const tag = (error as { _tag: string })._tag;
    if (
      tag === "Unauthorized" ||
      tag === "Conflict" ||
      tag === "NotFound" ||
      tag === "Forbidden" ||
      tag === "InvalidInput"
    ) {
      return String((error as { message: unknown }).message);
    }
  }
  return fallback;
}

/** Only follow same-site paths after login, never `//evil.example` or full URLs. */
export const safeRedirect = (target: string | null | undefined, fallback = "/panel"): string =>
  target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\")
    ? target
    : fallback;
