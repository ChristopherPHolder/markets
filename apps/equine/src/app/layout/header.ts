import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { filter, map } from "rxjs";
import { CURRENCIES, type Currency } from "../../../shared/currency";
import { LOCALE_NAMES, LOCALES, switchLocale } from "../../../shared/locales";
import { HEIGHT_UNITS, type HeightUnit } from "../../../shared/units";
import { CATEGORIES } from "../../../shared/vocabulary";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";

@Component({
  selector: "app-header",
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <div class="container bar">
        <a class="logo" [routerLink]="i18n.path()" [attr.aria-label]="m.nav.home">
          <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="#c89b4a" />
            <path
              d="M9 7v9a7 7 0 0 0 14 0V7"
              fill="none"
              stroke="#1d3b2f"
              stroke-width="3.4"
              stroke-linecap="round"
            />
          </svg>
          <span>{{ m.site.name }}</span>
        </a>

        <div class="tools">
          <details class="menu">
            <summary [attr.aria-label]="m.nav.display">
              <app-icon name="sliders" [size]="16" />
              <span>{{ prefs().currency }} · {{ prefs().height }}</span>
            </summary>
            <div class="panel">
              <label class="field">
                <span>{{ m.nav.currency }}</span>
                <select class="select" (change)="setCurrency($event)">
                  @for (c of currencies; track c) {
                    <option [value]="c" [selected]="c === prefs().currency">{{ c }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ m.nav.height }}</span>
                <select class="select" (change)="setHeight($event)">
                  @for (u of heightUnits; track u) {
                    <option [value]="u" [selected]="u === prefs().height">
                      {{ m.nav.heightUnits[u] }}
                    </option>
                  }
                </select>
              </label>
            </div>
          </details>

          <details class="menu">
            <summary [attr.aria-label]="m.nav.language">
              <app-icon name="globe" [size]="16" />
              <span>{{ i18n.locale.toUpperCase() }}</span>
            </summary>
            <ul class="panel languages">
              @for (l of languages(); track l.code) {
                <li>
                  <!-- A full page load: each language's messages are loaded at start-up. -->
                  <a
                    [href]="l.href"
                    [attr.hreflang]="l.code"
                    [attr.lang]="l.code"
                    [attr.aria-current]="l.code === i18n.locale ? 'true' : null"
                    >{{ l.name }}</a
                  >
                </li>
              }
            </ul>
          </details>
        </div>
      </div>

      <nav class="container categories" [attr.aria-label]="m.nav.menu">
        @for (c of categories; track c) {
          <a [routerLink]="i18n.path(c)" routerLinkActive="active">{{ m.categories[c] }}</a>
        }
        <a [routerLink]="i18n.path('sellers')" routerLinkActive="active">{{ m.nav.sellers }}</a>
      </nav>
    </header>
  `,
  styles: `
    header {
      background: var(--forest);
      color: #fff;
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 64px;
    }
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-display);
      font-size: 1.5rem;
      font-weight: 700;
      color: #fff;
    }
    .tools {
      display: flex;
      gap: 8px;
    }
    .menu {
      position: relative;
    }
    summary {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 38px;
      padding: 0 12px;
      border: 1px solid rgb(255 255 255 / 25%);
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    summary:hover {
      border-color: var(--brass-200);
    }
    .panel {
      position: absolute;
      right: 0;
      top: calc(100% + 8px);
      z-index: 20;
      display: grid;
      gap: 12px;
      min-width: 220px;
      margin: 0;
      padding: 14px;
      list-style: none;
      background: var(--paper);
      color: var(--ink);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
    }
    .languages {
      gap: 2px;
      min-width: 180px;
      padding: 6px;
    }
    .languages a {
      display: block;
      padding: 8px 10px;
      border-radius: 6px;
    }
    .languages a:hover {
      background: var(--cream);
    }
    .languages a[aria-current] {
      font-weight: 700;
      color: var(--moss);
    }
    .categories {
      display: flex;
      gap: 4px;
      overflow-x: auto;
      scrollbar-width: none;
      padding-bottom: 10px;
    }
    .categories a {
      flex: none;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.92rem;
      color: rgb(255 255 255 / 85%);
    }
    .categories a:hover {
      color: #fff;
      background: rgb(255 255 255 / 8%);
    }
    .categories a.active {
      background: var(--brass);
      color: var(--forest-700);
      font-weight: 600;
    }
  `,
})
export class Header {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly prefs = this.i18n.preferences;
  protected readonly categories = CATEGORIES;
  protected readonly currencies = CURRENCIES;
  protected readonly heightUnits = HEIGHT_UNITS;

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** The current page in each language. */
  protected readonly languages = computed(() =>
    LOCALES.map((code) => ({
      code,
      name: LOCALE_NAMES[code],
      href: switchLocale(this.url(), code),
    })),
  );

  protected setCurrency(event: Event): void {
    this.i18n.setPreferences({ currency: (event.target as HTMLSelectElement).value as Currency });
  }

  protected setHeight(event: Event): void {
    this.i18n.setPreferences({ height: (event.target as HTMLSelectElement).value as HeightUnit });
  }
}
