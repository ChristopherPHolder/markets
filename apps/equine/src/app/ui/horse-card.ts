import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { HorseSummary } from "../../../shared/domain";
import { breedName } from "../../../shared/vocabulary";
import { age, sireLine } from "../core/listing-text";
import { I18n } from "../i18n/i18n";
import { Heart } from "./heart";
import { Icon } from "./icon";
import { SizedPipe, SrcsetPipe } from "../core/image";

/** A horse in a store: its photo, role, facts, record, and whether it's for sale. */
@Component({
  selector: "app-horse-card",
  imports: [RouterLink, Icon, SizedPipe, SrcsetPipe, Heart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let h = horse();
    <a class="tile" [routerLink]="i18n.path('stables', seller(), 'horses', h.slug)">
      <div class="media">
        @if (h.image) {
          <img
            [src]="h.image | sized"
            [attr.srcset]="h.image | srcset"
            sizes="(max-width: 640px) 92vw, 340px"
            [alt]="h.name"
            width="500"
            height="375"
            loading="lazy"
          />
        } @else {
          <span class="placeholder">
            <svg viewBox="0 0 32 32" width="96" height="96" aria-hidden="true">
              <path
                d="M11.4 23.1A8 8 0 1 1 20.6 23.1"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
              />
            </svg>
          </span>
        }
        @if (h.levelCm) {
          <span class="level"
            ><span class="sr-only">{{ m.listing.competed }}: </span>{{ i18n.jump(h.levelCm) }}</span
          >
        }
        <div class="badges">
          <span class="badge">{{ m.roles[h.role] }}</span>
          @if (h.offer) {
            <span class="badge sale">{{ m.horse.forSale }}</span>
          }
        </div>
      </div>
      <div class="body">
        <h3>{{ h.name }}</h3>
        @if (pedigree(); as p) {
          <p class="sires">{{ p }}</p>
        }
        @if (facts().length) {
          <p class="facts">{{ facts().join(" · ") }}</p>
        }
        @if (h.resultCount || h.offer || h.studFee !== null) {
          <p class="foot">
            @if (h.resultCount) {
              <span class="record">
                <app-icon name="trophy" [size]="14" />
                {{ m.horse.starts(h.resultCount) }}
                @if (h.wins) {
                  · {{ m.horse.wins(h.wins) }}
                }
              </span>
            }
            @if (!h.offer && h.studFee !== null) {
              <span class="price"
                >{{ m.stallions.fee }} {{ i18n.price(h.studFee, h.studCurrency ?? "EUR") }}</span
              >
            }
            @if (h.offer; as offer) {
              <span class="price">
                {{
                  offer.price === null
                    ? m.common.priceOnRequest
                    : i18n.price(offer.price, offer.currency)
                }}
              </span>
            }
          </p>
        }
      </div>
    </a>
    <div class="over">
      <app-heart
        kind="horse"
        [parent]="seller()"
        [slug]="h.slug"
        [status]="h.offer?.saleStatus ?? null"
        [label]="h.name"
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
    .tile {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .media {
      position: relative;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--surface);
      isolation: isolate;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .tile:hover img {
      transform: scale(1.04);
    }
    .placeholder {
      display: grid;
      place-items: center;
      align-content: center;
      gap: 8px;
      height: 100%;
      padding: 16px;
      color: rgb(226 199 151 / 45%);
      background:
        radial-gradient(circle at 80% 10%, rgb(226 199 151 / 22%), transparent 50%),
        linear-gradient(150deg, var(--brand-600), var(--night));
    }
    .badges {
      position: absolute;
      inset-block-start: 12px;
      inset-inline: 12px 58px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .level {
      position: absolute;
      inset-inline-start: 12px;
      inset-block-end: 12px;
      padding: 4px 10px 3px;
      border-radius: 999px;
      background: var(--brand);
      color: #fff;
      font-family: var(--font-display);
      font-size: 1.05rem;
      line-height: 1.1;
    }
    .sires {
      font-weight: 600;
      color: var(--ink-2);
    }
    .body {
      display: grid;
      gap: 2px;
      padding-block-start: 12px;
    }
    h3 {
      font-family: var(--font-display);
      font-size: 1.5rem;
      font-weight: 400;
      letter-spacing: -0.01em;
    }
    .tile:hover h3 {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 4px;
    }
    p {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 12px;
      margin-block-start: 6px;
    }
    .record {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: var(--ink-2);
      font-weight: 500;
    }
    .record app-icon {
      color: var(--accent);
    }
    .price {
      font-weight: 600;
      color: var(--ink);
    }
  `,
})
export class HorseCard {
  readonly horse = input.required<HorseSummary>();
  /** The store's slug, for the link. */
  readonly seller = input.required<string>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly pedigree = computed(() => sireLine(this.horse()));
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
