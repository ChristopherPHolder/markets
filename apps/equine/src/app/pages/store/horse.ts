import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { breedName } from "../../../../shared/vocabulary";
import { apiResource } from "../../core/api-resource";
import { age } from "../../core/listing-text";
import { isNotFound } from "../../core/not-found";
import { injectResponseStatus } from "../../core/response-status";
import { I18n } from "../../i18n/i18n";
import { Gallery } from "../../ui/gallery";
import { Icon } from "../../ui/icon";
import { ResultsTable } from "../../ui/results-table";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** A horse's profile in its seller's store: photos, pedigree, record, and its listing if for sale. */
@Component({
  selector: "app-horse-page",
  imports: [RouterLink, Gallery, Icon, ResultsTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (horse.data(); as h) {
      <div class="layout">
        <div class="main">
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

          @if (h.description) {
            <section>
              <h2>{{ m.listing.description }}</h2>
              @if (h.language !== i18n.locale) {
                <p class="lang">
                  <app-icon name="globe" [size]="14" />
                  {{ m.listing.writtenIn(i18n.language(h.language)) }}
                </p>
              }
              <div [attr.lang]="h.language">
                @for (p of paragraphs(); track $index) {
                  <p>{{ p }}</p>
                }
              </div>
            </section>
          }

          <section>
            <h2>{{ m.horse.record }}</h2>
            @if (h.results.length) {
              <p class="summary">
                {{ m.horse.starts(h.resultCount) }}
                @if (h.wins) {
                  · {{ m.horse.wins(h.wins) }}
                }
              </p>
              <app-results-table [results]="h.results" />
            } @else {
              <p class="muted">{{ m.store.noResults }}</p>
            }
          </section>
        </div>

        <aside class="card">
          <span class="badge role">{{ m.roles[h.role] }}</span>
          <h1>{{ h.name }}</h1>
          <dl class="facts">
            @for (fact of facts(); track fact.label) {
              <div>
                <dt>{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
              </div>
            }
          </dl>
          @if (h.sire || h.dam) {
            <div class="pedigree">
              <p><span>{{ m.listing.sire }}</span> <strong>{{ h.sire ?? "–" }}</strong></p>
              <p>
                <span>{{ m.listing.dam }}</span> <strong>{{ h.dam ?? "–" }}</strong>
                @if (h.damSire) {
                  <span>({{ m.listing.damSire }}: {{ h.damSire }})</span>
                }
              </p>
            </div>
          }
          @if (h.offer; as offer) {
            <div class="offer">
              <p class="status">{{ m.horse.forSale }}</p>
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
                {{ m.horse.viewListing }}
              </a>
            </div>
          } @else {
            <p class="status not">{{ m.horse.notForSale }}</p>
          }
        </aside>
      </div>
    } @else if (missing()) {
      <section class="missing">
        <h2>{{ m.horse.notFound }}</h2>
        <a class="link" [routerLink]="context.path('horses')">{{ m.store.tabs.horses }}</a>
      </section>
    } @else {
      <div class="skeleton" style="height: 420px"></div>
    }
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 340px;
      gap: 28px;
      align-items: start;
    }
    @media (max-width: 960px) {
      .layout {
        grid-template-columns: 1fr;
      }
      aside {
        grid-row: 1;
      }
    }
    .main {
      display: grid;
      gap: 28px;
      min-width: 0;
    }
    h2 {
      margin-bottom: 12px;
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
    .credits a {
      text-decoration: underline;
    }
    .lang,
    .muted,
    .summary {
      margin: 0 0 10px;
      font-size: 0.88rem;
      color: var(--muted);
    }
    .lang {
      display: inline-flex;
      gap: 6px;
      align-items: center;
    }
    section p {
      margin: 0 0 10px;
    }
    aside {
      display: grid;
      gap: 14px;
      padding: 20px;
      position: sticky;
      top: 16px;
    }
    .badge.role {
      justify-self: start;
    }
    h1 {
      font-size: 1.8rem;
    }
    .facts {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 16px;
      margin: 0;
    }
    dt {
      font-size: 0.75rem;
      color: var(--muted);
    }
    dd {
      margin: 0;
      font-weight: 600;
      color: var(--forest);
    }
    .pedigree {
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      background: var(--cream);
      font-size: 0.9rem;
    }
    .pedigree p {
      margin: 0;
    }
    .pedigree p + p {
      margin-top: 4px;
    }
    .pedigree span {
      color: var(--muted);
    }
    .offer {
      display: grid;
      gap: 4px;
      padding-top: 14px;
      border-top: 1px solid var(--line);
    }
    .offer p {
      margin: 0;
    }
    .offer .btn {
      margin-top: 10px;
    }
    .status {
      margin: 0;
      font-weight: 700;
      color: var(--ok);
    }
    .status.not {
      color: var(--muted);
    }
    .price {
      font-family: var(--font-display);
      font-size: 1.6rem;
      font-weight: 700;
      color: var(--forest);
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding-block: 40px;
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
      [m.listing.disciplines, h.disciplines.map((d) => m.disciplines[d]).join(", ") || null],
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
