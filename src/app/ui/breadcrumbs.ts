import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Icon } from "./icon";

export interface Crumb {
  readonly label: string;
  readonly path?: string;
  readonly query?: Readonly<Record<string, string>>;
}

@Component({
  selector: "app-breadcrumbs",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Migas de pan">
      <ol>
        <li><a routerLink="/">Inicio</a></li>
        @for (crumb of items(); track $index; let last = $last) {
          <li>
            <app-icon name="chevron-right" [size]="12" />
            @if (crumb.path && !last) {
              <a [routerLink]="crumb.path" [queryParams]="crumb.query">{{ crumb.label }}</a>
            } @else {
              <span [attr.aria-current]="last ? 'page' : null">{{ crumb.label }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 0.9rem;
    }
    li {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    app-icon {
      color: var(--yellow);
    }
    a:hover {
      text-decoration: underline;
    }
    span[aria-current] {
      color: var(--yellow);
    }
    /* One line that scrolls sideways: a listing's trail wrapped to five lines on phones. */
    @media (max-width: 760px) {
      ol {
        flex-wrap: nowrap;
        overflow-x: auto;
        white-space: nowrap;
        scrollbar-width: none;
      }
      ol::-webkit-scrollbar {
        display: none;
      }
      li {
        flex: none;
      }
    }
  `,
})
export class Breadcrumbs {
  readonly items = input<ReadonlyArray<Crumb>>([]);
}
