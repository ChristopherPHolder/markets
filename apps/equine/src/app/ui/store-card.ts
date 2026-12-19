import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { StoreCard as StoreCardData } from "../../../shared/domain";
import { flag, I18n } from "../i18n/i18n";
import { Icon } from "./icon";
import { SellerLogo } from "./seller-logo";

/** A store in the sellers directory. */
@Component({
  selector: "app-store-card",
  imports: [RouterLink, Icon, SellerLogo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let s = store();
    <a class="card" [routerLink]="i18n.path('sellers', s.slug)">
      <div class="cover">
        @if (s.cover) {
          <img [src]="s.cover" alt="" width="500" height="200" loading="lazy" />
        }
      </div>
      <div class="body">
        <app-seller-logo [name]="s.name" [src]="s.avatar" [size]="60" />
        <h3>
          {{ s.name }}
          @if (s.verified) {
            <span class="verified" [title]="m.common.verified"
              ><app-icon name="shield" [size]="16"
            /></span>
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
            <span>{{ m.sellers.horses(s.horseCount) }}</span>
          }
          <span>{{ m.sellers.forSale(s.listingCount) }}</span>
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
      transition: box-shadow 0.15s;
    }
    .card:hover {
      box-shadow: var(--shadow);
    }
    .cover {
      height: 110px;
      background: linear-gradient(135deg, var(--moss), var(--forest-700));
    }
    .cover img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .body {
      display: grid;
      gap: 6px;
      padding: 0 18px 18px;
    }
    app-seller-logo {
      margin-top: -30px;
    }
    h3 {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 1.15rem;
    }
    .verified {
      display: inline-flex;
      color: var(--ok);
    }
    p {
      margin: 0;
    }
    .type,
    .counts {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .tagline {
      font-size: 0.92rem;
    }
    .counts {
      display: flex;
      gap: 12px;
      margin-top: 4px;
      font-weight: 600;
      color: var(--moss);
    }
  `,
})
export class StoreCard {
  readonly store = input.required<StoreCardData>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
}
