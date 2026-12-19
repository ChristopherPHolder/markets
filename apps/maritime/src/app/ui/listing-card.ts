import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ListingSummary } from "../../../shared/domain";
import { categoryLabel } from "../../../shared/labels";
import { PricePipe } from "../core/format";
import { Icon } from "./icon";
import { ListingToggles } from "./listing-toggles";

/**
 * A listing card. `featured` shows the seller in the footer (home "Destacados"); `compact`
 * is the smaller card used in grids of recent listings and search results.
 */
@Component({
  selector: "app-listing-card",
  imports: [RouterLink, PricePipe, Icon, ListingToggles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let l = listing();
    <article
      class="card"
      [class.highlight]="l.featured && variant() === 'featured'"
      [class.row]="layout() === 'row'"
    >
      <a
        class="media"
        [routerLink]="['/clasificado', l.slug]"
        [attr.aria-label]="l.title"
        tabindex="-1"
      >
        @if (l.image) {
          <img
            [src]="l.image"
            [alt]="l.title"
            width="720"
            height="480"
            [attr.loading]="eager() ? 'eager' : 'lazy'"
          />
        } @else {
          <span class="placeholder"><app-icon name="image" [size]="32" /></span>
        }
        <span class="labels">
          @if (l.featured) {
            <span class="label featured">Destacado</span>
          }
          @if (l.saleStatus === "en-venta") {
            <span class="label">En venta</span>
          } @else if (l.saleStatus === "vendido") {
            <span class="label sold">Vendido</span>
          }
        </span>
        @if (l.imageCount > 1) {
          <span class="count"><app-icon name="image" [size]="12" /> {{ l.imageCount }}</span>
        }
      </a>
      <div class="body">
        <h3><a [routerLink]="['/clasificado', l.slug]">{{ l.title }}</a></h3>
        <p class="price" [class.ask]="l.price === null">{{ l.price | price }}</p>
        <ul class="chips">
          @for (chip of chips(); track chip) {
            <li class="chip">{{ chip }}</li>
          }
        </ul>
      </div>
      <footer>
        @if (variant() === "featured") {
          <a class="seller" [routerLink]="['/user', l.sellerSummary.slug]">
            @if (l.sellerSummary.avatar) {
              <img [src]="l.sellerSummary.avatar" alt="" width="30" height="30" loading="lazy" />
            } @else {
              <span class="avatar"><app-icon name="user" [size]="14" /></span>
            }
            <span>{{ l.sellerSummary.name }}</span>
          </a>
        } @else {
          <a class="round" [routerLink]="['/clasificado', l.slug]" aria-label="Vista previa">
            <app-icon name="eye" [size]="15" />
          </a>
        }
        <app-listing-toggles [slug]="l.slug" />
        <ng-content select="[actions]" />
      </footer>
    </article>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      transition:
        box-shadow 0.2s,
        transform 0.2s;
    }
    .card:hover {
      box-shadow: var(--shadow);
      transform: translateY(-2px);
    }
    .card.highlight .body {
      background: var(--section);
    }
    .media {
      position: relative;
      display: block;
      aspect-ratio: 3 / 2;
      background: var(--mist);
      overflow: hidden;
    }
    .media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s;
    }
    .card:hover .media img {
      transform: scale(1.04);
    }
    .placeholder {
      display: grid;
      place-items: center;
      height: 100%;
      color: #c3cfdd;
    }
    .labels {
      position: absolute;
      top: 14px;
      left: 14px;
      display: flex;
      gap: 6px;
    }
    .label {
      padding: 3px 10px;
      border-radius: 4px;
      background: var(--navy);
      color: #fff;
      font-size: 0.78rem;
      font-weight: 500;
    }
    .label.featured {
      background: var(--yellow);
      color: var(--ink);
    }
    .label.sold {
      background: var(--danger);
    }
    .count {
      position: absolute;
      right: 10px;
      bottom: 10px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgb(0 0 0 / 55%);
      color: #fff;
      font-size: 0.75rem;
    }
    .body {
      flex: 1;
      padding: 18px 16px 14px;
    }
    h3 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      font-size: 1.05rem;
      font-weight: 700;
      letter-spacing: -0.03em;
    }
    h3 a:hover {
      color: var(--blue);
    }
    .price {
      margin: 8px 0 12px;
      color: var(--muted);
      font-size: 1.1rem;
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    footer {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 56px;
      padding: 10px 16px;
      border-top: 1px solid var(--line);
    }
    .seller {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 0;
      font-size: 0.85rem;
      font-weight: 700;
    }
    .seller span:last-child {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .seller img,
    .avatar {
      width: 30px;
      height: 30px;
      flex: none;
      border-radius: 50%;
      object-fit: cover;
      background: var(--mist);
    }
    .avatar {
      display: grid;
      place-items: center;
      color: var(--muted);
    }
    .round {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border: 1px solid var(--blue);
      border-radius: 50%;
      color: var(--blue);
    }
    .round:hover {
      background: var(--blue);
      color: #fff;
    }
    /* Row layout (search results "list" view). */
    .card.row {
      display: grid;
      grid-template-columns: minmax(200px, 300px) 1fr;
      grid-template-rows: 1fr auto;
    }
    .card.row .media {
      grid-row: span 2;
      aspect-ratio: auto;
      min-height: 200px;
    }
    @media (max-width: 640px) {
      .card.row {
        display: flex;
      }
      .card.row .media {
        aspect-ratio: 3 / 2;
        min-height: 0;
      }
    }
  `,
})
export class ListingCard {
  readonly listing = input.required<ListingSummary>();
  readonly variant = input<"featured" | "compact">("compact");
  readonly layout = input<"card" | "row">("card");
  /** Load the image eagerly (above the fold). */
  readonly eager = input(false);

  protected readonly chips = computed(() => {
    const l = this.listing();
    return [
      l.price !== null && l.currency ? `(${l.currency})` : null,
      l.listingType === "embarcaciones-venta" ? categoryLabel(l.category) : null,
      l.condition === "nuevo" ? "Nuevo" : l.condition === "usado" ? "Usado" : null,
      l.state,
    ].filter((c): c is string => !!c);
  });
}
