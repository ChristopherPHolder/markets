import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Listing } from "../../../shared/domain";
import { breedName } from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { age, place } from "../core/listing-text";
import { isNotFound } from "../core/not-found";
import { injectResponseStatus } from "../core/response-status";
import { Seo } from "../core/seo";
import { flag, I18n } from "../i18n/i18n";
import { Gallery } from "../ui/gallery";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { ResultsTable } from "../ui/results-table";

interface Fact {
  readonly label: string;
  readonly value: string;
}

@Component({
  selector: "app-listing-page",
  imports: [RouterLink, Gallery, Icon, ListingCard, ResultsTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (listing.data(); as l) {
      <div class="container page">
        <nav class="crumbs" [attr.aria-label]="m.listing.breadcrumb">
          <a [routerLink]="i18n.path()">{{ m.site.name }}</a>
          <app-icon name="chevron-right" [size]="14" />
          <a [routerLink]="i18n.path(l.category)">{{ m.categories[l.category] }}</a>
        </nav>

        <div class="layout">
          <div class="main">
            <app-gallery [images]="l.images" [alt]="l.title" />
            @if (l.photoCredits.length) {
              <details class="credits">
                <summary>{{ m.listing.photoCredits }}</summary>
                <ul>
                  @for (c of l.photoCredits; track $index) {
                    <li>
                      <a [href]="c.source" rel="noopener" target="_blank">{{ c.author }}</a>,
                      {{ c.license }}
                    </li>
                  }
                </ul>
              </details>
            }

            <section>
              <h2>{{ m.listing.details }}</h2>
              <dl class="facts">
                @for (fact of facts(); track fact.label) {
                  <div>
                    <dt>{{ fact.label }}</dt>
                    <dd>{{ fact.value }}</dd>
                  </div>
                }
              </dl>
            </section>

            @if (l.sire || l.dam) {
              <section>
                <h2>{{ m.listing.pedigree }}</h2>
                <div class="pedigree">
                  <div class="sire">
                    <span>{{ m.listing.sire }}</span>
                    <strong>{{ l.sire ?? "–" }}</strong>
                  </div>
                  <div class="dam">
                    <span>{{ m.listing.dam }}</span>
                    <strong>{{ l.dam ?? "–" }}</strong>
                  </div>
                  <div class="damsire">
                    <span>{{ m.listing.damSire }}</span>
                    <strong>{{ l.damSire ?? "–" }}</strong>
                  </div>
                </div>
              </section>
            }

            @if (horse.data(); as h) {
              @if (h.results.length) {
                <section>
                  <h2>{{ m.listing.record }}</h2>
                  <app-results-table [results]="h.results.slice(0, 8)" />
                  <a
                    class="link more"
                    [routerLink]="i18n.path('sellers', l.seller.slug, 'horses', h.slug)"
                    >{{ m.listing.horseProfile }}</a
                  >
                </section>
              }
            }

            <section>
              <h2>{{ m.listing.description }}</h2>
              @if (l.language !== i18n.locale) {
                <p class="lang">
                  <app-icon name="globe" [size]="14" />
                  {{ m.listing.writtenIn(i18n.language(l.language)) }}
                </p>
              }
              <div class="description" [attr.lang]="l.language">
                @for (p of paragraphs(); track $index) {
                  <p>{{ p }}</p>
                }
              </div>
            </section>
          </div>

          <aside>
            <div class="card summary">
              <div class="badges">
                @if (l.saleStatus !== "available") {
                  <span class="badge" [class]="l.saleStatus">{{
                    m.saleStatuses[l.saleStatus]
                  }}</span>
                }
                @if (l.demo) {
                  <span class="badge sample-dark">{{ m.common.sample }}</span>
                }
              </div>
              <h1 [attr.lang]="l.language">{{ l.title }}</h1>
              <p class="price">
                @if (l.price === null) {
                  {{ m.common.priceOnRequest }}
                } @else {
                  {{ i18n.price(l.price, l.currency) }}
                }
              </p>
              @if (i18n.converted(l.price, l.currency); as c) {
                <p class="converted">{{ c }}</p>
              }
              <p class="place">
                <app-icon name="pin" [size]="16" />
                <span aria-hidden="true">{{ flagOf(l.country) }}</span>
                {{ where() }}
              </p>
              <p class="meta">
                {{ m.listing.posted(i18n.date(l.createdAt)) }} · {{ m.listing.views(l.views) }}
              </p>
            </div>

            <div class="card seller">
              <p class="label">{{ m.listing.seller }}</p>
              <p class="name">
                <a [routerLink]="i18n.path('sellers', l.seller.slug)">{{ l.seller.name }}</a>
                @if (l.seller.verified) {
                  <span class="verified" [title]="m.common.verified">
                    <app-icon name="shield" [size]="16" /> {{ m.common.verified }}
                  </span>
                }
              </p>
              <p class="muted">
                {{ m.sellerTypes[l.seller.type] }}
                @if (l.seller.country) {
                  · <span aria-hidden="true">{{ flagOf(l.seller.country) }}</span>
                  {{ i18n.country(l.seller.country) }}
                }
              </p>
              @if (l.seller.languages.length) {
                <p class="muted">{{ m.listing.speaks }}: {{ speaks() }}</p>
              }
              <p class="muted">
                {{ m.listing.memberSince(i18n.month(l.seller.createdAt)) }} ·
                {{ m.common.listings(l.seller.listingCount) }}
              </p>
              <a class="link store-link" [routerLink]="i18n.path('sellers', l.seller.slug)">
                {{ m.listing.visitStore }}
              </a>
              <button class="btn btn-dark btn-block" type="button" disabled>
                <app-icon name="message" [size]="16" /> {{ m.listing.contact }}
              </button>
              <p class="small">{{ l.demo ? m.listing.demo : m.listing.contactSoon }}</p>
            </div>

            <div class="card safety">
              <h2>{{ m.listing.safetyTitle }}</h2>
              <ul>
                @for (tip of m.listing.safety; track $index) {
                  <li>{{ tip }}</li>
                }
              </ul>
            </div>
          </aside>
        </div>

        @if (related.data(); as items) {
          @if (items.length) {
            <section class="related">
              <h2>{{ m.listing.related }}</h2>
              <div class="grid">
                @for (r of items; track r.id) {
                  <app-listing-card [listing]="r" />
                }
              </div>
            </section>
          }
        }
      </div>
    } @else if (missing()) {
      <section class="container missing">
        <h1>{{ m.notFound.listingTitle }}</h1>
        <p>{{ m.notFound.listingText }}</p>
        <a class="btn btn-dark" [routerLink]="i18n.path('horses')">{{ m.categories.horses }}</a>
      </section>
    } @else {
      <div class="container page">
        <div class="skeleton" style="height: 480px; margin-top: 48px"></div>
      </div>
    }
  `,
  styles: `
    .page {
      padding-top: 20px;
    }
    .crumbs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 16px;
      font-size: 0.88rem;
      color: var(--muted);
    }
    .crumbs a:hover {
      color: var(--forest);
      text-decoration: underline;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 28px;
      align-items: start;
    }
    @media (max-width: 960px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
    .main {
      display: grid;
      gap: 28px;
      min-width: 0;
    }
    h2 {
      margin-bottom: 14px;
      font-size: 1.35rem;
    }
    .credits {
      margin-top: -16px;
      font-size: 0.8rem;
      color: var(--muted);
    }
    .credits summary {
      cursor: pointer;
    }
    .credits ul {
      margin: 6px 0 0;
      padding-left: 18px;
    }
    .credits a {
      text-decoration: underline;
    }
    .facts {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 1px;
      margin: 0;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--line);
    }
    .facts div {
      padding: 12px 14px;
      background: var(--paper);
    }
    dt {
      font-size: 0.78rem;
      color: var(--muted);
    }
    dd {
      margin: 2px 0 0;
      font-weight: 600;
      color: var(--forest);
    }
    .pedigree {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: auto auto;
      gap: 8px;
    }
    .pedigree div {
      display: grid;
      gap: 2px;
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      background: var(--paper);
      border: 1px solid var(--line);
    }
    .pedigree span {
      font-size: 0.78rem;
      color: var(--muted);
    }
    .sire {
      grid-row: span 2;
      align-content: center;
      border-left: 4px solid var(--forest) !important;
    }
    .dam {
      border-left: 4px solid var(--brass) !important;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0 0 10px;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .description p {
      margin: 0 0 12px;
      white-space: pre-line;
    }
    aside {
      display: grid;
      gap: 16px;
      position: sticky;
      top: 16px;
    }
    @media (max-width: 960px) {
      aside {
        position: static;
        grid-row: 1;
      }
    }
    .summary,
    .seller,
    .safety {
      padding: 20px;
    }
    .badges {
      display: flex;
      gap: 6px;
      margin-bottom: 8px;
    }
    .badge.sample-dark {
      background: var(--cream);
      color: var(--forest);
      border: 1px solid var(--line);
    }
    h1 {
      font-size: 1.6rem;
    }
    .price {
      margin: 12px 0 0;
      font-family: var(--font-display);
      font-size: 1.8rem;
      font-weight: 700;
      color: var(--forest);
    }
    .converted {
      margin: 0;
      color: var(--muted);
    }
    .place {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 12px 0 0;
    }
    .meta,
    .muted {
      margin: 6px 0 0;
      font-size: 0.85rem;
      color: var(--muted);
    }
    .label {
      margin: 0;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }
    .name {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: 4px 0 0;
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--forest);
    }
    .verified {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ok);
    }
    .seller .btn {
      margin-top: 16px;
    }
    .name a:hover {
      text-decoration: underline;
    }
    .store-link {
      display: inline-block;
      margin-top: 10px;
      font-size: 0.9rem;
    }
    .more {
      display: inline-block;
      margin-top: 12px;
    }
    .small {
      margin: 10px 0 0;
      font-size: 0.82rem;
      color: var(--muted);
    }
    .safety h2 {
      margin-bottom: 8px;
      font-size: 1.05rem;
    }
    .safety ul {
      margin: 0;
      padding-left: 18px;
      font-size: 0.88rem;
      color: var(--muted);
    }
    .safety li + li {
      margin-top: 6px;
    }
    .related {
      margin-top: 48px;
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding-block: 80px;
    }
  `,
})
export class ListingPage {
  /** From the URL, via the router's input binding. */
  readonly slug = input.required<string>();

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
  private readonly setStatus = injectResponseStatus();

  protected readonly listing = apiResource({
    params: () => this.slug(),
    load: (client, slug) => client.listings.get({ params: { slug } }),
  });
  protected readonly related = apiResource({
    params: () => this.slug(),
    load: (client, slug) => client.listings.related({ params: { slug } }),
  });
  protected readonly missing = computed(() => isNotFound(this.listing.error()));
  /** The horse's profile in its seller's store, for its competition record. */
  protected readonly horse = apiResource({
    params: () => {
      const l = this.listing.data();
      return l?.horseSlug ? { slug: l.seller.slug, horse: l.horseSlug } : undefined;
    },
    load: (client, params) => client.sellers.horse({ params }),
  });

  protected readonly paragraphs = computed(() =>
    (this.listing.data()?.description ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );
  protected readonly where = computed(() => {
    const l = this.listing.data();
    return l ? [l.city, place(this.i18n, l)].filter(Boolean).join(", ") : "";
  });
  protected readonly speaks = computed(() =>
    (this.listing.data()?.seller.languages ?? [])
      .map((code) => this.i18n.language(code))
      .join(", "),
  );
  protected readonly facts = computed(() => {
    const l = this.listing.data();
    return l ? this.factsOf(l) : [];
  });

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      if (this.missing()) {
        this.setStatus(404);
        seo.set({ title: this.m.notFound.listingTitle, noindex: true });
        return;
      }
      const l = this.listing.data();
      if (!l) return;
      const price =
        l.price === null ? this.m.common.priceOnRequest : this.i18n.price(l.price, l.currency);
      seo.set({
        title: l.title,
        description: `${price} · ${place(this.i18n, l)}. ${l.description}`,
        image: l.images[0] ?? null,
        type: "product",
        // Sample listings aren't real offers: keep them out of search results.
        noindex: l.demo,
        jsonLd: l.demo
          ? undefined
          : {
              "@context": "https://schema.org",
              "@type": "Product",
              name: l.title,
              description: l.description,
              image: l.images,
              ...(l.price === null
                ? {}
                : {
                    offers: {
                      "@type": "Offer",
                      price: l.price,
                      priceCurrency: l.currency,
                      availability:
                        l.saleStatus === "sold"
                          ? "https://schema.org/SoldOut"
                          : "https://schema.org/InStock",
                    },
                  }),
            },
      });
    });
  }

  private factsOf(l: Listing): ReadonlyArray<Fact> {
    const { m } = this;
    const yesNo = (value: boolean | null) =>
      value === null ? null : value ? m.listing.available : m.listing.notAvailable;
    const rows: Array<[string, string | null]> =
      l.category === "horses"
        ? [
            [m.listing.horseName, l.horseName],
            [m.listing.breed, l.breed ? breedName(l.breed) : null],
            [m.listing.studbook, l.studbook],
            [m.listing.sex, l.sex ? m.sexes[l.sex] : null],
            [
              m.listing.age,
              l.birthYear
                ? `${age(this.i18n, l.birthYear)} (${m.listing.born(l.birthYear)})`
                : null,
            ],
            [m.listing.height, l.heightCm ? this.i18n.height(l.heightCm) : null],
            [m.listing.color, l.color ? m.colors[l.color] : null],
            [m.listing.disciplines, l.disciplines.map((d) => m.disciplines[d]).join(", ") || null],
            [m.listing.level, l.level ? m.levels[l.level] : null],
            [
              m.listing.suitability,
              l.suitability.map((s) => m.suitabilities[s]).join(", ") || null,
            ],
            [m.listing.xrays, yesNo(l.xrays)],
            [m.listing.vetCheck, yesNo(l.vetCheck)],
          ]
        : [[m.listing.condition, l.condition ? m.conditions[l.condition] : null]];
    return rows
      .filter((row): row is [string, string] => row[1] !== null)
      .map(([label, value]) => ({ label, value }));
  }
}
