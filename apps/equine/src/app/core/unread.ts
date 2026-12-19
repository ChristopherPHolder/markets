import { isPlatformBrowser } from "@angular/common";
import {
  afterNextRender,
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
  untracked,
} from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";
import type { Unread as Counts } from "../../../shared/buyers";
import { Api } from "./api";
import { Auth } from "./auth";

/**
 * Unread messages for the signed-in user, for the dot on the header's account button and the
 * badges in the account. Read in the browser after hydration, and again on every page change.
 */
@Injectable({ providedIn: "root" })
export class Unread {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly counts = signal<Counts>({ received: 0, sent: 0 });
  readonly received = computed(() => this.counts().received);
  readonly sent = computed(() => this.counts().sent);
  readonly total = computed(() => this.received() + this.sent());

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const rendered = signal(false);
    afterNextRender(() => rendered.set(true));
    effect(() => {
      if (!rendered() || !this.auth.ready()) return;
      const signedIn = this.auth.user() !== null;
      untracked(() => (signedIn ? this.reload() : this.counts.set({ received: 0, sent: 0 })));
    });
    const sub = inject(Router)
      .events.pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        if (rendered() && this.auth.user()) this.reload();
      });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  /** Read the counts again, e.g. after opening a conversation. */
  reload(): void {
    this.api
      .run((c) => c.buyer.unread())
      .then(
        (counts) => this.counts.set(counts),
        () => undefined,
      );
  }
}
