import { computed, inject, Injectable, linkedSignal } from "@angular/core";
import type {
  Account,
  ChangePasswordInput,
  ResetPasswordInput,
  SignInInput,
  SignUpInput,
} from "../../../shared/account";
import { I18n } from "../i18n/i18n";
import { Api } from "./api";
import { apiResource } from "./api-resource";

/**
 * The signed-in seller. The session lives in an httpOnly cookie, which the server render
 * forwards to the API, so the first paint (and the header) already knows who is signed in.
 */
@Injectable({ providedIn: "root" })
export class Auth {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  private readonly me = apiResource({
    params: () => ({}),
    load: (client) => client.auth.me(),
  });

  /** The seller, `null` when signed out. */
  readonly user = linkedSignal<Account | null>(() => this.me.data() ?? null);
  /** False until the session has been checked. */
  readonly ready = computed(() => this.me.hasValue() || this.me.error() !== undefined);

  async signIn(payload: SignInInput): Promise<Account> {
    const user = await this.api.run((client) => client.auth.signIn({ payload }));
    this.user.set(user);
    return user;
  }

  async signUp(payload: SignUpInput): Promise<Account> {
    const user = await this.api.run((client) => client.auth.signUp({ payload }));
    this.user.set(user);
    return user;
  }

  async signOut(): Promise<void> {
    await this.api.run((client) => client.auth.signOut());
    this.user.set(null);
  }

  /** Asks for a reset link, emailed in the page's language. Answers the same for any email. */
  async forgotPassword(email: string): Promise<void> {
    const locale = this.i18n.locale;
    await this.api.run((client) => client.auth.forgotPassword({ payload: { email, locale } }));
  }

  /** Sets a new password from a reset link, and signs in. */
  async resetPassword(payload: ResetPasswordInput): Promise<Account> {
    const user = await this.api.run((client) => client.auth.resetPassword({ payload }));
    this.user.set(user);
    return user;
  }

  /** Changes the password; other sessions are signed out, this one stays. */
  async changePassword(payload: ChangePasswordInput): Promise<void> {
    await this.api.run((client) => client.account.changePassword({ payload }));
  }

  /** Re-read the session, e.g. after the store's name changes. */
  reload(): void {
    this.me.reload();
  }
}

/** The tag of an API error (`Unauthorized`, `Conflict`, `NotFound`…), if it is one. */
export function errorTag(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "_tag" in error
    ? String((error as { _tag: unknown })._tag)
    : undefined;
}

/** Only follow same-site paths after sign-in, never `//evil.example` or full URLs. */
export const safeRedirect = (target: string | null | undefined, fallback: string): string =>
  target && target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/\\")
    ? target
    : fallback;
