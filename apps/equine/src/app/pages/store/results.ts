import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { apiResource } from "../../core/api-resource";
import { I18n } from "../../i18n/i18n";
import { ResultsTable } from "../../ui/results-table";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** Competition results of all the seller's horses, newest first. */
@Component({
  selector: "app-store-results",
  imports: [ResultsTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (results.data(); as results) {
      @if (results.length) {
        <app-results-table [results]="results" [seller]="context.slug()" />
      } @else {
        <p class="empty">{{ m.store.noResults }}</p>
      }
    } @else {
      <div class="skeleton" style="height: 320px"></div>
    }
  `,
  styles: `
    .empty {
      color: var(--muted);
    }
  `,
})
export class StoreResults {
  protected readonly context = inject(StoreContext);
  protected readonly m = inject(I18n).m;

  protected readonly results = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, slug) => client.sellers.results({ params: { slug } }),
  });

  constructor() {
    storeSeo(() => ({ title: this.m.store.tabs.results }));
  }
}
