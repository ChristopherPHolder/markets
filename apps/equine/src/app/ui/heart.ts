import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import type { WatchKind } from "../../../shared/buyers";
import type { SaleStatus } from "../../../shared/vocabulary";
import { Watchlist } from "../core/watchlist";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/**
 * Saves an item to the watchlist. `overlay` is a small round button over a card's photo;
 * `inline` a button with its label, for a listing's or product's page. Until the watchlist
 * has been read (after hydration) it shows as not saved, as the server rendered it.
 */
@Component({
  selector: "app-heart",
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [class]="variant()"
      [class.on]="on()"
      [attr.aria-pressed]="on()"
      [attr.aria-label]="(on() ? m.remove : m.save) + ': ' + label()"
      [title]="on() ? m.remove : m.save"
      (click)="toggle($event)"
    >
      <app-icon [name]="on() ? 'heart-fill' : 'heart'" [size]="variant() === 'overlay' ? 18 : 17" />
      @if (variant() === "inline") {
        <span>{{ on() ? m.saved : m.save }}</span>
      }
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font: inherit;
      cursor: pointer;
      transition:
        background-color 0.2s,
        color 0.2s,
        transform 0.15s;
    }
    button:active {
      transform: scale(0.92);
    }
    .overlay {
      width: 38px;
      height: 38px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: rgb(255 253 248 / 88%);
      backdrop-filter: blur(8px);
      color: var(--ink);
      box-shadow: 0 2px 10px rgb(0 0 0 / 14%);
    }
    .overlay:hover {
      background: #fff;
    }
    .overlay.on {
      color: var(--sold);
    }
    .inline {
      min-height: 44px;
      padding: 0 18px;
      border: 1px solid var(--line-strong);
      border-radius: 999px;
      background: transparent;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--ink);
    }
    .inline:hover {
      border-color: var(--ink);
    }
    .inline.on app-icon {
      color: var(--sold);
    }
  `,
})
export class Heart {
  readonly kind = input.required<WatchKind>();
  /** The stable or the stand; empty for a listing. */
  readonly parent = input("");
  readonly slug = input.required<string>();
  /** The price now, in euros, to show a drop later. */
  readonly price = input<number | null>(null);
  readonly status = input<SaleStatus | null>(null);
  /** What it is, for screen readers: "Save to watchlist: <label>". */
  readonly label = input.required<string>();
  readonly variant = input<"overlay" | "inline">("overlay");

  private readonly watchlist = inject(Watchlist);
  protected readonly m = inject(I18n).m.buyer.heart;
  private readonly ref = computed(() => ({
    kind: this.kind(),
    parent: this.parent(),
    slug: this.slug(),
  }));
  protected readonly on = computed(() => this.watchlist.has(this.ref()));

  protected toggle(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.watchlist.ready()) return;
    void this.watchlist.toggle(this.ref(), {
      savedPrice: this.price(),
      savedStatus: this.status(),
    });
  }
}
