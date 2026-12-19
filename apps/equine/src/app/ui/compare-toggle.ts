import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { MAX_COMPARE } from "../../../shared/limits";
import { Compare } from "../core/compare";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/** Picks a horse for the compare page: a round button over its card, or a labelled one. */
@Component({
  selector: "app-compare-toggle",
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [class]="variant()"
      [class.on]="on()"
      [attr.aria-pressed]="on()"
      [attr.aria-label]="on() ? m.remove + ': ' + title() : m.adding(title())"
      [title]="on() ? m.remove : blocked() ? m.full(max) : m.add"
      (click)="toggle($event)"
    >
      <app-icon [name]="on() ? 'check' : 'compare'" [size]="variant() === 'overlay' ? 17 : 17" />
      @if (variant() === "inline") {
        <span>{{ m.add }}</span>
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
        color 0.2s;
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
      background: var(--brand);
      color: #fff;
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
    .inline.on {
      border-color: var(--brand);
      background: var(--brand);
      color: #fff;
    }
  `,
})
export class CompareToggle {
  readonly id = input.required<number>();
  readonly title = input.required<string>();
  readonly image = input<string | null>(null);
  readonly variant = input<"overlay" | "inline">("overlay");

  private readonly compare = inject(Compare);
  protected readonly m = inject(I18n).m.buyer.compare;
  protected readonly max = MAX_COMPARE;
  protected readonly on = computed(() => this.compare.has(this.id()));
  protected readonly blocked = computed(() => !this.on() && this.compare.full());

  protected toggle(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.compare.toggle({ id: this.id(), title: this.title(), image: this.image() });
  }
}
