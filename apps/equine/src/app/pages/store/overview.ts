import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { apiResource } from "../../core/api-resource";
import { I18n } from "../../i18n/i18n";
import { HorseCard } from "../../ui/horse-card";
import { ListingCard } from "../../ui/listing-card";
import { PostCard } from "../../ui/post-card";
import { ResultsTable } from "../../ui/results-table";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** A store's front page: about, what's for sale, its horses, news and results. */
@Component({
  selector: "app-store-overview",
  imports: [RouterLink, HorseCard, ListingCard, PostCard, ResultsTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (context.store.data(); as s) {
      @if (s.bio) {
        <section class="about">
          <h2>{{ m.store.about }}</h2>
          @if (s.bioLanguage !== i18n.locale) {
            <p class="lang">{{ m.listing.writtenIn(i18n.language(s.bioLanguage)) }}</p>
          }
          <div [attr.lang]="s.bioLanguage">
            @for (p of paragraphs(); track $index) {
              <p>{{ p }}</p>
            }
          </div>
        </section>
      }

      @if (forSale.data()?.items?.length) {
        <section>
          <div class="section-head">
            <h2>{{ m.store.forSaleNow }}</h2>
            <a class="link" [routerLink]="context.path('for-sale')">{{ m.store.seeAll }}</a>
          </div>
          <div class="grid">
            @for (l of forSale.data()!.items; track l.id) {
              <app-listing-card [listing]="l" />
            }
          </div>
        </section>
      }

      @if (horses.data()?.length) {
        <section>
          <div class="section-head">
            <h2>{{ m.store.ourHorses }}</h2>
            <a class="link" [routerLink]="context.path('horses')">{{ m.store.seeAll }}</a>
          </div>
          <div class="grid">
            @for (h of horses.data()!.slice(0, 4); track h.slug) {
              <app-horse-card [horse]="h" [seller]="s.slug" />
            }
          </div>
        </section>
      }

      @if (posts.data()?.length) {
        <section>
          <div class="section-head">
            <h2>{{ m.store.latestNews }}</h2>
            <a class="link" [routerLink]="context.path('news')">{{ m.store.seeAll }}</a>
          </div>
          <div class="grid">
            @for (p of posts.data()!.slice(0, 3); track p.slug) {
              <app-post-card [post]="p" [seller]="s.slug" />
            }
          </div>
        </section>
      }

      @if (results.data()?.length) {
        <section>
          <div class="section-head">
            <h2>{{ m.store.recentResults }}</h2>
            <a class="link" [routerLink]="context.path('results')">{{ m.store.seeAll }}</a>
          </div>
          <app-results-table [results]="recentResults()" [seller]="s.slug" />
        </section>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 44px;
    }
    h2 {
      font-size: 1.5rem;
    }
    .about {
      max-width: 72ch;
    }
    .about h2 {
      margin-bottom: 10px;
    }
    .about p {
      margin: 0 0 10px;
    }
    .lang {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .section-head {
      margin-bottom: 16px;
    }
  `,
})
export class StoreOverview {
  protected readonly context = inject(StoreContext);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;

  protected readonly forSale = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, seller) => client.listings.search({ query: { seller, perPage: 4 } }),
  });
  protected readonly horses = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, slug) => client.sellers.horses({ params: { slug } }),
  });
  protected readonly posts = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, slug) => client.sellers.posts({ params: { slug } }),
  });
  protected readonly results = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, slug) => client.sellers.results({ params: { slug } }),
  });

  protected readonly recentResults = computed(() => (this.results.data() ?? []).slice(0, 6));
  protected readonly paragraphs = computed(() =>
    (this.context.store.data()?.bio ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );

  constructor() {
    storeSeo(() => ({}));
  }
}
