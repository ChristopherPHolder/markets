import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from "@angular/core";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";
import { SizedPipe } from "../core/image";

/** A listing's photos: the current one, arrows, and thumbnails to jump to any photo. */
@Component({
  selector: "app-gallery",
  host: { "[style.--ratio]": "ratio()" },
  imports: [Icon, SizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = images();
    <div class="stage">
      @if (list.length) {
        <img
          [src]="list[index()]"
          [alt]="alt() + ' – ' + m.photoOf(index() + 1, list.length)"
          width="1280"
          height="960"
          fetchpriority="high"
        />
        @if (list.length > 1) {
          <button
            type="button"
            class="arrow prev"
            [attr.aria-label]="m.previous"
            (click)="step(-1)"
          >
            <app-icon name="chevron-left" />
          </button>
          <button type="button" class="arrow next" [attr.aria-label]="m.next" (click)="step(1)">
            <app-icon name="chevron-right" />
          </button>
          <span class="counter" aria-live="polite">{{ index() + 1 }} / {{ list.length }}</span>
        }
      } @else {
        <span class="placeholder">
          <app-icon name="image" [size]="48" />
          {{ m.noPhotos }}
        </span>
      }
    </div>
    @if (list.length > 1) {
      <ul class="thumbs">
        @for (src of list; track $index) {
          <li>
            <button
              type="button"
              [class.active]="$index === index()"
              [attr.aria-label]="m.photoOf($index + 1, list.length)"
              [attr.aria-current]="$index === index() ? 'true' : null"
              (click)="index.set($index)"
            >
              <img [src]="src | sized" alt="" width="120" height="90" loading="lazy" />
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .stage {
      position: relative;
      aspect-ratio: var(--ratio);
      overflow: hidden;
      border-radius: var(--radius);
      background: #ece5d6;
    }
    .stage img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .placeholder {
      display: grid;
      place-items: center;
      align-content: center;
      gap: 8px;
      height: 100%;
      color: var(--muted);
    }
    .arrow {
      position: absolute;
      top: 50%;
      translate: 0 -50%;
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border: 0;
      border-radius: 50%;
      background: rgb(255 255 255 / 90%);
      color: var(--forest);
      cursor: pointer;
    }
    .prev {
      left: 12px;
    }
    .next {
      right: 12px;
    }
    .counter {
      position: absolute;
      right: 12px;
      bottom: 12px;
      padding: 2px 10px;
      border-radius: 999px;
      background: rgb(0 0 0 / 55%);
      color: #fff;
      font-size: 0.8rem;
    }
    .thumbs {
      display: flex;
      gap: 8px;
      margin: 10px 0 0;
      padding: 0;
      list-style: none;
      overflow-x: auto;
    }
    .thumbs button {
      padding: 0;
      border: 2px solid transparent;
      border-radius: var(--radius-sm);
      overflow: hidden;
      cursor: pointer;
      background: none;
    }
    .thumbs button.active {
      border-color: var(--brass);
    }
    .thumbs img {
      width: 96px;
      height: 72px;
      object-fit: cover;
    }
  `,
})
export class Gallery {
  readonly images = input.required<ReadonlyArray<string>>();
  readonly alt = input("");
  /** The stage's shape: landscape for horses and vehicles, portrait for products. */
  readonly ratio = input("4 / 3");
  /** Show this photo, e.g. the one of the colour the buyer picked; null leaves it to them. */
  readonly show = input<number | null>(null);
  protected readonly m = inject(I18n).m.listing;
  protected readonly index = signal(0);

  constructor() {
    effect(() => {
      const at = this.show();
      if (at !== null && at >= 0 && at < this.images().length) this.index.set(at);
    });
  }

  protected step(delta: number): void {
    const n = this.images().length;
    this.index.update((i) => (i + delta + n) % n);
  }
}
