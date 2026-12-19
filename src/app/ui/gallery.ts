import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { lockScrollWhile } from "../core/scroll-lock";
import { Icon } from "./icon";

/** Listing photo gallery: main image with arrows and counter, thumbnails and a lightbox. */
@Component({
  selector: "app-gallery",
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "(document:keydown)": "onKey($event)" },
  template: `
    @let list = images();
    <div class="stage">
      @if (list.length) {
        <img
          [src]="list[index()]"
          [alt]="alt() + ' – foto ' + (index() + 1)"
          width="1280"
          height="853"
          fetchpriority="high"
          (click)="open.set(true)"
        />
        @if (list.length > 1) {
          <button type="button" class="arrow prev" aria-label="Foto anterior" (click)="step(-1)">
            <app-icon name="chevron-left" />
          </button>
          <button type="button" class="arrow next" aria-label="Foto siguiente" (click)="step(1)">
            <app-icon name="chevron-right" />
          </button>
        }
        <span class="counter" aria-live="polite">{{ index() + 1 }} / {{ list.length }}</span>
        <button
          type="button"
          class="expand"
          aria-label="Ver en pantalla completa"
          (click)="open.set(true)"
        >
          <app-icon name="expand" [size]="16" />
        </button>
      } @else {
        <span class="placeholder"><app-icon name="image" [size]="48" /></span>
      }
    </div>

    @if (list.length > 1) {
      <ul class="thumbs" #thumbs>
        @for (src of list; track $index) {
          <li>
            <button
              type="button"
              [class.active]="$index === index()"
              [attr.aria-label]="'Ver foto ' + ($index + 1)"
              [attr.aria-current]="$index === index() ? 'true' : null"
              (click)="index.set($index)"
            >
              <img [src]="src" alt="" width="120" height="80" loading="lazy" />
            </button>
          </li>
        }
      </ul>
    }

    @if (open()) {
      <div
        class="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label="Galería de fotos"
        (click)="open.set(false)"
      >
        <img [src]="list[index()]" [alt]="alt()" (click)="$event.stopPropagation()" />
        <button type="button" class="close" aria-label="Cerrar" (click)="open.set(false)">
          <app-icon name="x" />
        </button>
        @if (list.length > 1) {
          <button
            type="button"
            class="arrow prev"
            aria-label="Foto anterior"
            (click)="step(-1); $event.stopPropagation()"
          >
            <app-icon name="chevron-left" />
          </button>
          <button
            type="button"
            class="arrow next"
            aria-label="Foto siguiente"
            (click)="step(1); $event.stopPropagation()"
          >
            <app-icon name="chevron-right" />
          </button>
        }
        <span class="counter">{{ index() + 1 }} / {{ list.length }}</span>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .stage {
      position: relative;
      aspect-ratio: 3 / 2;
      background: var(--navy);
      overflow: hidden;
    }
    .stage img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      cursor: zoom-in;
    }
    .placeholder {
      display: grid;
      place-items: center;
      height: 100%;
      color: #fff;
      opacity: 0.6;
    }
    .arrow {
      position: absolute;
      top: 50%;
      translate: 0 -50%;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 0;
      background: #fff;
      color: var(--navy);
      display: grid;
      place-items: center;
      cursor: pointer;
      box-shadow: 0 2px 8px rgb(0 0 0 / 0.2);
    }
    .prev {
      left: 24px;
    }
    .next {
      right: 24px;
    }
    .counter {
      position: absolute;
      left: 24px;
      bottom: 24px;
      padding: 8px 14px;
      border-radius: 4px;
      background: rgb(255 255 255 / 0.6);
      color: var(--navy);
      font-size: 0.875rem;
      font-weight: 500;
    }
    .expand {
      position: absolute;
      right: 24px;
      bottom: 24px;
      width: 38px;
      height: 38px;
      border: 0;
      border-radius: 4px;
      background: rgb(255 255 255 / 0.6);
      color: var(--navy);
      display: grid;
      place-items: center;
      cursor: pointer;
    }
    .thumbs {
      display: flex;
      gap: 8px;
      margin: 0;
      padding: 8px 0 0;
      list-style: none;
      overflow-x: auto;
      scrollbar-width: thin;
    }
    .thumbs li {
      flex: none;
    }
    .thumbs button {
      display: block;
      padding: 0;
      border: 2px solid transparent;
      border-radius: 4px;
      overflow: hidden;
      cursor: pointer;
      opacity: 0.7;
      background: none;
    }
    .thumbs button.active {
      border-color: var(--yellow);
      opacity: 1;
    }
    .thumbs img {
      display: block;
      width: 96px;
      height: 64px;
      object-fit: cover;
    }
    .lightbox {
      position: fixed;
      inset: 0;
      z-index: 100;
      display: grid;
      place-items: center;
      background: rgb(8 16 40 / 0.94);
    }
    .lightbox img {
      max-width: min(92vw, 1600px);
      max-height: 86vh;
      max-height: 86dvh;
      object-fit: contain;
    }
    .lightbox .close {
      position: absolute;
      top: 16px;
      right: 16px;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      background: #fff;
      color: var(--navy);
      display: grid;
      place-items: center;
      cursor: pointer;
    }
    .lightbox .counter {
      left: 50%;
      translate: -50% 0;
    }
    @media (max-width: 640px) {
      .prev {
        left: 12px;
      }
      .next {
        right: 12px;
      }
      .counter {
        left: 12px;
        bottom: 12px;
      }
      .expand {
        right: 12px;
        bottom: 12px;
      }
    }
  `,
})
export class Gallery {
  readonly images = input.required<ReadonlyArray<string>>();
  readonly alt = input("");

  protected readonly index = signal(0);
  protected readonly open = signal(false);
  private readonly count = computed(() => this.images().length);
  private readonly thumbs = viewChild<ElementRef<HTMLElement>>("thumbs");

  constructor() {
    lockScrollWhile(this.open);
    // Start over when the listing (and so the image list) changes.
    effect(() => {
      this.images();
      this.index.set(0);
    });
    // Keep the active thumbnail in view.
    effect(() => {
      const strip = this.thumbs()?.nativeElement;
      const item = strip?.children[this.index()] as HTMLElement | undefined;
      if (!strip || !item) return;
      // Scroll only the strip; scrollIntoView would also scroll the page.
      const left = item.offsetLeft - strip.offsetLeft;
      if (
        left < strip.scrollLeft ||
        left + item.offsetWidth > strip.scrollLeft + strip.clientWidth
      ) {
        strip.scrollTo({ left: left - (strip.clientWidth - item.offsetWidth) / 2 });
      }
    });
  }

  protected step(delta: number): void {
    const n = this.count();
    if (n) this.index.update((i) => (i + delta + n) % n);
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.open()) return;
    if (event.key === "Escape") this.open.set(false);
    else if (event.key === "ArrowLeft") this.step(-1);
    else if (event.key === "ArrowRight") this.step(1);
  }
}
