import { ChangeDetectionStrategy, Component, computed, effect, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { SellerQuery } from "../../../shared/domain";
import { COUNTRIES, isCountry, SELLER_TYPES, type SellerType } from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { formText } from "../core/forms";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";
import { Pagination } from "../ui/pagination";
import { StoreCard } from "../ui/store-card";

/** The directory of stores: breeders, stables, dealers and shops. */
@Component({
  selector: "app-sellers",
  imports: [RouterLink, Icon, Pagination, StoreCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let query = this.query();
    <div class="head">
      <div class="container">
        <h1>{{ m.sellers.title }}</h1>
        <p class="lead">{{ m.sellers.lead }}</p>
        <form class="filters" role="search" (submit)="submit($event)">
          <label class="sr-only" for="sellers-q">{{ m.search.searchLabel }}</label>
          <input
            id="sellers-q"
            name="q"
            class="input"
            type="search"
            [value]="query.q ?? ''"
            [placeholder]="m.sellers.searchPlaceholder"
          />
          <label class="sr-only" for="sellers-type">{{ m.sellers.type }}</label>
          <select id="sellers-type" class="select" (change)="set('type', $event)">
            <option value="">{{ m.sellers.allTypes }}</option>
            @for (t of types; track t) {
              <option [value]="t" [selected]="t === query.type">{{ m.sellerTypes[t] }}</option>
            }
          </select>
          <label class="sr-only" for="sellers-country">{{ m.sellers.country }}</label>
          <select id="sellers-country" class="select" (change)="set('country', $event)">
            <option value="">{{ m.sellers.country }}: {{ m.common.any }}</option>
            @for (c of countries(); track c.value) {
              <option [value]="c.value" [selected]="c.value === query.country">
                {{ c.label }}
              </option>
            }
          </select>
          <button class="btn btn-primary" type="submit" [attr.aria-label]="m.search.searchLabel">
            <app-icon name="search" [size]="16" />
          </button>
        </form>
      </div>
    </div>

    <section class="container section results" aria-live="polite">
      @if (stores.data(); as page) {
        <p class="count">{{ m.sellers.results(page.total) }}</p>
        @if (page.items.length) {
          <div class="grid">
            @for (s of page.items; track s.slug) {
              <app-store-card [store]="s" />
            }
          </div>
          <app-pagination [page]="page.page" [pages]="page.pages" />
        } @else {
          <div class="empty card">
            <p>{{ m.sellers.noResults }}</p>
            <a class="btn btn-outline" [routerLink]="[]">{{ m.search.clear }}</a>
          </div>
        }
      } @else {
        <div class="grid">
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <div class="skeleton" style="height: 280px"></div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .head {
      padding-block: 40px 32px;
      background: var(--forest);
      color: #fff;
    }
    h1 {
      color: #fff;
      font-size: clamp(1.7rem, 4vw, 2.6rem);
    }
    .lead {
      max-width: 60ch;
      margin: 10px 0 20px;
      color: rgb(255 255 255 / 82%);
    }
    .filters {
      display: grid;
      grid-template-columns: 1fr 200px 220px auto;
      gap: 8px;
      max-width: 900px;
    }
    .filters .input,
    .filters .select {
      border: 0;
      color: var(--ink);
    }
    @media (max-width: 760px) {
      .filters {
        grid-template-columns: 1fr 1fr;
      }
      .filters .input {
        grid-column: 1 / -1;
      }
    }
    .results {
      padding-top: 28px;
    }
    .count {
      margin: 0 0 16px;
      font-weight: 600;
      color: var(--forest);
    }
    .empty {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding: 28px;
    }
  `,
})
export class Sellers {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly types = SELLER_TYPES;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly query = computed<SellerQuery>(() => {
    const p = this.params();
    const type = p.get("type");
    const country = p.get("country");
    const page = Number(p.get("page"));
    return {
      ...(p.get("q")?.trim() ? { q: p.get("q")!.trim() } : {}),
      ...((SELLER_TYPES as ReadonlyArray<string>).includes(type ?? "")
        ? { type: type as SellerType }
        : {}),
      ...(isCountry(country) ? { country } : {}),
      ...(Number.isInteger(page) && page > 1 ? { page } : {}),
    };
  });

  protected readonly stores = apiResource({
    params: () => this.query(),
    load: (client, query) => client.sellers.list({ query }),
  });

  protected readonly countries = computed(() =>
    COUNTRIES.map((code) => ({ value: code, label: this.i18n.country(code) })).sort((a, b) =>
      a.label.localeCompare(b.label, this.i18n.locale),
    ),
  );

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      seo.set({
        title: this.m.sellers.title,
        description: this.m.sellers.lead,
        noindex: Object.keys(this.query()).length > 0,
      });
    });
  }

  protected set(key: string, event: Event): void {
    this.navigate({ [key]: (event.target as HTMLSelectElement).value || null });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.navigate({ q: formText(new FormData(event.target as HTMLFormElement), "q") || null });
  }

  private navigate(changes: Readonly<Record<string, string | null>>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...changes, page: null },
      queryParamsHandling: "merge",
    });
  }
}
