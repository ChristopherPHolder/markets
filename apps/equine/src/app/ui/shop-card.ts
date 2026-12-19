import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ShopCard as Shop } from "../../../shared/domain";
import { flag, I18n } from "../i18n/i18n";
import { Icon } from "./icon";
import { SellerLogo } from "./seller-logo";
import { SizedPipe, SrcsetPipe } from "../core/image";
import { Awning } from "./awning";

/** A stand in the village: a peek at its products, its sign, and where to find it. */
@Component({
  selector: "app-shop-card",
  imports: [RouterLink, Icon, SellerLogo, SizedPipe, SrcsetPipe, Awning],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let s = shop();
    <a class="card" [routerLink]="i18n.path('village', 'stands', s.slug)">
      <div class="peek" [class.single]="s.previews.length < 3">
        @for (src of s.previews.slice(0, 3); track src) {
          <img
            [src]="src | sized"
            [attr.srcset]="src | srcset"
            sizes="(max-width: 640px) 92vw, 340px"
            alt=""
            loading="lazy"
            width="400"
            height="400"
          />
        } @empty {
          <span class="blank"></span>
        }
        <app-awning class="awning" [name]="s.name" [stripe]="24" />
        <span class="stand"><app-icon name="tent" [size]="13" /> {{ s.stand }}</span>
      </div>
      <div class="body">
        <app-seller-logo [name]="s.name" [src]="s.logo" [size]="52" />
        <div class="text">
          <h3>
            {{ s.name }}
            @if (s.verified) {
              <app-icon class="verified" name="shield" [size]="15" />
              <span class="sr-only">{{ m.common.verified }}</span>
            }
          </h3>
          <p class="kind">
            {{ m.shopKinds[s.kind] }} ·
            <span aria-hidden="true">{{ flagOf(s.country) }}</span>
            {{ s.city ? s.city + ", " : "" }}{{ i18n.country(s.country) }}
          </p>
          <p class="tagline" [attr.lang]="s.language">{{ s.tagline }}</p>
          <p class="meta">
            @if (s.rating) {
              <span class="rating" [attr.aria-label]="m.village.rating(rating(s.rating))">
                <app-icon name="star" [size]="13" /> {{ rating(s.rating) }}
                <span class="muted">({{ i18n.number(s.reviewCount) }})</span>
              </span>
            }
            <span class="muted">{{ m.village.products(s.productCount) }}</span>
          </p>
        </div>
      </div>
    </a>
  `,
  styles: `
    :host {
      display: block;
      color: var(--ink);
    }
    .card {
      position: relative;
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      background: var(--card);
      color: inherit;
      transition:
        box-shadow 0.25s,
        transform 0.25s var(--ease);
    }
    .card:hover {
      box-shadow: var(--shadow);
      transform: translateY(-2px);
    }
    .peek {
      position: relative;
      display: grid;
      grid-template-columns: 2fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 3px;
      aspect-ratio: 16 / 10;
      background: var(--surface);
    }
    .peek img {
      width: 100%;
      height: 100%;
      min-height: 0;
      object-fit: cover;
    }
    .peek img:first-child {
      grid-row: span 2;
    }
    .peek.single {
      grid-template-columns: 1fr;
      grid-template-rows: 1fr;
    }
    .peek.single img:not(:first-child) {
      display: none;
    }
    .blank {
      grid-row: span 2;
      grid-column: span 2;
      background: linear-gradient(150deg, var(--brand-600), var(--night));
    }
    .awning {
      position: absolute;
      inset: 0 0 auto;
      z-index: 1;
    }
    .stand {
      position: absolute;
      z-index: 2;
      inset-block-start: 30px;
      inset-inline-start: 12px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgb(255 253 248 / 92%);
      backdrop-filter: blur(6px);
      font-size: var(--text-xs);
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .body {
      display: flex;
      gap: 14px;
      padding: 0 18px 18px;
    }
    app-seller-logo {
      position: relative;
      z-index: 1;
      margin-block-start: -22px;
    }
    .text {
      min-width: 0;
      padding-block-start: 12px;
    }
    h3 {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.45rem;
      font-weight: 400;
      line-height: 1.1;
    }
    .verified {
      color: var(--ok);
    }
    .kind {
      margin: 4px 0 0;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .tagline {
      display: -webkit-box;
      margin: 10px 0 0;
      overflow: hidden;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 10px 0 0;
      font-size: var(--text-xs);
    }
    .rating {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-weight: 600;
      color: var(--accent);
    }
    .muted {
      font-weight: 400;
      color: var(--muted);
    }
  `,
})
export class ShopCard {
  readonly shop = input.required<Shop>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
  protected rating(value: number): string {
    return this.i18n.number(Math.round(value * 10) / 10);
  }
}
