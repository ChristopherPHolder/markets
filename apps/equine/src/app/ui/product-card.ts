import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ProductSummary } from "../../../shared/domain";
import { I18n } from "../i18n/i18n";
import { SizedPipe, SrcsetPipe } from "../core/image";
import { Heart } from "./heart";
import { colourHex } from "../../../shared/colours";

/** A product from a stand in the village: photo first, then the stand, name and price. */
@Component({
  selector: "app-product-card",
  imports: [RouterLink, SizedPipe, SrcsetPipe, Heart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = product();
    <a class="tile" [routerLink]="i18n.path('village', 'stands', p.shop.slug, p.slug)">
      <div class="media">
        @if (p.image) {
          <img
            [src]="p.image | sized"
            [attr.srcset]="p.image | srcset"
            sizes="(max-width: 640px) 46vw, 280px"
            [alt]="p.name"
            loading="lazy"
            width="480"
            height="600"
          />
          @if (p.altImage) {
            <img
              class="alt"
              [src]="p.altImage | sized"
              alt=""
              loading="lazy"
              width="480"
              height="600"
            />
          }
        }
        @if (p.wasPrice) {
          <span class="badge sale">{{ m.product.save(saving()) }}</span>
        } @else if (p.stock === 0) {
          <span class="badge sold">{{ m.product.soldOut }}</span>
        } @else if (p.stock === null) {
          <span class="badge ribbon">{{ m.product.toOrder }}</span>
        } @else if (p.stock <= 3) {
          <span class="badge ribbon low">{{ m.product.lowStock(p.stock) }}</span>
        }
      </div>
      @if (swatches().length) {
        <p class="swatches" [attr.aria-label]="p.colours.join(', ')">
          @for (hex of swatches().slice(0, 5); track $index) {
            <span [style.background]="hex"></span>
          }
          @if (swatches().length > 5) {
            <small>+{{ swatches().length - 5 }}</small>
          }
        </p>
      }
      <p class="stand">
        {{ p.shop.name }}
        @if (showStand()) {
          <span class="code">{{ p.shop.stand }}</span>
        }
      </p>
      <h3>{{ p.name }}</h3>
      <p class="price">
        <span>{{ i18n.amount(p.price) }}</span>
        @if (p.wasPrice) {
          <s>{{ i18n.amount(p.wasPrice) }}</s>
        }
        @if (converted(); as c) {
          <span class="converted">{{ c }}</span>
        }
      </p>
    </a>
    <div class="over">
      <app-heart
        kind="product"
        [parent]="p.shop.slug"
        [slug]="p.slug"
        [price]="p.price"
        [status]="p.stock === 0 ? 'sold' : 'available'"
        [label]="p.name"
      />
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    .over {
      position: absolute;
      inset-block-start: 10px;
      inset-inline-end: 10px;
    }
    .swatches {
      display: flex;
      align-items: center;
      gap: 5px;
      margin: 6px 0 0;
    }
    .swatches span {
      width: 13px;
      height: 13px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px rgb(0 0 0 / 18%);
    }
    .swatches small {
      font-size: 0.7rem;
      color: var(--muted);
    }
    .tile {
      display: flex;
      flex-direction: column;
      gap: 4px;
      color: inherit;
    }
    .media {
      position: relative;
      aspect-ratio: 4 / 5;
      margin-block-end: 10px;
      overflow: hidden;
      border-radius: var(--radius-lg);
      background: var(--surface);
    }
    .media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.7s var(--ease);
    }
    .tile:hover .media img {
      transform: scale(1.04);
    }
    /* A second photo fades in on hover: another colour or angle. */
    .media img.alt {
      position: absolute;
      inset: 0;
      opacity: 0;
      transition: opacity 0.35s var(--ease, ease);
    }
    .tile:hover .media img.alt {
      opacity: 1;
    }
    @media (prefers-reduced-motion: reduce) {
      .media img.alt {
        transition: none;
      }
    }
    .badge {
      position: absolute;
      inset-block-start: 12px;
      inset-inline-start: 12px;
    }
    .badge.ribbon {
      background: rgb(255 253 248 / 92%);
      color: var(--ink, #1d2a20);
      backdrop-filter: blur(6px);
    }
    .badge.low {
      color: #9a4a17;
    }
    .stand {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .code {
      padding: 1px 6px;
      border-radius: 4px;
      background: var(--surface);
      letter-spacing: 0.02em;
      color: var(--ink-2);
    }
    h3 {
      display: -webkit-box;
      margin: 0;
      overflow: hidden;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      font-size: 0.98rem;
      font-weight: 500;
      line-height: 1.35;
    }
    .price {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 8px;
      margin: 2px 0 0;
      font-weight: 600;
    }
    s {
      font-size: var(--text-sm);
      font-weight: 400;
      color: var(--muted);
    }
    .converted {
      font-size: var(--text-xs);
      font-weight: 400;
      color: var(--muted);
    }
  `,
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();
  /** Its colours as swatches, for those the stand names in a way we recognise. */
  protected readonly swatches = computed(() =>
    this.product()
      .colours.map((c) => colourHex(c))
      .filter((hex): hex is string => hex !== undefined),
  );
  /** Show the stand's number (not needed on the stand's own page). */
  readonly showStand = input(true);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly saving = computed(() => {
    const p = this.product();
    return p.wasPrice ? Math.round((1 - p.price / p.wasPrice) * 100) : 0;
  });
  protected readonly converted = computed(() => this.i18n.converted(this.product().price, "EUR"));
}
