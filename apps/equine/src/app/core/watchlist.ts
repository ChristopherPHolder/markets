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
import type { WatchEntry, WatchItem, WatchRef } from "../../../shared/buyers";
import { MAX_WATCHLIST } from "../../../shared/limits";
import { Api } from "./api";
import { Auth } from "./auth";

const KEY = "equine.watchlist";

/** What a heart saves with an item: its price in euros and whether it was available. */
export type WatchSnapshot = Pick<WatchEntry, "savedPrice" | "savedStatus">;

export const watchKey = (ref: WatchRef) =>
  `${ref.kind}:${ref.kind === "listing" ? "" : ref.parent}/${ref.slug}`;

const read = (): WatchEntry[] => {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as WatchEntry[]) : [];
  } catch {
    return [];
  }
};

const write = (entries: ReadonlyArray<WatchEntry>) => {
  try {
    if (entries.length) localStorage.setItem(KEY, JSON.stringify(entries));
    else localStorage.removeItem(KEY);
  } catch {
    // Private browsing or full storage: the hearts still work until the page closes.
  }
};

/**
 * The visitor's watchlist. Signed out, it lives in the browser; signed in, in the account,
 * and whatever the browser held is merged into the account when they sign in. It is read
 * once the page has hydrated, so the server's render and the browser's first render match.
 */
@Injectable({ providedIn: "root" })
export class Watchlist {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly entries = signal<ReadonlyArray<WatchEntry>>([]);
  /** Who the entries belong to: an account's slug, or null for the browser's. */
  private owner: string | null | undefined = undefined;
  private readonly keys = computed(() => new Set(this.entries().map(watchKey)));

  /** False until the watchlist has been read. */
  readonly ready = signal(false);
  private markReady!: () => void;
  /** Resolves once the watchlist has been read for the first time. */
  private readonly loaded = new Promise<void>((resolve) => (this.markReady = resolve));
  readonly count = computed(() => this.entries().length);

  constructor() {
    if (!this.browser) return;
    const rendered = signal(false);
    afterNextRender(() => rendered.set(true));
    effect(() => {
      if (!rendered() || !this.auth.ready()) return;
      const slug = this.auth.user()?.slug ?? null;
      untracked(() => void this.load(slug));
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY && this.owner === null) this.entries.set(read());
    };
    window.addEventListener("storage", onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener("storage", onStorage));
  }

  private async load(slug: string | null): Promise<void> {
    if (slug === this.owner) return;
    this.owner = slug;
    if (slug === null) {
      this.entries.set(read());
      this.ready.set(true);
      this.markReady();
      return;
    }
    try {
      const local = read();
      const items = local.length
        ? await this.api.run((c) => c.buyer.mergeWatchlist({ payload: { items: local } }))
        : await this.api.run((c) => c.buyer.watchlist());
      if (local.length) write([]);
      if (this.owner === slug) this.entries.set(items.map(entryOf));
    } catch {
      // The hearts stay empty; the watchlist page will try again.
    }
    this.ready.set(true);
    this.markReady();
  }

  has(ref: WatchRef): boolean {
    return this.keys().has(watchKey(ref));
  }

  /** Saves the item, or takes it off the list if it was on it. */
  async toggle(ref: WatchRef, snapshot: WatchSnapshot): Promise<void> {
    const key = watchKey(ref);
    const before = this.entries();
    const saved = before.some((e) => watchKey(e) === key);
    const next = saved
      ? before.filter((e) => watchKey(e) !== key)
      : [{ ...ref, ...snapshot, savedAt: new Date().toISOString() }, ...before].slice(
          0,
          MAX_WATCHLIST,
        );
    this.entries.set(next);
    if (this.owner === null || this.owner === undefined) {
      write(next);
      return;
    }
    try {
      await this.api.run((c) =>
        saved ? c.buyer.unwatch({ payload: ref }) : c.buyer.watch({ payload: ref }),
      );
    } catch {
      this.entries.set(before);
    }
  }

  /** Takes an item off the list. */
  async remove(ref: WatchRef): Promise<void> {
    const clean: WatchRef = { kind: ref.kind, parent: ref.parent, slug: ref.slug };
    if (this.has(clean)) await this.toggle(clean, { savedPrice: null, savedStatus: null });
  }

  /** Every saved item as it is now, for the watchlist page. */
  async items(): Promise<ReadonlyArray<WatchItem>> {
    await this.loaded;
    if (this.owner) {
      const items = await this.api.run((c) => c.buyer.watchlist());
      this.entries.set(items.map(entryOf));
      return items;
    }
    const entries = this.entries();
    if (!entries.length) return [];
    return this.api.run((c) => c.buyers.watchlist({ payload: { items: [...entries] } }));
  }
}

const entryOf = (item: WatchItem): WatchEntry => ({
  kind: item.kind,
  parent: item.parent,
  slug: item.slug,
  savedPrice: item.savedPrice,
  savedStatus: item.savedStatus,
  savedAt: item.savedAt,
});
