import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink } from "@angular/router";
import { filter, map } from "rxjs";
import { MAX_COMPARE } from "../../../shared/limits";
import { Compare } from "../core/compare";
import { SizedPipe } from "../core/image";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/** The horses picked for comparing, docked at the bottom of every page but the compare page. */
@Component({
  selector: "app-compare-tray",
  imports: [RouterLink, Icon, SizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <!-- Keeps the end of the page clear of the tray. -->
      <div class="spacer" aria-hidden="true"></div>
      <aside class="tray" [attr.aria-label]="m.title">
        <div class="container inner">
          <ul class="picks">
            @for (p of compare.picks(); track p.id) {
              <li>
                <span class="thumb">
                  @if (p.image) {
                    <img [src]="p.image | sized: 500" alt="" />
                  } @else {
                    <app-icon name="image" [size]="16" />
                  }
                </span>
                <button
                  class="drop"
                  type="button"
                  [attr.aria-label]="m.remove + ': ' + p.title"
                  [title]="p.title"
                  (click)="compare.remove(p.id)"
                >
                  <app-icon name="x" [size]="11" />
                </button>
              </li>
            }
          </ul>
          <p class="text" aria-live="polite">
            {{ compare.refused() ? m.full(max) : m.tray(compare.count()) }}
          </p>
          <div class="actions">
            <button class="btn btn-sm btn-glass clear" type="button" (click)="compare.clear()">
              {{ m.clear }}
            </button>
            <a
              class="btn btn-sm btn-primary"
              [routerLink]="i18n.path('compare')"
              [queryParams]="{ ids: ids() }"
            >
              <app-icon name="compare" [size]="15" /> {{ m.open }}
            </a>
          </div>
        </div>
      </aside>
    }
  `,
  styles: `
    .spacer {
      height: 84px;
    }
    .tray {
      position: fixed;
      inset-inline: 0;
      inset-block-end: 0;
      z-index: 25;
      padding-block: 12px calc(12px + env(safe-area-inset-bottom));
      background: rgb(15 27 21 / 94%);
      backdrop-filter: blur(12px);
      color: #fff;
      box-shadow: 0 -6px 24px rgb(0 0 0 / 18%);
    }
    .inner {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .picks {
      display: flex;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .picks li {
      position: relative;
    }
    .thumb {
      display: grid;
      place-items: center;
      width: 52px;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: var(--radius-xs);
      background: rgb(255 255 255 / 12%);
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .drop {
      position: absolute;
      inset-block-start: -6px;
      inset-inline-end: -6px;
      display: grid;
      place-items: center;
      width: 20px;
      height: 20px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: #fff;
      color: var(--ink);
      cursor: pointer;
    }
    .text {
      flex: 1;
      min-width: 0;
      margin: 0;
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .actions {
      display: flex;
      gap: 8px;
    }
    @media (max-width: 640px) {
      .inner {
        flex-wrap: wrap;
        gap: 10px;
      }
      .spacer {
        height: 124px;
      }
      .thumb {
        width: 44px;
      }
      .text {
        order: 3;
        flex-basis: 100%;
        font-size: var(--text-xs);
      }
      .actions {
        margin-inline-start: auto;
      }
    }
  `,
})
export class CompareTray {
  protected readonly compare = inject(Compare);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m.buyer.compare;
  protected readonly max = MAX_COMPARE;
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  protected readonly ids = computed(() =>
    this.compare
      .picks()
      .map((p) => p.id)
      .join(","),
  );
  /** Not on the compare page itself, which shows the same horses. */
  protected readonly visible = computed(
    () => this.compare.count() > 0 && !this.url().split("?")[0]!.endsWith("/compare"),
  );
}
