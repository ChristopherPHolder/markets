import { computed, inject, Injectable, linkedSignal } from "@angular/core";
import type { Account, SignInInput, SignUpInput } from "../../../shared/account";
import { Api } from "./api";
import { apiResource } from "./api-resource";

/**
 * The signed-in seller. The session lives in an httpOnly cookie, which the server render
 * forwards to the API, so the first paint (and the header) already knows who is signed in.
 */
@Injectable({ providedIn: "root" })
export class Auth {
  private readonly api = inject(Api);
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
