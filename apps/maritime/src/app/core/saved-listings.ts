import { isPlatformBrowser } from "@angular/common";
import {
  ApplicationRef,
  computed,
  DestroyRef,
  inject,
  Injectable,
  linkedSignal,
  PLATFORM_ID,
  signal,
  type Signal,
} from "@angular/core";
import type { ListingSpecs } from "../../../shared/domain";
import { apiResource } from "./api-resource";

/**
 * A list of listing slugs kept in localStorage, so it works without an account.
 *
 * SSR-safe: the server never touches storage and renders the empty list. The browser reads
 * storage only once the app is stable (after hydration), so the first client render matches
 * the server HTML. Other tabs' changes arrive through the `storage` event.
 */
export abstract class SavedListings {
  /** Most slugs kept; adding past it is refused (see `add`). */
  abstract readonly max: number;
  protected abstract readonly key: string;
  /** Whether new slugs go first (newest first) or last (in the order they were added). */
  protected readonly newestFirst: boolean = true;

  private readonly state = signal<ReadonlyArray<string>>([]);
  private readonly isLoaded = signal(false);

  /** Slugs, in display order (see `newestFirst`). */
  readonly slugs: Signal<ReadonlyArray<string>> = this.state.asReadonly();
  readonly count = computed(() => this.state().length);
  readonly full = computed(() => this.state().length >= this.max);
  /** False on the server and until the browser has read storage. */
  readonly loaded = this.isLoaded.asReadonly();

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === this.key) this.state.set(this.read());
    };
    window.addEventListener("storage", onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener("storage", onStorage));
    void inject(ApplicationRef)
      .whenStable()
      .then(() => {
        this.state.set(this.read());
        this.isLoaded.set(true);
      });
  }

  has(slug: string): boolean {
    return this.state().includes(slug);
  }

  /** Adds the slug; returns false when the list is full. */
  add(slug: string): boolean {
    if (this.has(slug)) return true;
    if (this.full()) return false;
    this.write(this.newestFirst ? [slug, ...this.state()] : [...this.state(), slug]);
    return true;
  }

  remove(slug: string): void {
    if (this.has(slug)) this.write(this.state().filter((s) => s !== slug));
  }

  /** Adds or removes the slug; returns false when it couldn't be added because the list is full. */
  toggle(slug: string): boolean {
    if (this.has(slug)) {
      this.remove(slug);
      return true;
    }
    return this.add(slug);
  }

  clear(): void {
    this.write([]);
  }

  private read(): ReadonlyArray<string> {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(this.key) ?? "[]");
      if (!Array.isArray(parsed)) return [];
      const slugs = parsed.filter((s): s is string => typeof s === "string" && s.length > 0);
      return [...new Set(slugs)].slice(0, this.max);
    } catch {
      return [];
    }
  }

  private write(slugs: ReadonlyArray<string>): void {
    this.state.set(slugs);
    try {
      localStorage.setItem(this.key, JSON.stringify(slugs));
    } catch {
      // Storage full or blocked (private mode): keep the in-memory list for this visit.
    }
  }
}

/** Saved ("Favoritos") listings. Capped at what `/api/listings/by-slugs` returns. */
@Injectable({ providedIn: "root" })
export class Favorites extends SavedListings {
  readonly max = 48;
  protected readonly key = "mm.favorites";
}

/** Listings picked for `/comparar`, at most four side by side. */
@Injectable({ providedIn: "root" })
export class Compare extends SavedListings {
  readonly max = 4;
  protected readonly key = "mm.compare";
  /** Columns appear left to right in the order they were picked. */
  protected override readonly newestFirst = false;

  private readonly noticeState = signal<string | null>(null);
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;
  /** A short message for the user, e.g. when the list is full. */
  readonly notice = this.noticeState.asReadonly();

  override toggle(slug: string): boolean {
    const ok = super.toggle(slug);
    if (!ok) {
      this.notify(
        `Solo puedes comparar hasta ${this.max} publicaciones. Quita una para agregar otra.`,
      );
    }
    return ok;
  }

  dismissNotice(): void {
    clearTimeout(this.noticeTimer);
    this.noticeState.set(null);
  }

  private notify(message: string): void {
    clearTimeout(this.noticeTimer);
    this.noticeState.set(message);
    this.noticeTimer = setTimeout(() => this.noticeState.set(null), 5000);
  }
}

/**
 * Loads the listings saved in `store` (call in an injection context). Removing a slug only
 * filters what is shown; the API is called again only when a slug is added.
 */
export function savedListingsResource(store: SavedListings) {
  const requested = linkedSignal<
    ReadonlyArray<string> | undefined,
    ReadonlyArray<string> | undefined
  >({
    source: () => (store.loaded() ? store.slugs() : undefined),
    computation: (slugs, previous) => {
      const last = previous?.value;
      return slugs && last && slugs.every((s) => last.includes(s)) ? last : slugs;
    },
  });
  const resource = apiResource({
    params: () => {
      const slugs = requested();
      return slugs?.length ? slugs.join(",") : undefined;
    },
    load: (client, slugs) => client.listings.bySlugs({ query: { slugs } }),
  });
  /** The saved listings that still exist, in the store's order. */
  const items: Signal<ReadonlyArray<ListingSpecs>> = computed(() => {
    const bySlug = new Map((resource.data() ?? []).map((l) => [l.slug, l]));
    return store.slugs().flatMap((slug) => bySlug.get(slug) ?? []);
  });
  const loading = computed(() => !store.loaded() || resource.isLoading());
  const failed = computed(() => resource.status() === "error");
  return { items, loading, failed, reload: () => resource.reload() };
}
