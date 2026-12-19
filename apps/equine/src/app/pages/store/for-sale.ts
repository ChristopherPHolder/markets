import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { apiResource } from "../../core/api-resource";
import { I18n } from "../../i18n/i18n";
import { ListingCard } from "../../ui/listing-card";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** Everything the seller has for sale. */
@Component({
  selector: "app-store-for-sale",
  imports: [ListingCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (listings.data(); as page) {
      @if (page.items.length) {
        <div class="grid">
          @for (l of page.items; track l.id) {
            <app-listing-card [listing]="l" />
          }
        </div>
      } @else {
        <p class="empty">{{ m.store.noListings }}</p>
      }
    } @else {
      <div class="skeleton" style="height: 360px"></div>
    }
  `,
  styles: `
    .empty {
      color: var(--muted);
    }
  `,
})
export class StoreForSale {
  private readonly context = inject(StoreContext);
  protected readonly m = inject(I18n).m;

  protected readonly listings = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, seller) => client.listings.search({ query: { seller, perPage: 48 } }),
  });

  constructor() {
    storeSeo(() => ({ title: this.m.store.tabs.forSale }));
  }
}
