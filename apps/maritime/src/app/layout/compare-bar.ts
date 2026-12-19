import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink } from "@angular/router";
import { filter, map } from "rxjs";
import { Compare } from "../core/saved-listings";
import { Icon } from "../ui/icon";

/**
 * Floating bar with the compare count and a link to `/comparar`, plus the compare notices
 * ("list is full"). Hidden on the compare page itself.
 */
@Component({
  selector: "app-compare-bar",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notice" role="status">
      @if (compare.notice(); as notice) {
        <p>
          {{ notice }}
          <button type="button" aria-label="Cerrar aviso" (click)="compare.dismissNotice()">
            <app-icon name="x" [size]="14" />
          </button>
        </p>
      }
    </div>
    @if (visible()) {
      <div class="bar">
        <app-icon name="compare" [size]="18" />
        <span>{{ compare.count() }} / {{ compare.max }} para comparar</span>
        <a class="btn btn-primary" routerLink="/comparar">Comparar</a>
        <button
          type="button"
          class="clear"
          aria-label="Vaciar comparación"
          title="Vaciar comparación"
          (click)="compare.clear()"
        >
          <app-icon name="x" [size]="16" />
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      position: fixed;
      right: 16px;
      bottom: 16px;
      left: 16px;
      z-index: 40;
      display: grid;
      justify-items: end;
      gap: 8px;
      pointer-events: none;
    }
    .notice p,
    .bar {
      pointer-events: auto;
      box-shadow:
        var(--shadow),
        0 2px 8px rgb(0 0 0 / 15%);
    }
    .notice p {
      display: flex;
      align-items: center;
      gap: 10px;
      max-width: 420px;
      margin: 0;
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      background: var(--ink);
      color: #fff;
      font-size: 0.9rem;
    }
    .notice button,
    .clear {
      display: grid;
      place-items: center;
      flex: none;
      padding: 4px;
      border: 0;
      border-radius: 50%;
      background: none;
      color: inherit;
      cursor: pointer;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 8px 8px 16px;
      border-radius: 999px;
      background: var(--navy);
      color: #fff;
      font-size: 0.9rem;
      font-weight: 500;
    }
    .bar .btn {
      min-height: 36px;
      padding: 0.4rem 1rem;
      border-radius: 999px;
    }
    .clear:hover {
      background: rgb(255 255 255 / 15%);
    }
  `,
})
export class CompareBar {
  protected readonly compare = inject(Compare);
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly visible = computed(
    () => this.compare.count() > 0 && !this.url().startsWith("/comparar"),
  );
}
