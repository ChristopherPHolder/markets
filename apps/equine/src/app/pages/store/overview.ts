import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { apiResource } from "../../core/api-resource";
import { I18n } from "../../i18n/i18n";
import { HorseCard } from "../../ui/horse-card";
import { Icon } from "../../ui/icon";
import { ListingCard } from "../../ui/listing-card";
import { PostCard } from "../../ui/post-card";
import { ResultsTable } from "../../ui/results-table";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** A store's front page: about, what's for sale, its horses, news and results. */
@Component({
  selector: "app-store-overview",
  imports: [RouterLink, HorseCard, Icon, ListingCard, PostCard, ResultsTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (context.store.data(); as s) {
      <div class="intro" [class.solo]="!s.bio">
        @if (s.bio) {
          <section class="about">
            <h2>{{ m.store.about }}</h2>
            @if (s.bioLanguage !== i18n.locale) {
              <p class="lang">
                <app-icon name="globe" [size]="14" />
                {{ m.listing.writtenIn(i18n.language(s.bioLanguage)) }}
              </p>
            }
            <div class="bio" [attr.lang]="s.bioLanguage">
              @for (p of paragraphs(); track $index) {
                <p>{{ p }}</p>
              }
            </div>
          </section>
        }
        <aside class="glance panel">
          <h2 class="eyebrow">{{ m.store.glance }}</h2>
          <dl class="stats">
            @for (stat of stats(); track stat.label) {
              <div>
                <dd>{{ i18n.number(stat.value) }}</dd>
                <dt>{{ stat.label }}</dt>
              </div>
            }
          </dl>
          @if (s.languages.length) {
            <p class="speaks">
              <app-icon name="message" [size]="15" />
              <span>{{ m.listing.speaks }}: {{ languages() }}</span>
            </p>
          }
        </aside>
      </div>

      @if (forSale.data()?.items?.length) {
        <section>
          <div class="section-head">
            <h2>{{ m.store.forSaleNow }}</h2>
            <a class="link" [routerLink]="context.path('for-sale')"
              >{{ m.store.seeAll }} <app-icon name="arrow-right" [size]="15"
            /></a>
          </div>
          <div class="grid rail-sm">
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
            <a class="link" [routerLink]="context.path('horses')"
              >{{ m.store.seeAll }} <app-icon name="arrow-right" [size]="15"
            /></a>
          </div>
          <div class="grid rail-sm">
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
            <a class="link" [routerLink]="context.path('news')"
              >{{ m.store.seeAll }} <app-icon name="arrow-right" [size]="15"
            /></a>
          </div>
          <div class="news">
            @for (p of posts.data()!.slice(0, 3); track p.slug; let first = $first) {
              <app-post-card [post]="p" [seller]="s.slug" [wide]="first" [class.lead]="first" />
            }
          </div>
        </section>
      }

      @if (results.data()?.length) {
        <section>
          <div class="section-head">
            <h2>{{ m.store.recentResults }}</h2>
            <a class="link" [routerLink]="context.path('results')"
              >{{ m.store.seeAll }} <app-icon name="arrow-right" [size]="15"
            /></a>
          </div>
          <app-results-table [results]="recentResults()" [seller]="s.slug" />
        </section>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: clamp(48px, 6vw, 72px);
    }
    .intro {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(260px, 340px);
      gap: 32px 56px;
      align-items: start;
    }
    .intro.solo {
      grid-template-columns: minmax(0, 1fr);
    }
    @media (max-width: 860px) {
      .intro {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .about h2 {
      margin-block-end: 12px;
      font-size: clamp(1.3rem, 2.2vw, 1.6rem);
    }
    .bio {
      max-width: 68ch;
      font-size: 1.05rem;
      line-height: 1.7;
      color: var(--ink-2);
    }
    .bio p {
      margin: 0 0 14px;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0 0 12px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .glance {
      display: grid;
      gap: 18px;
      padding: 24px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px 12px;
      margin: 0;
    }
    .stats div {
      display: flex;
      flex-direction: column;
    }
    .stats dd {
      margin: 0;
      font-size: 1.9rem;
      font-weight: 600;
      letter-spacing: -0.03em;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .stats dt {
      margin-block-start: 4px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .speaks {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      margin: 0;
      padding-block-start: 16px;
      border-block-start: 1px solid var(--line-strong);
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
    .speaks app-icon {
      margin-block-start: 2px;
    }
    .news {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
      gap: 28px;
    }
    .news .lead {
      grid-row: span 2;
    }
    @media (max-width: 860px) {
      .news {
        grid-template-columns: minmax(0, 1fr);
      }
      .news .lead {
        grid-row: auto;
      }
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

  protected readonly stats = computed(() => {
    const s = this.context.store.data();
    if (!s) return [];
    const { tabs } = this.m.store;
    return [
      { label: tabs.forSale, value: s.listingCount },
      { label: tabs.horses, value: s.horseCount },
      { label: tabs.results, value: s.resultCount },
      { label: tabs.news, value: s.postCount },
    ].filter((stat) => stat.value > 0);
  });
  protected readonly languages = computed(() =>
    (this.context.store.data()?.languages ?? []).map((l) => this.i18n.language(l)).join(", "),
  );
  protected readonly recentResults = computed(() => (this.results.data() ?? []).slice(0, 6));
  protected readonly paragraphs = computed(() =>
    (this.context.store.data()?.bio ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );

  constructor() {
    storeSeo(() => ({}));
  }
}
