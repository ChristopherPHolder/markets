import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Listing } from "../../../shared/domain";
import { breedName, LICENCES } from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { age, place } from "../core/listing-text";
import { isNotFound } from "../core/not-found";
import { injectResponseStatus } from "../core/response-status";
import { Seo } from "../core/seo";
import { flag, I18n } from "../i18n/i18n";
import { Gallery } from "../ui/gallery";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { Pedigree } from "../ui/pedigree";
import { toEur } from "../../../shared/currency";
import { CompareToggle } from "../ui/compare-toggle";
import { EnquiryForm } from "../ui/enquiry-form";
import { Heart } from "../ui/heart";
import { ResultsTable } from "../ui/results-table";
import { SellerLogo } from "../ui/seller-logo";

interface Fact {
  readonly label: string;
  readonly value: string;
}

@Component({
  selector: "app-listing-page",
  imports: [
    RouterLink,
    Gallery,
    Icon,
    ListingCard,
    Pedigree,
    ResultsTable,
    SellerLogo,
    Heart,
    CompareToggle,
    EnquiryForm,
  ],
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

            @if (l.traits.length) {
              <section>
                <h2>{{ m.listing.character }}</h2>
                <ul class="chips">
                  @for (t of l.traits; track t) {
                    <li><app-icon name="check" [size]="14" /> {{ m.traits[t] }}</li>
                  }
                </ul>
              </section>
            }

            @if (l.features.length) {
              <section>
                <h2>{{ m.listing.features }}</h2>
                <ul class="chips">
                  @for (f of l.features; track f) {
                    <li><app-icon name="check" [size]="14" /> {{ m.features[f] }}</li>
                  }
                </ul>
              </section>
            }

            @if (l.sire || l.dam) {
              <section>
                <h2>{{ m.listing.pedigree }}</h2>
                <app-pedigree
                  [sire]="l.sire"
                  [dam]="l.dam"
                  [sireSire]="l.sireSire"
                  [sireDam]="l.sireDam"
                  [damSire]="l.damSire"
                  [damDam]="l.damDam"
                  [damLine]="l.damLine"
                />
              </section>
            }

            @if (horse.data(); as h) {
              @if (h.results.length) {
                <section>
                  <h2>{{ m.listing.record }}</h2>
                  <app-results-table [results]="h.results.slice(0, 8)" />
                  <a
                    class="link more"
                    [routerLink]="i18n.path('stables', l.seller.slug, 'horses', h.slug)"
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
                  <span class="badge sample">{{ m.common.sample }}</span>
                }
              </div>
              <h1 [attr.lang]="l.language">{{ l.title }}</h1>
              @if (keyFigures().length) {
                <dl class="key">
                  @for (k of keyFigures(); track k.label) {
                    <div>
                      <dd>{{ k.value }}</dd>
                      <dt>{{ k.label }}</dt>
                    </div>
                  }
                </dl>
              }
              <p class="price">
                @if (l.price === null) {
                  {{ m.common.priceOnRequest }}
                } @else {
                  {{ i18n.price(l.price, l.currency) }}
                  @if (l.plusVat) {
                    <span class="vat">{{ m.common.plusVat }}</span>
                  }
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
              <div class="keep">
                <app-heart
                  kind="listing"
                  variant="inline"
                  [slug]="l.slug"
                  [price]="l.price === null ? null : toEur(l.price, l.currency)"
                  [status]="l.saleStatus"
                  [label]="l.title"
                />
                @if (l.category === "horses") {
                  <app-compare-toggle
                    variant="inline"
                    [id]="l.id"
                    [title]="l.title"
                    [image]="l.images[0] ?? null"
                  />
                }
              </div>
            </div>

            <div class="card seller">
              <p class="label">{{ m.listing.seller }}</p>
              <div class="who">
                <app-seller-logo [name]="l.seller.name" [src]="l.seller.avatar" [size]="52" />
                <div>
                  <p class="name">
                    <a [routerLink]="i18n.path('stables', l.seller.slug)">{{ l.seller.name }}</a>
                  </p>
                  @if (l.seller.verified) {
                    <span class="verified" [title]="m.common.verified">
                      <app-icon name="shield" [size]="15" /> {{ m.common.verified }}
                    </span>
                  }
                </div>
              </div>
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
              <a
                class="btn btn-outline btn-block store-link"
                [routerLink]="i18n.path('stables', l.seller.slug)"
              >
                {{ m.listing.visitStore }} <app-icon name="arrow-right" [size]="16" />
              </a>
              @if (l.demo) {
                <p class="small">{{ m.listing.demo }}</p>
              }
            </div>

            <div class="card contact" id="contact">
              <app-enquiry-form
                kind="listing"
                [slug]="l.slug"
                [topic]="l.category === 'horses' ? 'horse' : 'transport'"
                [seller]="l.seller.name"
                [sellerSlug]="l.seller.slug"
                [demo]="l.demo"
              />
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
      padding-block-start: 20px;
    }
    .crumbs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-block-end: 16px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .crumbs a:hover {
      color: var(--ink);
      text-decoration: underline;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(300px, 380px);
      gap: 32px 48px;
      align-items: start;
    }
    @media (max-width: 960px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .main {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 44px;
      min-width: 0;
    }
    h2 {
      margin-block-end: 14px;
      font-size: clamp(1.25rem, 2vw, 1.5rem);
    }
    .credits {
      margin-block-start: -36px;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .credits summary {
      cursor: pointer;
    }
    .credits ul {
      margin: 6px 0 0;
      padding-inline-start: 18px;
    }
    .credits a {
      text-decoration: underline;
    }
    .facts {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
      gap: 18px 24px;
      margin: 0;
      padding: 22px 24px;
      border-radius: var(--radius-lg);
      background: var(--surface);
    }
    dt {
      font-size: var(--text-xs);
      color: var(--muted);
    }
    dd {
      margin: 2px 0 0;
      font-weight: 600;
    }
    app-pedigree {
      display: block;
      max-width: 520px;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0 0 12px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .description {
      max-width: 68ch;
      font-size: 1.05rem;
      line-height: 1.7;
      color: var(--ink-2);
    }
    .description p {
      margin: 0 0 14px;
      white-space: pre-line;
    }
    aside {
      display: grid;
      gap: 20px;
      position: sticky;
      top: calc(var(--header-h) + 20px);
    }
    @media (max-width: 960px) {
      aside {
        position: static;
        grid-row: 1;
      }
    }
    .summary,
    .seller,
    .contact,
    .safety {
      padding: 24px;
    }
    .keep {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-block-start: 16px;
    }
    .summary {
      border-color: transparent;
      box-shadow: var(--shadow);
    }
    .badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-block-end: 12px;
    }
    .badges:empty {
      display: none;
    }
    .badge.sample {
      background: var(--surface);
      box-shadow: none;
    }
    h1 {
      font-size: var(--display-sm);
      line-height: 1.08;
    }
    .price {
      margin: 16px 0 0;
      font-family: var(--font-display);
      font-size: 2.6rem;
      line-height: 1;
    }
    .vat {
      font-family: var(--font);
      font-size: var(--text-sm);
      color: var(--muted);
      vertical-align: middle;
    }
    .key {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      margin: 18px 0 0;
      border-block: 1px solid var(--line);
    }
    .key div {
      display: flex;
      flex-direction: column-reverse;
      gap: 2px;
      padding: 12px 10px;
      border-inline-start: 1px solid var(--line);
    }
    .key div:first-child {
      padding-inline-start: 0;
      border-inline-start: 0;
    }
    .key dd {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.6rem;
      line-height: 1;
    }
    .key dt {
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .chips li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--line);
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .chips app-icon {
      color: var(--brand);
    }
    .converted {
      margin: 4px 0 0;
      color: var(--muted);
    }
    .place {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 16px 0 0;
      padding-block-start: 16px;
      border-block-start: 1px solid var(--line);
    }
    .meta,
    .muted {
      margin: 6px 0 0;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .label {
      margin: 0 0 12px;
      font-size: var(--text-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
    }
    .who {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-block-end: 12px;
    }
    .name {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.5rem;
      line-height: 1.1;
    }
    .name a:hover {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 4px;
    }
    .verified {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-block-start: 2px;
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--ok);
    }
    .seller .btn {
      margin-block-start: 16px;
    }
    .seller .store-link + .btn {
      margin-block-start: 8px;
    }
    .more {
      margin-block-start: 14px;
    }
    .small {
      margin: 10px 0 0;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .safety {
      background: var(--surface);
      border-color: transparent;
    }
    .safety h2 {
      margin-block-end: 10px;
      font-size: 1rem;
    }
    .safety ul {
      margin: 0;
      padding-inline-start: 18px;
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
    .safety li + li {
      margin-block-start: 6px;
    }
    .related {
      margin-block-start: clamp(48px, 7vw, 80px);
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
  protected readonly toEur = toEur;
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
  protected readonly keyFigures = computed(() => {
    const l = this.listing.data();
    return l ? this.keyFiguresOf(l) : [];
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

  /** The three figures a buyer looks at first, big in the summary card. */
  private keyFiguresOf(l: Listing): ReadonlyArray<Fact> {
    const { m, i18n } = this;
    const rows: Array<[string, string | null]> =
      l.category === "horses"
        ? [
            [m.listing.competed, l.levelCompetedCm ? i18n.jump(l.levelCompetedCm) : null],
            [m.listing.age, l.birthYear ? age(i18n, l.birthYear) : null],
            [m.listing.height, l.heightCm ? i18n.height(l.heightCm) : null],
          ]
        : [
            [m.listing.capacity, l.horseCapacity ? String(l.horseCapacity) : null],
            [m.listing.year, l.vehicleYear ? String(l.vehicleYear) : null],
            [m.listing.licence, l.vehicleType ? LICENCES[l.vehicleType] : null],
          ];
    return rows
      .filter((row): row is [string, string] => row[1] !== null)
      .map(([label, value]) => ({ label, value }));
  }

  private factsOf(l: Listing): ReadonlyArray<Fact> {
    const { m, i18n } = this;
    const yesNo = (value: boolean | null) =>
      value === null ? null : value ? m.listing.available : m.listing.notAvailable;
    const kg = (value: number | null) => (value === null ? null : `${i18n.number(value)} kg`);
    const rows: Array<[string, string | null]> =
      l.category === "horses"
        ? [
            [m.listing.horseName, l.horseName],
            [m.listing.breed, l.breed ? breedName(l.breed) : null],
            [m.listing.studbook, l.studbook],
            [m.listing.sex, l.sex ? m.sexes[l.sex] : null],
            [
              m.listing.age,
              l.birthYear ? `${age(i18n, l.birthYear)} (${m.listing.born(l.birthYear)})` : null,
            ],
            [m.listing.height, l.heightCm ? i18n.height(l.heightCm) : null],
            [m.listing.color, l.color ? m.colors[l.color] : null],
            [m.listing.competed, l.levelCompetedCm ? i18n.jump(l.levelCompetedCm) : null],
            [m.listing.schooled, l.levelSchooledCm ? i18n.jump(l.levelSchooledCm) : null],
            [
              m.listing.suitability,
              l.suitability.map((s) => m.suitabilities[s]).join(", ") || null,
            ],
            [
              m.listing.trial,
              l.trial === null ? null : l.trial ? m.listing.possible : m.listing.notAvailable,
            ],
            [m.listing.xrays, yesNo(l.xrays)],
            [m.listing.vetCheck, yesNo(l.vetCheck)],
            [m.listing.breeder, l.breeder],
          ]
        : [
            [m.listing.vehicleType, l.vehicleType ? m.vehicleType[l.vehicleType] : null],
            [m.listing.make, l.make],
            [m.listing.builder, l.builder],
            [m.listing.year, l.vehicleYear ? String(l.vehicleYear) : null],
            [
              m.listing.mileage,
              l.mileageKm === null ? null : m.common.km(i18n.number(l.mileageKm)),
            ],
            [m.listing.capacity, l.horseCapacity ? String(l.horseCapacity) : null],
            [m.listing.licence, l.vehicleType ? LICENCES[l.vehicleType] : null],
            [m.listing.gvw, kg(l.gvwKg)],
            [m.listing.payload, kg(l.payloadKg)],
            [m.listing.living, l.living ? m.living[l.living] : null],
            [m.listing.berths, l.berths ? String(l.berths) : null],
            [m.listing.condition, l.condition ? m.conditions[l.condition] : null],
          ];
    return rows
      .filter((row): row is [string, string] => row[1] !== null)
      .map(([label, value]) => ({ label, value }));
  }
}
