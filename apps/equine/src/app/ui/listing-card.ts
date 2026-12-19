import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ListingSummary } from "../../../shared/domain";
import { cardFacts, place, sireLine } from "../core/listing-text";
import { flag, I18n } from "../i18n/i18n";
import { toEur } from "../../../shared/currency";
import { CompareToggle } from "./compare-toggle";
import { Heart } from "./heart";
import { Icon } from "./icon";
import { SizedPipe, SrcsetPipe } from "../core/image";

@Component({
  selector: "app-listing-card",
  imports: [RouterLink, Icon, SizedPipe, SrcsetPipe, Heart, CompareToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let l = listing();
    <a class="tile" [routerLink]="i18n.path('listing', l.slug)">
      <div class="media">
        @if (l.image) {
          <img
            [src]="l.image | sized"
            [attr.srcset]="l.image | srcset"
            sizes="(max-width: 640px) 92vw, 340px"
            [alt]="l.title"
            width="500"
            height="375"
            loading="lazy"
          />
        } @else {
          <span class="placeholder"><app-icon name="image" [size]="32" /></span>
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
        @if (l.levelCompetedCm) {
          <span class="level"
            ><span class="sr-only">{{ m.listing.competed }}: </span
            >{{ i18n.jump(l.levelCompetedCm) }}</span
          >
        }
        @if (l.imageCount > 1 || l.hasVideo) {
          <span class="count">
            @if (l.hasVideo) {
              <app-icon name="play" [size]="12" />
            }
            @if (l.imageCount > 1) {
              <app-icon name="image" [size]="12" /> {{ l.imageCount }}
            }
          </span>
        }
      </div>
      <div class="body">
        <h3>{{ l.title }}</h3>
        @if (pedigree(); as p) {
          <p class="sires">{{ p }}</p>
        }
        @if (facts().length) {
          <p class="facts">{{ facts().join(" · ") }}</p>
        }
        <p class="place">
          <span aria-hidden="true">{{ flagOf(l.country) }}</span>
          <span>{{ where() }}</span>
          @if (l.disciplines.length) {
            <span class="dot" aria-hidden="true">·</span>
            <span>{{ m.disciplines[l.disciplines[0]] }}</span>
          }
        </p>
        <p class="price">
          @if (l.price === null) {
            <span class="on-request">{{ m.common.priceOnRequest }}</span>
          } @else {
            <strong>{{ i18n.price(l.price, l.currency) }}</strong>
            @if (l.plusVat) {
              <span class="vat">{{ m.common.plusVat }}</span>
            }
            @if (converted(); as c) {
              <span class="converted">{{ c }}</span>
            }
          }
        </p>
      </div>
    </a>
    <!-- Over the photo, outside the link: a button can't sit inside an <a>. -->
    <div class="over">
      <app-heart
        kind="listing"
        [slug]="l.slug"
        [price]="priceEur()"
        [status]="l.saleStatus"
        [label]="l.title"
      />
      @if (l.category === "horses") {
        <app-compare-toggle [id]="l.id" [title]="l.title" [image]="l.image" />
      }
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
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .tile {
      display: flex;
      flex-direction: column;
      height: 100%;
      color: var(--ink);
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
      height: 100%;
      color: var(--line-strong);
    }
    .badges {
      position: absolute;
      inset-block-start: 12px;
      inset-inline-start: 12px;
      inset-inline-end: 58px;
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
      box-shadow: 0 2px 10px rgb(0 0 0 / 25%);
    }
    .count {
      position: absolute;
      inset-inline-end: 12px;
      inset-block-end: 12px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 999px;
      background: rgb(23 25 28 / 60%);
      backdrop-filter: blur(6px);
      color: #fff;
      font-size: 0.72rem;
      font-weight: 600;
    }
    .body {
      display: grid;
      gap: 3px;
      align-content: start;
      flex: 1;
      padding-block-start: 12px;
    }
    h3 {
      font-size: 0.97rem;
      line-height: 1.35;
      letter-spacing: -0.01em;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .tile:hover h3 {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    p {
      margin: 0;
    }
    .sires {
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--ink-2);
    }
    .vat {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--muted);
    }
    .facts,
    .place {
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .place {
      display: flex;
      flex-wrap: wrap;
      gap: 0 5px;
    }
    .price {
      margin-block-start: 6px;
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 8px;
    }
    .price strong {
      font-size: 1.02rem;
      font-weight: 600;
    }
    .on-request {
      font-weight: 600;
    }
    .converted {
      font-size: var(--text-sm);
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
  protected readonly pedigree = computed(() => sireLine(this.listing()));
  protected readonly where = computed(() => place(this.i18n, this.listing()));
  protected readonly priceEur = computed(() => {
    const l = this.listing();
    return l.price === null ? null : toEur(l.price, l.currency);
  });
  protected readonly converted = computed(() =>
    this.i18n.converted(this.listing().price, this.listing().currency),
  );
}
