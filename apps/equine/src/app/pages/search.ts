import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { handsToCm } from "../../../shared/units";
import {
  BREEDS,
  type Category,
  CONDITIONS,
  DISCIPLINES,
  LEVELS,
  SEXES,
  SORTS,
  SUITABILITIES,
} from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { formText } from "../core/forms";
import { hasFilters, parseSearch } from "../core/search-query";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { Pagination } from "../ui/pagination";

interface Option {
  readonly value: string;
  readonly label: string;
}

const AGES = Array.from({ length: 26 }, (_, i) => i);

@Component({
  selector: "app-search",
  imports: [RouterLink, Icon, ListingCard, Pagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let query = this.query();
    @let horses = category() === "horses";
    <div class="page-head">
      <div class="container">
        <h1>{{ m.categoryTitles[category()] }}</h1>
        <form class="searchbar q" role="search" (submit)="submitQ($event)">
          <label class="sr-only" for="search-q">{{ m.search.searchLabel }}</label>
          <input
            id="search-q"
            name="q"
            class="input"
            type="search"
            [value]="query.q ?? ''"
            [placeholder]="m.search.searchPlaceholder"
          />
          <button class="btn btn-primary" type="submit" [attr.aria-label]="m.search.searchLabel">
            <app-icon name="search" [size]="18" />
          </button>
        </form>
      </div>
    </div>

    <div class="container layout">
      <section class="filters" [class.open]="filtersOpen()">
        <h2 class="title"><app-icon name="filter" [size]="16" /> {{ m.search.filters }}</h2>
        <button
          class="toggle"
          type="button"
          aria-controls="search-filters"
          [attr.aria-expanded]="filtersOpen()"
          (click)="filtersOpen.set(!filtersOpen())"
        >
          <app-icon name="filter" [size]="16" /> {{ m.search.filters }}
          <app-icon class="chevron" name="chevron-down" [size]="16" />
        </button>
        <div class="fields" id="search-filters">
          @if (horses) {
            <label class="field">
              <span>{{ m.search.breed }}</span>
              <select class="select" (change)="set('breed', $event)">
                <option value="">{{ m.common.any }}</option>
                @for (b of breeds(); track b.value) {
                  <option [value]="b.value" [selected]="b.value === query.breed">
                    {{ b.label }}
                  </option>
                }
              </select>
            </label>
            <label class="field">
              <span>{{ m.search.discipline }}</span>
              <select class="select" (change)="set('discipline', $event)">
                <option value="">{{ m.common.any }}</option>
                @for (d of disciplines(); track d.value) {
                  <option [value]="d.value" [selected]="d.value === query.discipline">
                    {{ d.label }}
                  </option>
                }
              </select>
            </label>
            <label class="field">
              <span>{{ m.search.sex }}</span>
              <select class="select" (change)="set('sex', $event)">
                <option value="">{{ m.common.any }}</option>
                @for (s of sexes; track s) {
                  <option [value]="s" [selected]="s === query.sex">{{ m.sexes[s] }}</option>
                }
              </select>
            </label>
            <fieldset class="field">
              <legend>{{ m.search.age }}</legend>
              <div class="range">
                <select
                  class="select"
                  [attr.aria-label]="m.search.from"
                  (change)="set('ageMin', $event)"
                >
                  <option value="">{{ m.search.from }}</option>
                  @for (a of ages; track a) {
                    <option [value]="a" [selected]="a === query.ageMin">{{ a }}</option>
                  }
                </select>
                <select
                  class="select"
                  [attr.aria-label]="m.search.to"
                  (change)="set('ageMax', $event)"
                >
                  <option value="">{{ m.search.to }}</option>
                  @for (a of ages; track a) {
                    <option [value]="a" [selected]="a === query.ageMax">{{ a }}</option>
                  }
                </select>
              </div>
            </fieldset>
            <fieldset class="field">
              <legend>{{ m.search.height }}</legend>
              <div class="range">
                <select
                  class="select"
                  [attr.aria-label]="m.search.from"
                  (change)="set('heightMin', $event)"
                >
                  <option value="">{{ m.search.from }}</option>
                  @for (h of heights(); track h.value) {
                    <option [value]="h.value" [selected]="+h.value === query.heightMin">
                      {{ h.label }}
                    </option>
                  }
                </select>
                <select
                  class="select"
                  [attr.aria-label]="m.search.to"
                  (change)="set('heightMax', $event)"
                >
                  <option value="">{{ m.search.to }}</option>
                  @for (h of heights(); track h.value) {
                    <option [value]="h.value" [selected]="+h.value === query.heightMax">
                      {{ h.label }}
                    </option>
                  }
                </select>
              </div>
            </fieldset>
          }

          <fieldset class="field">
            <legend>{{ m.search.price }} ({{ currency() }})</legend>
            <div class="range">
              <input
                class="input"
                type="number"
                min="0"
                inputmode="numeric"
                [placeholder]="m.search.min"
                [attr.aria-label]="m.search.min"
                [value]="query.priceMin ?? ''"
                (change)="setPrice('priceMin', $event)"
              />
              <input
                class="input"
                type="number"
                min="0"
                inputmode="numeric"
                [placeholder]="m.search.max"
                [attr.aria-label]="m.search.max"
                [value]="query.priceMax ?? ''"
                (change)="setPrice('priceMax', $event)"
              />
            </div>
          </fieldset>

          <label class="field">
            <span>{{ m.search.country }}</span>
            <select class="select" (change)="set('country', $event)">
              <option value="">{{ m.common.any }}</option>
              @for (c of countries(); track c.value) {
                <option [value]="c.value" [selected]="c.value === query.country">
                  {{ c.label }}
                </option>
              }
            </select>
          </label>

          @if (horses) {
            <label class="field">
              <span>{{ m.search.suitability }}</span>
              <select class="select" (change)="set('suitability', $event)">
                <option value="">{{ m.common.any }}</option>
                @for (s of suitabilities; track s) {
                  <option [value]="s" [selected]="s === query.suitability">
                    {{ m.suitabilities[s] }}
                  </option>
                }
              </select>
            </label>
            <label class="field">
              <span>{{ m.search.level }}</span>
              <select class="select" (change)="set('level', $event)">
                <option value="">{{ m.common.any }}</option>
                @for (l of levels; track l) {
                  <option [value]="l" [selected]="l === query.level">{{ m.levels[l] }}</option>
                }
              </select>
            </label>
            <label class="check">
              <input
                type="checkbox"
                [checked]="query.video === 'true'"
                (change)="toggle('video', $event)"
              />
              {{ m.search.withVideo }}
            </label>
            <label class="check">
              <input
                type="checkbox"
                [checked]="query.xrays === 'true'"
                (change)="toggle('xrays', $event)"
              />
              {{ m.search.withXrays }}
            </label>
          } @else {
            <label class="field">
              <span>{{ m.search.condition }}</span>
              <select class="select" (change)="set('condition', $event)">
                <option value="">{{ m.common.any }}</option>
                @for (c of conditions; track c) {
                  <option [value]="c" [selected]="c === query.condition">
                    {{ m.conditions[c] }}
                  </option>
                }
              </select>
            </label>
          }
          <label class="check">
            <input
              type="checkbox"
              [checked]="query.sold === 'true'"
              (change)="toggle('sold', $event)"
            />
            {{ m.search.includeSold }}
          </label>

          @if (filtered()) {
            <a class="link" [routerLink]="[]">{{ m.search.clear }}</a>
          }
        </div>
      </section>

      <section class="results" aria-live="polite">
        <div class="toolbar">
          <p class="count">
            @if (results.data(); as page) {
              {{ m.search.results(page.total) }}
            }
          </p>
          <label class="sort">
            <span>{{ m.search.sort }}</span>
            <select class="select" (change)="set('sort', $event)">
              @for (s of sorts; track s) {
                <option
                  [value]="s === 'newest' ? '' : s"
                  [selected]="s === (query.sort ?? 'newest')"
                >
                  {{ m.sorts[s] }}
                </option>
              }
            </select>
          </label>
        </div>

        @if (results.data(); as page) {
          @if (page.items.length) {
            <div class="grid">
              @for (listing of page.items; track listing.id) {
                <app-listing-card [listing]="listing" />
              }
            </div>
            <app-pagination [page]="page.page" [pages]="page.pages" />
          } @else {
            <div class="empty card">
              <p><strong>{{ m.search.noResults }}</strong></p>
              <p>{{ m.search.noResultsHint }}</p>
              <a class="btn btn-outline" [routerLink]="[]">{{ m.search.clear }}</a>
            </div>
          }
        } @else {
          <div class="grid">
            @for (i of [1, 2, 3, 4, 5, 6]; track i) {
              <div class="skeleton card-skeleton"></div>
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .q {
      max-width: 680px;
      margin-block-start: 20px;
    }
    .q > .btn {
      padding-inline: 16px;
    }
    .layout {
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      gap: 28px 40px;
      align-items: start;
      margin-block-start: 32px;
    }
    @media (max-width: 900px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .filters {
      position: sticky;
      top: calc(var(--header-h) + 20px);
      max-height: calc(100vh - var(--header-h) - 40px);
      overflow-y: auto;
      scrollbar-width: thin;
    }
    .toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 0;
      border: 0;
      background: none;
      font-weight: 600;
      cursor: pointer;
    }
    .chevron {
      margin-inline-start: auto;
      transition: transform 0.2s;
    }
    .open .chevron {
      transform: rotate(180deg);
    }
    .title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1rem;
    }
    @media (min-width: 901px) {
      .toggle {
        display: none;
      }
    }
    @media (max-width: 900px) {
      .filters {
        position: static;
        max-height: none;
        padding: 12px 16px;
        border: 1px solid var(--line-strong);
        border-radius: var(--radius);
      }
      .title {
        display: none;
      }
      .toggle {
        min-height: 28px;
      }
      .filters:not(.open) .fields {
        display: none;
      }
    }
    .fields {
      display: grid;
      gap: 16px;
      margin-block-start: 16px;
    }
    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-block-end: 6px;
      padding: 0;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--ink-2);
    }
    .range {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-block-end: 20px;
    }
    .count {
      margin: 0;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--muted);
    }
    .sort {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .sort .select {
      width: auto;
      min-height: 40px;
      border-radius: 999px;
    }
    .card-skeleton {
      aspect-ratio: 4 / 3;
    }
    .empty {
      display: grid;
      justify-items: start;
      gap: 4px;
      padding: 28px;
    }
    .empty p {
      margin: 0;
    }
    .empty .btn {
      margin-block-start: 12px;
    }
  `,
})
export class Search {
  /** From the URL (`/de/horses`), via the router's input binding. */
  readonly category = input.required<Category>();

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly sexes = SEXES;
  protected readonly levels = LEVELS;
  protected readonly suitabilities = SUITABILITIES;
  protected readonly conditions = CONDITIONS;
  protected readonly sorts = SORTS;
  protected readonly ages = AGES;
  /** On phones the filters fold away behind a button; on wide screens they are a sidebar. */
  protected readonly filtersOpen = signal(false);

  protected readonly query = computed(() => parseSearch(this.category(), this.params()));
  protected readonly filtered = computed(() => hasFilters(this.query()));
  protected readonly currency = computed(() => this.i18n.preferences().currency);

  protected readonly results = apiResource({
    params: () => this.query(),
    load: (client, query) => client.listings.search({ query }),
  });
  protected readonly facets = apiResource({
    params: () => true,
    load: (client) => client.listings.facets(),
  });

  /** Every breed, with how many listings it has. */
  protected readonly breeds = computed<ReadonlyArray<Option>>(() => {
    const counts = new Map((this.facets.data()?.breeds ?? []).map((b) => [b.value, b.count]));
    return [...BREEDS]
      .map((b) => ({
        value: b.slug,
        label: `${b.name}${counts.has(b.slug) ? ` (${counts.get(b.slug)})` : ""}`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, this.i18n.locale));
  });

  protected readonly disciplines = computed<ReadonlyArray<Option>>(() =>
    DISCIPLINES.map((d) => ({ value: d, label: this.m.disciplines[d] })).sort((a, b) =>
      a.label.localeCompare(b.label, this.i18n.locale),
    ),
  );

  /** Countries that have listings, by name in the page's language. */
  protected readonly countries = computed<ReadonlyArray<Option>>(() => {
    const listed = (this.facets.data()?.countries ?? []).map((c) => c.value);
    const selected = this.query().country;
    const codes = selected && !listed.includes(selected) ? [...listed, selected] : listed;
    return codes
      .map((code) => ({ value: code, label: this.i18n.country(code) }))
      .sort((a, b) => a.label.localeCompare(b.label, this.i18n.locale));
  });

  /** Height steps in the visitor's unit; values are centimetres. */
  protected readonly heights = computed<ReadonlyArray<Option>>(() => {
    if (this.i18n.preferences().height === "hh") {
      return Array.from({ length: 11 }, (_, i) => {
        const hands = 8 + i;
        return { value: String(handsToCm(hands)), label: `${hands}.0 hh` };
      });
    }
    return Array.from({ length: 23 }, (_, i) => {
      const cm = 80 + i * 5;
      return { value: String(cm), label: `${cm} cm` };
    });
  });

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      const category = this.category();
      const query = this.query();
      seo.set({
        title: this.m.categoryTitles[category],
        description: `${this.m.categoryTitles[category]}. ${this.m.site.description}`,
        // Free-text searches and deep pages aren't worth indexing.
        noindex: query.q !== undefined || (query.page ?? 1) > 1,
      });
    });
  }

  protected set(key: string, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value.trim();
    this.navigate({ [key]: value || null });
  }

  protected setPrice(key: "priceMin" | "priceMax", event: Event): void {
    const value = (event.target as HTMLInputElement).value.trim();
    this.navigate({ [key]: value || null, currency: this.currency() });
  }

  protected toggle(key: string, event: Event): void {
    this.navigate({ [key]: (event.target as HTMLInputElement).checked ? "true" : null });
  }

  protected submitQ(event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.navigate({ q: formText(data, "q") || null });
  }

  private navigate(changes: Readonly<Record<string, string | null>>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...changes, page: null },
      queryParamsHandling: "merge",
    });
  }
}
