import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { HorseSummary } from "../../../shared/domain";
import { breedName } from "../../../shared/vocabulary";
import { age } from "../core/listing-text";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/** A horse in a store: its photo, role, facts, record, and whether it's for sale. */
@Component({
  selector: "app-horse-card",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let h = horse();
    <a class="card" [routerLink]="i18n.path('sellers', seller(), 'horses', h.slug)">
      <div class="media">
        @if (h.image) {
          <img [src]="h.image" [alt]="h.name" width="500" height="375" loading="lazy" />
        } @else {
          <span class="placeholder"><app-icon name="image" [size]="36" /></span>
        }
        <div class="badges">
          <span class="badge role">{{ m.roles[h.role] }}</span>
          @if (h.offer) {
            <span class="badge featured">{{ m.horse.forSale }}</span>
          }
        </div>
      </div>
      <div class="body">
        <h3>{{ h.name }}</h3>
        @if (facts().length) {
          <p class="facts">{{ facts().join(" · ") }}</p>
        }
        @if (h.resultCount) {
          <p class="record">
            <app-icon name="tag" [size]="14" />
            {{ m.horse.starts(h.resultCount) }}
            @if (h.wins) {
              · {{ m.horse.wins(h.wins) }}
            }
          </p>
        }
        @if (h.offer; as offer) {
          <p class="price">
            {{
              offer.price === null
                ? m.common.priceOnRequest
                : i18n.price(offer.price, offer.currency)
            }}
          </p>
        }
      </div>
    </a>
  `,
  styles: `
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      transition: box-shadow 0.15s;
    }
    .card:hover {
      box-shadow: var(--shadow);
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
    .badge.role {
      background: rgb(255 255 255 / 92%);
      color: var(--forest);
    }
    .body {
      display: grid;
      gap: 4px;
      padding: 14px 16px 16px;
    }
    h3 {
      font-size: 1.15rem;
    }
    p {
      margin: 0;
      font-size: 0.86rem;
      color: var(--muted);
    }
    .record {
      display: flex;
      align-items: center;
      gap: 4px;
      color: var(--moss);
      font-weight: 600;
    }
    .price {
      margin-top: 4px;
      font-size: 1rem;
      font-weight: 700;
      color: var(--forest);
    }
  `,
})
export class HorseCard {
  readonly horse = input.required<HorseSummary>();
  /** The store's slug, for the link. */
  readonly seller = input.required<string>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly facts = computed(() => {
    const h = this.horse();
    return [
      h.breed ? breedName(h.breed) : null,
      h.sex ? this.m.sexes[h.sex] : null,
      h.birthYear ? age(this.i18n, h.birthYear) : null,
      h.heightCm ? this.i18n.height(h.heightCm) : null,
    ].filter((fact): fact is string => fact !== null);
  });
}
