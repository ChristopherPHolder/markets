import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { filter, map } from "rxjs";
import { CURRENCIES, type Currency } from "../../../shared/currency";
import { LOCALE_NAMES, LOCALES, switchLocale } from "../../../shared/locales";
import { HEIGHT_UNITS, type HeightUnit } from "../../../shared/units";
import { Auth } from "../core/auth";
import { Bag } from "../core/bag";
import { Unread } from "../core/unread";
import { Watchlist } from "../core/watchlist";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";
import { HeaderTheme } from "./header-theme";

@Component({
  selector: "app-header",
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <div class="container bar">
        <a class="logo" [routerLink]="i18n.path()" [attr.aria-label]="m.nav.home">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="var(--brand)" />
            <path d="M11.4 23.1A8 8 0 1 1 20.6 23.1" fill="none" stroke="#fff" stroke-width="4" />
            <g fill="var(--brand)">
              <circle cx="8" cy="16.5" r="1" />
              <circle cx="9.45" cy="11.9" r="1" />
              <circle cx="22.55" cy="11.9" r="1" />
              <circle cx="24" cy="16.5" r="1" />
            </g>
          </svg>
          <span>{{ m.site.name }}</span>
        </a>

        <nav class="categories" [attr.aria-label]="m.nav.menu">
          <a [routerLink]="i18n.path('horses')" routerLinkActive="active">{{
            m.categories.horses
          }}</a>
          <a [routerLink]="i18n.path('stallions')" routerLinkActive="active">{{
            m.nav.stallions
          }}</a>
          <a [routerLink]="i18n.path('transport')" routerLinkActive="active">{{
            m.categories.transport
          }}</a>
          <a [routerLink]="i18n.path('stables')" routerLinkActive="active">{{ m.nav.sellers }}</a>
          <a [routerLink]="i18n.path('village')" routerLinkActive="active">{{ m.village.title }}</a>
          <!-- On phones "Sell" joins the menu row; wider screens have it as a button. -->
          <a class="sell-link" [routerLink]="sellPath" routerLinkActive="active">{{
            m.account.nav.sell
          }}</a>
        </nav>

        <div class="tools">
          <a class="sell" [routerLink]="sellPath">
            <app-icon name="plus" [size]="15" /> {{ m.account.nav.sell }}
          </a>
          <details class="menu">
            <summary [attr.aria-label]="m.nav.language + ', ' + m.nav.display">
              <app-icon name="globe" [size]="16" />
              <span class="current">
                {{ i18n.locale.toUpperCase() }}
                <span class="sep" aria-hidden="true"></span>
                <span class="currency">{{ prefs().currency }}</span>
              </span>
            </summary>
            <div class="panel">
              <section>
                <h2>{{ m.nav.language }}</h2>
                <ul class="languages">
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
              </section>
              <section class="prefs">
                <h2>{{ m.nav.display }}</h2>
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
              </section>
            </div>
          </details>
          <a
            class="bag"
            [routerLink]="i18n.path('watchlist')"
            [attr.aria-label]="
              watchCount() ? m.buyer.heart.count(watchCount()) : m.buyer.watchlist.title
            "
            [title]="m.buyer.watchlist.title"
          >
            <app-icon name="heart" [size]="19" />
            @if (watchCount()) {
              <span class="count" aria-hidden="true">{{ watchCount() }}</span>
            }
          </a>
          <a
            class="bag"
            [routerLink]="i18n.path('bag')"
            [attr.aria-label]="bagCount() ? m.bag.count(bagCount()) : m.bag.title"
          >
            <app-icon name="bag" [size]="19" />
            @if (bagCount()) {
              <span class="count" aria-hidden="true">{{ bagCount() }}</span>
            }
          </a>
          @if (user(); as u) {
            <a
              class="round me"
              [routerLink]="i18n.path('account')"
              [attr.aria-label]="
                m.account.nav.account +
                ': ' +
                u.name +
                (unread() ? ', ' + m.buyer.messages.unread(unread()) : '')
              "
              [title]="u.name"
            >
              @if (u.avatar) {
                <img [src]="u.avatar" alt="" />
              } @else {
                <span aria-hidden="true">{{ initial(u.name) }}</span>
              }
              @if (unread()) {
                <span class="dot" aria-hidden="true"></span>
              }
            </a>
          } @else {
            <a
              class="round"
              [routerLink]="i18n.path('sign-in')"
              [attr.aria-label]="m.account.nav.signIn"
              [title]="m.account.nav.signIn"
            >
              <app-icon name="user" [size]="18" />
            </a>
          }
        </div>
      </div>
    </header>
  `,
  host: { "[class.over]": "overPhoto()" },
  styles: `
    header {
      position: sticky;
      top: 0;
      z-index: 30;
      height: var(--header-h);
      color: var(--ink);
      background: rgb(246 243 236 / 86%);
      backdrop-filter: saturate(160%) blur(16px);
      border-block-end: 1px solid var(--line);
    }
    /*
     * Over a full-bleed photo (home, stores) the header starts clear, with white
     * type, and turns solid over the first stretch of scrolling.
     */
    @supports (animation-timeline: scroll()) {
      :host(.over) header {
        animation: solidify linear both;
        animation-timeline: scroll(root);
        animation-range: 0 45vh;
      }
    }
    @keyframes solidify {
      from {
        color: #fff;
        background-color: rgb(246 243 236 / 0%);
        border-block-end-color: rgb(255 255 255 / 0%);
        backdrop-filter: none;
      }
      60% {
        color: #fff;
      }
      70% {
        color: var(--ink);
      }
      to {
        color: var(--ink);
        background-color: rgb(246 243 236 / 86%);
        border-block-end-color: var(--line);
      }
    }
    .bar {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "logo nav tools";
      align-items: center;
      gap: 0 32px;
      height: 100%;
    }
    .logo {
      grid-area: logo;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-display);
      font-size: 1.85rem;
      line-height: 1;
      letter-spacing: -0.01em;
    }
    .categories {
      grid-area: nav;
      display: flex;
      justify-content: center;
      gap: 2px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .categories a {
      position: relative;
      flex: none;
      padding: 10px 13px;
      border-radius: 999px;
      font-size: var(--text-sm);
      font-weight: 500;
      white-space: nowrap;
      opacity: 0.82;
      transition:
        opacity 0.2s,
        background-color 0.2s;
    }
    .categories a:hover {
      opacity: 1;
      background: color-mix(in srgb, currentColor 9%, transparent);
    }
    .categories a.active {
      opacity: 1;
      font-weight: 600;
    }
    .categories a.active::after {
      content: "";
      position: absolute;
      inset-inline: 13px;
      inset-block-end: 3px;
      height: 1.5px;
      border-radius: 2px;
      background: currentColor;
    }
    @media (max-width: 1023px) {
      .bar {
        /* minmax(0, …) keeps the menu row, which scrolls sideways, from widening the page. */
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: 62px 44px;
        grid-template-areas:
          "logo tools"
          "nav nav";
      }
      .logo {
        justify-self: start;
      }
      .categories {
        justify-content: start;
        align-self: start;
        margin-inline: calc(-1 * var(--gutter));
        padding-inline: calc(var(--gutter) - 13px);
      }
    }

    .tools {
      grid-area: tools;
      display: flex;
      align-items: center;
      gap: 8px;
      justify-self: end;
    }
    .menu {
      position: relative;
    }
    .sell {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 40px;
      padding: 0 16px;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: var(--text-sm);
      font-weight: 600;
      white-space: nowrap;
      transition: background-color 0.2s;
    }
    .sell:hover {
      background: #8c6230;
    }
    .categories .sell-link {
      display: none;
    }
    @media (max-width: 1023px) {
      .sell {
        display: none;
      }
      /* First in the row, so it is in view on a phone without scrolling. */
      .categories .sell-link {
        display: inline-block;
        order: -1;
        font-weight: 600;
        opacity: 1;
      }
    }
    /* Narrow phones: the currency moves into the menu, to leave room for the account. */
    @media (max-width: 420px) {
      .currency,
      .sep {
        display: none;
      }
      summary {
        padding: 0 12px;
      }
      .tools {
        gap: 6px;
      }
      .logo {
        gap: 8px;
        font-size: 1.55rem;
      }
    }
    .round {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      overflow: hidden;
      border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
      border-radius: 50%;
      transition: background-color 0.2s;
    }
    .round:hover {
      background: color-mix(in srgb, currentColor 9%, transparent);
    }
    .round.me {
      position: relative;
      overflow: visible;
      border: 0;
      background: var(--brand);
      color: #fff;
      font-weight: 600;
    }
    .round.me img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
    }
    .dot {
      position: absolute;
      inset-block-start: 0;
      inset-inline-end: 0;
      width: 11px;
      height: 11px;
      border: 2px solid var(--bg);
      border-radius: 50%;
      background: var(--accent);
    }
    .bag {
      position: relative;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
      border-radius: 50%;
      transition: background-color 0.2s;
    }
    .bag:hover {
      background: color-mix(in srgb, currentColor 9%, transparent);
    }
    .bag .count {
      position: absolute;
      inset-block-start: -4px;
      inset-inline-end: -4px;
      display: grid;
      place-items: center;
      min-width: 19px;
      height: 19px;
      padding-inline: 5px;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: 0.68rem;
      font-weight: 700;
    }
    summary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      padding: 0 15px;
      border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
      border-radius: 999px;
      font-size: var(--text-sm);
      font-weight: 600;
      cursor: pointer;
      list-style: none;
      transition: background-color 0.2s;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    summary:hover,
    .menu[open] summary {
      background: color-mix(in srgb, currentColor 9%, transparent);
    }
    .current {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .sep {
      width: 1px;
      height: 14px;
      background: color-mix(in srgb, currentColor 30%, transparent);
    }
    .panel {
      position: absolute;
      inset-inline-end: 0;
      top: calc(100% + 10px);
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      width: min(480px, calc(100vw - 2 * var(--gutter)));
      padding: 22px;
      color: var(--ink);
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
    }
    @media (max-width: 520px) {
      .panel {
        grid-template-columns: 1fr;
      }
    }
    h2 {
      margin-block-end: 8px;
      font-family: var(--font);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .languages {
      display: grid;
      gap: 2px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .languages a {
      display: block;
      padding: 7px 10px;
      border-radius: var(--radius-xs);
      font-size: var(--text-sm);
    }
    .languages a:hover {
      background: var(--surface);
    }
    .languages a[aria-current] {
      background: var(--surface);
      font-weight: 600;
    }
    .prefs {
      display: grid;
      align-content: start;
      gap: 14px;
    }
    .prefs h2 {
      margin: 0;
    }
  `,
})
export class Header {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly prefs = this.i18n.preferences;
  protected readonly bagCount = inject(Bag).count;
  protected readonly watchCount = inject(Watchlist).count;
  protected readonly unread = inject(Unread).total;
  protected readonly user = inject(Auth).user;
  protected readonly sellPath = this.i18n.path("account", "sell");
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

  /** Home and store pages open on a full-bleed photo that runs under the header. */
  protected readonly overPhoto = inject(HeaderTheme).overPhoto;

  /** The current page in each language. */
  protected readonly languages = computed(() =>
    LOCALES.map((code) => ({
      code,
      name: LOCALE_NAMES[code],
      href: switchLocale(this.url(), code),
    })),
  );

  protected initial(name: string): string {
    return (name.trim()[0] ?? "?").toUpperCase();
  }

  protected setCurrency(event: Event): void {
    this.i18n.setPreferences({ currency: (event.target as HTMLSelectElement).value as Currency });
  }

  protected setHeight(event: Event): void {
    this.i18n.setPreferences({ height: (event.target as HTMLSelectElement).value as HeightUnit });
  }
}
