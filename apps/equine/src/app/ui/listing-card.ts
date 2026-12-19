import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ListingSummary } from "../../../shared/domain";
import { cardFacts, place } from "../core/listing-text";
import { flag, I18n } from "../i18n/i18n";
import { Icon } from "./icon";

@Component({
  selector: "app-listing-card",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let l = listing();
    <a class="card" [routerLink]="i18n.path('listing', l.slug)">
      <div class="media">
        @if (l.image) {
          <img [src]="l.image" [alt]="l.title" width="500" height="375" loading="lazy" />
        } @else {
          <span class="placeholder"><app-icon name="image" [size]="40" /></span>
        }
        <div class="badges">
          @if (l.saleStatus !== "available") {
            <span class="badge" [class]="l.saleStatus">{{ m.saleStatuses[l.saleStatus] }}</span>
          }
          @if (l.featured) {
            <span class="badge featured">{{ m.common.featured }}</span>
          }
          @if (l.demo) {
            <span class="badge sample">{{ m.common.sample }}</span>
          }
        </div>
        @if (l.imageCount > 1 || l.hasVideo) {
          <span class="count">
            @if (l.hasVideo) {
              <app-icon name="play" [size]="14" />
            }
            @if (l.imageCount > 1) {
              <app-icon name="image" [size]="14" /> {{ l.imageCount }}
            }
          </span>
        }
      </div>
      <div class="body">
        <h3>{{ l.title }}</h3>
        @if (facts().length) {
          <p class="facts">{{ facts().join(" · ") }}</p>
        }
        @if (l.disciplines.length) {
          <p class="chips">
            @for (d of l.disciplines.slice(0, 3); track d) {
              <span class="chip">{{ m.disciplines[d] }}</span>
            }
          </p>
        }
        <p class="place"><span aria-hidden="true">{{ flagOf(l.country) }}</span> {{ where() }}</p>
        <p class="price">
          @if (l.price === null) {
            {{ m.common.priceOnRequest }}
          } @else {
            <strong>{{ i18n.price(l.price, l.currency) }}</strong>
            @if (converted(); as c) {
              <span class="converted">{{ c }}</span>
            }
          }
        </p>
      </div>
    </a>
  `,
  styles: `
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      transition:
        box-shadow 0.15s,
        transform 0.15s;
    }
    .card:hover {
      box-shadow: var(--shadow);
      transform: translateY(-2px);
    }
    .media {
      position: relative;
      aspect-ratio: 4 / 3;
      background: #ece5d6;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .placeholder {
      display: grid;
      place-items: center;
      height: 100%;
      color: var(--muted);
    }
    .badges {
      position: absolute;
      top: 10px;
      left: 10px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .count {
      position: absolute;
      right: 10px;
      bottom: 10px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgb(0 0 0 / 55%);
      color: #fff;
      font-size: 0.75rem;
    }
    .body {
      display: grid;
      gap: 6px;
      align-content: start;
      flex: 1;
      padding: 14px 16px 16px;
    }
    h3 {
      font-family: var(--font);
      font-size: 1rem;
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    p {
      margin: 0;
    }
    .facts {
      font-size: 0.88rem;
      color: var(--muted);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .place {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .price {
      margin-top: auto;
      padding-top: 6px;
      color: var(--forest);
    }
    .price strong {
      font-size: 1.1rem;
    }
    .converted {
      margin-left: 6px;
      font-size: 0.82rem;
      color: var(--muted);
    }
  `,
})
export class ListingCard {
  readonly listing = input.required<ListingSummary>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
  protected readonly facts = computed(() => cardFacts(this.i18n, this.listing()));
  protected readonly where = computed(() => place(this.i18n, this.listing()));
  protected readonly converted = computed(() =>
    this.i18n.converted(this.listing().price, this.listing().currency),
  );
}
