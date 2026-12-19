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
import type { BagLine, Order } from "../../../shared/domain";
import { MAX_LINES, MAX_QUANTITY } from "../../../shared/village";

const BAG_KEY = "equine.bag";
const ORDERS_KEY = "equine.orders";
/** Orders kept in the browser, newest first. */
const MAX_ORDERS = 10;

const optionsKey = (options: Readonly<Record<string, string>>) =>
  Object.keys(options)
    .sort((x, y) => x.localeCompare(y))
    .map((key) => `${key}=${options[key]}`)
    .join("&");

/** Same product with the same choices: one line, with the quantities added up. */
const sameLine = (a: BagLine, b: BagLine) =>
  a.shop === b.shop &&
  a.product === b.product &&
  (a.monogram ?? "") === (b.monogram ?? "") &&
  optionsKey(a.options) === optionsKey(b.options);

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or a full storage: the bag still works until the page closes.
  }
};

/**
 * The visitor's bag, kept in the browser (the village has no accounts yet). It is read once
 * the page has hydrated, so the server's render and the browser's first render match, and
 * follows changes made in other tabs.
 */
@Injectable({ providedIn: "root" })
export class Bag {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly state = signal<ReadonlyArray<BagLine>>([]);
  /** False until the bag has been read from the browser's storage. */
  readonly ready = signal(false);

  readonly lines = this.state.asReadonly();
  readonly count = computed(() => this.state().reduce((n, line) => n + line.quantity, 0));
  /** The last item added, for the "added to your bag" note. */
  readonly added = signal<{ readonly name: string; readonly at: number } | null>(null);

  constructor() {
    if (!this.browser) return;
    afterNextRender(() => {
      this.state.set(read<BagLine[]>(BAG_KEY, []));
      this.ready.set(true);
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key === BAG_KEY) this.state.set(read<BagLine[]>(BAG_KEY, []));
    };
    window.addEventListener("storage", onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener("storage", onStorage));
  }

  private save(lines: ReadonlyArray<BagLine>) {
    this.state.set(lines);
    write(BAG_KEY, lines);
  }

  add(line: BagLine, name: string): void {
    const lines = [...this.state()];
    const index = lines.findIndex((existing) => sameLine(existing, line));
    if (index >= 0) {
      const existing = lines[index]!;
      lines[index] = {
        ...existing,
        quantity: Math.min(MAX_QUANTITY, existing.quantity + line.quantity),
      };
    } else if (lines.length < MAX_LINES) {
      lines.push(line);
    }
    this.save(lines);
    this.added.set({ name, at: Date.now() });
  }

  setQuantity(index: number, quantity: number): void {
    const q = Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1));
    this.save(this.state().map((line, i) => (i === index ? { ...line, quantity: q } : line)));
  }

  remove(index: number): void {
    this.save(this.state().filter((_, i) => i !== index));
  }

  clear(): void {
    this.save([]);
  }

  /** Keeps a placed order in the browser, for its confirmation page. */
  keepOrder(order: Order): void {
    const orders = read<Order[]>(ORDERS_KEY, []).filter((o) => o.number !== order.number);
    write(ORDERS_KEY, [order, ...orders].slice(0, MAX_ORDERS));
  }

  /** A placed order kept in this browser. */
  order(number: string): Order | null {
    if (!this.browser) return null;
    return read<Order[]>(ORDERS_KEY, []).find((o) => o.number === number) ?? null;
  }
}
