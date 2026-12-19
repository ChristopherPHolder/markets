import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { StoreCard as StoreCardData } from "../../../shared/domain";
import { flag, I18n } from "../i18n/i18n";
import { Icon } from "./icon";
import { SellerLogo } from "./seller-logo";
import { SizedPipe, SrcsetPipe } from "../core/image";

/** A store in the sellers directory. */
@Component({
  selector: "app-store-card",
  imports: [RouterLink, Icon, SellerLogo, SizedPipe, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let s = store();
    <a class="card" [routerLink]="i18n.path('stables', s.slug)">
      <div class="cover" [class.empty]="!s.cover">
        @if (s.cover) {
          <img
            [src]="s.cover | sized"
            [attr.srcset]="s.cover | srcset"
            sizes="(max-width: 640px) 92vw, 400px"
            alt=""
            width="560"
            height="240"
            loading="lazy"
          />
        }
      </div>
      <div class="body">
        <app-seller-logo [name]="s.name" [src]="s.avatar" [size]="64" />
        <h3>
          <span>{{ s.name }}</span>
          @if (s.verified) {
            <span class="verified" [title]="m.common.verified"
              ><app-icon name="shield" [size]="16" /><span class="sr-only">{{
                m.common.verified
              }}</span></span
            >
          }
        </h3>
        <p class="type">
          {{ m.sellerTypes[s.type] }}
          @if (s.country) {
            · <span aria-hidden="true">{{ flagOf(s.country) }}</span>
            {{ s.region ? s.region + ", " : "" }}{{ i18n.country(s.country) }}
          }
        </p>
        @if (s.tagline) {
          <p class="tagline" [attr.lang]="s.bioLanguage">{{ s.tagline }}</p>
        }
        <p class="counts">
          @if (s.horseCount) {
            <span class="chip">{{ m.sellers.horses(s.horseCount) }}</span>
          }
          <span class="chip">{{ m.sellers.forSale(s.listingCount) }}</span>
        </p>
      </div>
    </a>
  `,
  styles: `
    /* A light card, also when it sits on a dark band. */
    :host {
      --ink-2: #3e3931;
      --muted: #776f63;
      --line: #e2dbcd;
      --line-strong: #cfc5b3;
      color: var(--ink);
    }
    .card {
      position: relative;
      color: var(--ink);
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      border-radius: var(--radius-lg);
      transition:
        box-shadow 0.2s,
        border-color 0.2s;
    }
    .card:hover {
      border-color: transparent;
      box-shadow: var(--shadow);
    }
    .cover {
      aspect-ratio: 21 / 9;
      overflow: hidden;
      background: var(--surface-2);
    }
    .cover.empty {
      background:
        radial-gradient(circle at 85% 10%, rgb(234 209 161 / 35%), transparent 45%),
        linear-gradient(135deg, var(--brand), var(--forest-700));
    }
    .cover img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .card:hover .cover img {
      transform: scale(1.04);
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
      padding: 0 20px 20px;
    }
    app-seller-logo {
      margin-block: -32px 6px;
      position: relative;
    }
    h3 {
      display: flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-display);
      font-size: 1.55rem;
      font-weight: 400;
      letter-spacing: -0.01em;
    }
    .verified {
      display: inline-flex;
      color: var(--ok);
    }
    p {
      margin: 0;
    }
    .type {
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .tagline {
      font-size: var(--text-sm);
      color: var(--ink-2);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .counts {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-block-start: auto;
      padding-block-start: 10px;
    }
  `,
})
export class StoreCard {
  readonly store = input.required<StoreCardData>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
}
