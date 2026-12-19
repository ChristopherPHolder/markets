import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { breedName } from "../../../../shared/vocabulary";
import { apiResource } from "../../core/api-resource";
import { age, sireLine } from "../../core/listing-text";
import { isNotFound } from "../../core/not-found";
import { injectResponseStatus } from "../../core/response-status";
import { I18n } from "../../i18n/i18n";
import { Gallery } from "../../ui/gallery";
import { EnquiryForm } from "../../ui/enquiry-form";
import { Heart } from "../../ui/heart";
import { Icon } from "../../ui/icon";
import { Pedigree } from "../../ui/pedigree";
import { ResultsTable } from "../../ui/results-table";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** A horse's profile in its seller's store: photos, pedigree, record, and its listing if for sale. */
@Component({
  selector: "app-horse-page",
  imports: [RouterLink, Gallery, Icon, Pedigree, ResultsTable, Heart, EnquiryForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (horse.data(); as h) {
      <a class="back" [routerLink]="context.path('horses')">
        <app-icon name="arrow-left" [size]="16" /> {{ m.store.tabs.horses }}
      </a>
      <header class="title">
        <p class="eyebrow">{{ m.roles[h.role] }}</p>
        <h1>{{ h.name }}</h1>
        @if (summary()) {
          <p class="summary">{{ summary() }}</p>
        }
      </header>

      <div class="layout">
        <div class="main">
          <div>
            <app-gallery [images]="h.images" [alt]="h.name" />
            @if (h.photoCredits.length) {
              <details class="credits">
                <summary>{{ m.listing.photoCredits }}</summary>
                <ul>
                  @for (c of h.photoCredits; track $index) {
                    <li>
                      <a [href]="c.source" rel="noopener" target="_blank">{{ c.author }}</a>,
                      {{ c.license }}
                    </li>
                  }
                </ul>
              </details>
            }
          </div>

          @if (h.description) {
            <section>
              <h2>{{ m.listing.description }}</h2>
              @if (h.language !== i18n.locale) {
                <p class="lang">
                  <app-icon name="globe" [size]="14" />
                  {{ m.listing.writtenIn(i18n.language(h.language)) }}
                </p>
              }
              <div class="prose" [attr.lang]="h.language">
                @for (p of paragraphs(); track $index) {
                  <p>{{ p }}</p>
                }
              </div>
            </section>
          }

          @if (h.sire || h.dam) {
            <section>
              <h2>{{ m.listing.pedigree }}</h2>
              <app-pedigree
                [sire]="h.sire"
                [dam]="h.dam"
                [sireSire]="h.sireSire"
                [sireDam]="h.sireDam"
                [damSire]="h.damSire"
                [damDam]="h.damDam"
                [damLine]="h.damLine"
              />
            </section>
          }

          <section>
            <h2>{{ m.horse.record }}</h2>
            @if (h.results.length) {
              <app-results-table [results]="h.results" />
            } @else {
              <p class="muted">{{ m.store.noResults }}</p>
            }
          </section>
        </div>

        <aside>
          <div class="card offer" [class.for-sale]="h.offer">
            @if (h.offer; as offer) {
              <span class="badge sale">{{ m.horse.forSale }}</span>
              <p class="price">
                {{
                  offer.price === null
                    ? m.common.priceOnRequest
                    : i18n.price(offer.price, offer.currency)
                }}
              </p>
              @if (i18n.converted(offer.price, offer.currency); as c) {
                <p class="muted">{{ c }}</p>
              }
              <a class="btn btn-primary btn-block" [routerLink]="i18n.path('listing', offer.slug)">
                {{ m.horse.viewListing }} <app-icon name="arrow-right" [size]="16" />
              </a>
            } @else {
              <span class="badge">{{ m.horse.notForSale }}</span>
            }
            @if (h.role === "stallion" && (h.studFee !== null || h.semen.length)) {
              <dl class="stud">
                <div>
                  <dt>{{ m.stallions.fee }}</dt>
                  <dd>
                    {{
                      h.studFee === null
                        ? m.stallions.feeOnRequest
                        : i18n.price(h.studFee, h.studCurrency ?? "EUR")
                    }}
                  </dd>
                </div>
                @if (h.semen.length) {
                  <div>
                    <dt>{{ m.stallions.semen }}</dt>
                    <dd>{{ semen() }}</dd>
                  </div>
                }
              </dl>
            }
            @if (h.resultCount) {
              <p class="stats">
                <span>{{ m.horse.starts(h.resultCount) }}</span>
                <span><app-icon name="trophy" [size]="18" /> {{ m.horse.wins(h.wins) }}</span>
              </p>
            }
            <app-heart
              kind="horse"
              variant="inline"
              [parent]="h.seller.slug"
              [slug]="h.slug"
              [status]="h.offer?.saleStatus ?? null"
              [label]="h.name"
            />
          </div>

          @if (h.role === "stallion") {
            <div class="card contact">
              <app-enquiry-form
                kind="horse"
                topic="stud"
                [slug]="h.slug"
                [parent]="h.seller.slug"
                [seller]="h.seller.name"
                [sellerSlug]="h.seller.slug"
                [demo]="context.store.data()?.demo ?? false"
              />
            </div>
          }

          <section class="panel details">
            <h2 class="eyebrow">{{ m.listing.details }}</h2>
            <dl class="facts">
              @for (fact of facts(); track fact.label) {
                <div>
                  <dt>{{ fact.label }}</dt>
                  <dd>{{ fact.value }}</dd>
                </div>
              }
            </dl>
          </section>
        </aside>
      </div>
    } @else if (missing()) {
      <section class="missing">
        <p class="eyebrow">404</p>
        <h1>{{ m.horse.notFound }}</h1>
        <a class="link" [routerLink]="context.path('horses')">{{ m.store.tabs.horses }}</a>
      </section>
    } @else {
      <div class="skeleton" style="height: 420px"></div>
    }
  `,
  styles: `
    .back {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--muted);
    }
    .back:hover {
      color: var(--ink);
    }
    .title {
      margin-block: 14px 24px;
    }
    .title h1 {
      margin-block-start: 6px;
      font-size: var(--display-lg);
      line-height: 0.98;
    }
    .summary {
      margin: 12px 0 0;
      font-size: var(--text-lg);
      color: var(--ink-2);
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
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
      margin-block-start: 8px;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .credits summary {
      cursor: pointer;
    }
    .credits a {
      text-decoration: underline;
    }
    .lang {
      display: inline-flex;
      gap: 6px;
      align-items: center;
      margin: 0 0 12px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .prose {
      max-width: 68ch;
      font-size: 1.05rem;
      line-height: 1.7;
      color: var(--ink-2);
    }
    .prose p {
      margin: 0 0 14px;
    }
    .muted {
      margin: 0;
      color: var(--muted);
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
      }
    }
    .contact {
      padding: 24px;
    }
    .offer app-heart {
      margin-block-start: 14px;
    }
    .offer {
      display: grid;
      justify-items: start;
      gap: 6px;
      padding: 24px;
      box-shadow: var(--shadow);
      border-color: transparent;
    }
    .offer .btn {
      margin-block-start: 12px;
    }
    .price {
      margin: 8px 0 0;
      font-family: var(--font-display);
      font-size: 2.4rem;
      line-height: 1;
    }
    .stats {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 20px;
      width: 100%;
      margin: 14px 0 0;
      padding-block-start: 16px;
      border-block-start: 1px solid var(--line);
      font-size: 1.05rem;
      font-weight: 600;
      line-height: 1.3;
    }
    .stats span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .stats app-icon {
      color: var(--accent);
    }
    .details {
      display: grid;
      gap: 14px;
    }
    .panel.details {
      padding: 22px 24px;
    }
    .details h2 {
      margin: 0;
      font-size: var(--text-xs);
      letter-spacing: 0.08em;
    }
    .stud {
      display: grid;
      gap: 8px;
      margin: 16px 0 0;
      padding-block-start: 14px;
      border-block-start: 1px solid var(--line);
    }
    .stud div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .stud dt {
      color: var(--muted);
    }
    .stud dd {
      margin: 0;
      font-weight: 600;
    }
    .facts {
      display: grid;
      gap: 0;
      margin: 0;
    }
    .facts div {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding-block: 9px;
      border-block-end: 1px solid var(--line-strong);
      font-size: var(--text-sm);
    }
    .facts div:last-child {
      border-block-end: 0;
      padding-block-end: 0;
    }
    .facts div:first-child {
      padding-block-start: 0;
    }
    dt {
      color: var(--muted);
    }
    dd {
      margin: 0;
      font-weight: 600;
      text-align: end;
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding-block: 48px;
    }
    .missing h1 {
      font-size: var(--display-md);
    }
  `,
})
export class HorsePage {
  /** From the URL, via the router's input binding. */
  readonly horseSlug = input.required<string>({ alias: "horse" });

  protected readonly context = inject(StoreContext);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;

  protected readonly horse = apiResource({
    params: () =>
      this.context.slug() ? { slug: this.context.slug(), horse: this.horseSlug() } : undefined,
    load: (client, params) => client.sellers.horse({ params }),
  });
  protected readonly missing = computed(() => isNotFound(this.horse.error()));
  protected readonly paragraphs = computed(() =>
    (this.horse.data()?.description ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );
  /** Breed, sex, age and height, in one line under the name. */
  protected readonly summary = computed(() => {
    const h = this.horse.data();
    if (!h) return "";
    return [
      sireLine(h),
      h.breed ? breedName(h.breed) : null,
      h.sex ? this.m.sexes[h.sex] : null,
      h.birthYear ? age(this.i18n, h.birthYear) : null,
      h.heightCm ? this.i18n.height(h.heightCm) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  });
  protected readonly semen = computed(() =>
    (this.horse.data()?.semen ?? []).map((kind) => this.m.semen[kind]).join(" · "),
  );
  protected readonly facts = computed(() => {
    const h = this.horse.data();
    if (!h) return [];
    const { m } = this;
    const rows: Array<[string, string | null]> = [
      [m.listing.breed, h.breed ? breedName(h.breed) : null],
      [m.listing.studbook, h.studbook],
      [m.listing.sex, h.sex ? m.sexes[h.sex] : null],
      [
        m.listing.age,
        h.birthYear ? `${age(this.i18n, h.birthYear)} (${m.listing.born(h.birthYear)})` : null,
      ],
      [m.listing.height, h.heightCm ? this.i18n.height(h.heightCm) : null],
      [m.listing.color, h.color ? m.colors[h.color] : null],
      [m.listing.competed, h.levelCm ? this.i18n.jump(h.levelCm) : null],
    ];
    return rows
      .filter((row): row is [string, string] => row[1] !== null)
      .map(([label, value]) => ({ label, value }));
  });

  constructor() {
    const setStatus = injectResponseStatus();
    effect(() => {
      if (this.missing()) setStatus(404);
    });
    storeSeo(() => {
      const h = this.horse.data();
      if (this.missing()) return { title: this.m.horse.notFound };
      return h
        ? { title: h.name, description: h.description, image: h.images[0] ?? null }
        : undefined;
    });
  }
}
