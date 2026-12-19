import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Icon } from "./icon";

/** Page links that keep the current query params and set `pagina`. */
@Component({
  selector: "app-pagination",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pages() > 1) {
      <nav aria-label="Paginación">
        <a
          class="page"
          [class.disabled]="page() <= 1"
          [routerLink]="[]"
          [queryParams]="{ pagina: page() - 1 > 1 ? page() - 1 : null }"
          queryParamsHandling="merge"
          aria-label="Página anterior"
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
              [queryParams]="{ pagina: p > 1 ? p : null }"
              queryParamsHandling="merge"
              >{{ p }}</a
            >
          }
        }
        <a
          class="page"
          [class.disabled]="page() >= pages()"
          [routerLink]="[]"
          [queryParams]="{ pagina: page() + 1 }"
          queryParamsHandling="merge"
          aria-label="Página siguiente"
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
      gap: 8px;
      margin-top: 36px;
    }
    .page,
    .gap {
      display: grid;
      place-items: center;
      min-width: 42px;
      height: 42px;
      padding: 0 10px;
      border-radius: var(--radius-sm);
      font-weight: 500;
    }
    .page {
      background: #fff;
      border: 1px solid var(--line);
      color: var(--navy);
    }
    .page:hover {
      border-color: var(--blue);
      color: var(--blue);
    }
    .page.current {
      background: var(--yellow);
      border-color: var(--yellow);
      color: var(--navy);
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
