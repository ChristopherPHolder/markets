import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/** Page links that keep the current query and set `page`. */
@Component({
  selector: "app-pagination",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pages() > 1) {
      <nav [attr.aria-label]="m.label">
        <a
          class="page"
          [class.disabled]="page() <= 1"
          [routerLink]="[]"
          [queryParams]="{ page: page() - 1 > 1 ? page() - 1 : null }"
          queryParamsHandling="merge"
          [attr.aria-label]="m.previous"
          [attr.aria-disabled]="page() <= 1"
        >
          <app-icon name="chevron-left" [size]="16" />
        </a>
        @for (p of items(); track $index) {
          @if (p === null) {
            <span class="gap">…</span>
          } @else {
            <a
              class="page"
              [class.current]="p === page()"
              [attr.aria-current]="p === page() ? 'page' : null"
              [routerLink]="[]"
              [queryParams]="{ page: p > 1 ? p : null }"
              queryParamsHandling="merge"
              >{{ p }}</a
            >
          }
        }
        <a
          class="page"
          [class.disabled]="page() >= pages()"
          [routerLink]="[]"
          [queryParams]="{ page: page() + 1 }"
          queryParamsHandling="merge"
          [attr.aria-label]="m.next"
          [attr.aria-disabled]="page() >= pages()"
        >
          <app-icon name="chevron-right" [size]="16" />
        </a>
      </nav>
    }
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
      margin-top: 32px;
    }
    .page,
    .gap {
      display: grid;
      place-items: center;
      min-width: 40px;
      height: 40px;
      padding: 0 10px;
      border-radius: var(--radius-sm);
      font-weight: 600;
    }
    .page {
      background: var(--paper);
      border: 1px solid var(--line);
      color: var(--forest);
    }
    .page:hover {
      border-color: var(--forest);
    }
    .page.current {
      background: var(--forest);
      border-color: var(--forest);
      color: #fff;
    }
    .page.disabled {
      pointer-events: none;
      opacity: 0.4;
    }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  protected readonly m = inject(I18n).m.pagination;

  /** 1 … 4 5 [6] 7 8 … 20 */
  protected readonly items = computed(() => {
    const page = this.page();
    const pages = this.pages();
    const out: Array<number | null> = [];
    for (let p = 1; p <= pages; p++) {
      if (p === 1 || p === pages || Math.abs(p - page) <= 2) out.push(p);
      else if (out[out.length - 1] !== null) out.push(null);
    }
    return out;
  });
}
