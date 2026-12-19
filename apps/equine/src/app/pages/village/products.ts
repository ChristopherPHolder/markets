import { ChangeDetectionStrategy, Component, computed, effect, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { ProductQuery } from "../../../../shared/domain";
import {
  DEPARTMENTS,
  isDepartment,
  PRODUCT_SORTS,
  type ProductSort,
} from "../../../../shared/village";
import { apiResource } from "../../core/api-resource";
import { formText } from "../../core/forms";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { Pagination } from "../../ui/pagination";
import { ProductCard } from "../../ui/product-card";

/** Everything the village's stands sell, by department. */
@Component({
  selector: "app-village-products",
  imports: [RouterLink, Icon, Pagination, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let q = query();
    <div class="page-head">
      <div class="container">
        <p class="eyebrow">
          <a [routerLink]="i18n.path('village')">{{ m.village.title }}</a>
        </p>
        <h1>{{ q.department ? m.departments[q.department] : m.village.shopTitle }}</h1>
        <form class="searchbar" role="search" (submit)="submit($event)">
          <label class="sr-only" for="village-q">{{ m.search.searchLabel }}</label>
          <input
            id="village-q"
            name="q"
            class="input"
            type="search"
            [value]="q.q ?? ''"
            [placeholder]="m.village.searchPlaceholder"
          />
          <button class="btn btn-primary" type="submit" [attr.aria-label]="m.search.searchLabel">
            <app-icon name="search" [size]="18" />
          </button>
        </form>
      </div>
    </div>

    <div class="container section">
      <nav class="departments" [attr.aria-label]="m.village.departments">
        <a
          class="pill"
          [routerLink]="[]"
          [queryParams]="{ department: null, page: null }"
          queryParamsHandling="merge"
          [class.on]="!q.department"
        >
          {{ m.village.allDepartments }}
        </a>
        @for (d of departments; track d) {
          <a
            class="pill"
            [routerLink]="[]"
            [queryParams]="{ department: d, page: null }"
            queryParamsHandling="merge"
            [class.on]="q.department === d"
            >{{ m.departments[d] }}</a
          >
        }
      </nav>

      <div class="bar">
        <p class="count" aria-live="polite">
          @if (products.data(); as page) {
            {{ m.search.results(page.total) }}
          }
        </p>
        <label class="sort">
          <span>{{ m.search.sort }}</span>
          <select class="select" (change)="set('sort', $event)">
            @for (s of sorts; track s) {
              <option [value]="s" [selected]="s === (q.sort ?? 'featured')">
                {{ m.productSorts[s] }}
              </option>
            }
          </select>
        </label>
      </div>

      @if (products.data(); as page) {
        @if (page.items.length) {
          <div class="grid items">
            @for (p of page.items; track p.shop.slug + p.slug) {
              <app-product-card [product]="p" />
            }
          </div>
          <app-pagination [page]="page.page" [pages]="page.pages" />
        } @else {
          <div class="empty card">
            <p>{{ m.village.noProducts }}</p>
            <a class="btn btn-outline" [routerLink]="[]">{{ m.search.clear }}</a>
          </div>
        }
      } @else {
        <div class="grid items">
          @for (i of [1, 2, 3, 4, 5, 6, 7, 8]; track i) {
            <div class="skeleton card-skeleton"></div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .eyebrow a:hover {
      text-decoration: underline;
    }
    .departments {
      display: flex;
      gap: 8px;
      margin-block-end: 24px;
      padding-block-end: 4px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-block-end: 20px;
    }
    .count {
      margin: 0;
      color: var(--muted);
    }
    .sort {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .sort .select {
      border-radius: 999px;
    }
    .items {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
      gap: 32px 20px;
    }
    .card-skeleton {
      aspect-ratio: 4 / 5;
    }
    .empty {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding: 28px;
    }
    .empty p {
      margin: 0;
    }
  `,
})
export class VillageProducts {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly departments = DEPARTMENTS;
  protected readonly sorts = PRODUCT_SORTS;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly query = computed<ProductQuery>(() => {
    const p = this.params();
    const department = p.get("department");
    const sort = p.get("sort");
    const page = Number(p.get("page"));
    return {
      ...(p.get("q")?.trim() ? { q: p.get("q")!.trim() } : {}),
      ...(isDepartment(department) ? { department } : {}),
      ...((PRODUCT_SORTS as ReadonlyArray<string>).includes(sort ?? "")
        ? { sort: sort as ProductSort }
        : {}),
      ...(Number.isInteger(page) && page > 1 ? { page } : {}),
    };
  });

  protected readonly products = apiResource({
    params: () => this.query(),
    load: (client, query) => client.village.products({ query }),
  });

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      const q = this.query();
      seo.set({
        title: q.department ? this.m.departments[q.department] : this.m.village.shopTitle,
        description: this.m.village.lead,
        noindex: Boolean(q.q || q.sort || q.page),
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
