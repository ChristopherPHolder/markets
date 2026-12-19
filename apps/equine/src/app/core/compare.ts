import { isPlatformBrowser } from "@angular/common";
import {
  afterNextRender,
  computed,
  DestroyRef,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from "@angular/core";
import { MAX_COMPARE } from "../../../shared/buyers";

const KEY = "equine.compare";

/** A horse picked for the compare page, with what its tray needs. */
export interface ComparePick {
  readonly id: number;
  readonly title: string;
  readonly image: string | null;
}

const read = (): ComparePick[] => {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ComparePick[]).slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
};

const write = (picks: ReadonlyArray<ComparePick>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(picks));
  } catch {
    // Private browsing: the tray still works until the page closes.
  }
};

/**
 * The horses picked for comparing, up to four, kept in the browser. Read once the page has
 * hydrated, like the bag, and shared across tabs.
 */
@Injectable({ providedIn: "root" })
export class Compare {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly state = signal<ReadonlyArray<ComparePick>>([]);
  readonly picks = this.state.asReadonly();
  readonly count = computed(() => this.state().length);
  readonly full = computed(() => this.state().length >= MAX_COMPARE);
  private readonly ids = computed(() => new Set(this.state().map((p) => p.id)));
  /** Set when a horse couldn't be added because four are picked already. */
  readonly refused = signal(false);

  constructor() {
    if (!this.browser) return;
    afterNextRender(() => this.state.set(read()));
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) this.state.set(read());
    };
    window.addEventListener("storage", onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener("storage", onStorage));
  }

  has(id: number): boolean {
    return this.ids().has(id);
  }

  /** Picks the horse, or puts it back. False when four are picked already. */
  toggle(pick: ComparePick): boolean {
    if (this.has(pick.id)) {
      this.save(this.state().filter((p) => p.id !== pick.id));
      return true;
    }
    if (this.full()) {
      this.refused.set(true);
      return false;
    }
    this.save([...this.state(), pick]);
    return true;
  }

  remove(id: number): void {
    this.save(this.state().filter((p) => p.id !== id));
  }

  clear(): void {
    this.save([]);
  }

  private save(picks: ReadonlyArray<ComparePick>) {
    this.refused.set(false);
    this.state.set(picks);
    write(picks);
  }
}
