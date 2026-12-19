import { ChangeDetectionStrategy, Component, computed, effect, inject } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { injectResponseStatus } from "../../core/response-status";
import { Seo } from "../../core/seo";
import { flag, I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { SellerLogo } from "../../ui/seller-logo";
import { headerOverPhoto } from "../../layout/header-theme";
import { StoreContext } from "./context";

/** A seller's store: its header and tabs around the current tab. */
@Component({
  selector: "app-store-layout",
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, SellerLogo],
  providers: [StoreContext],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (context.store.data(); as s) {
      <header class="store under-header" [class.has-cover]="s.cover">
        @if (s.cover) {
          <img
            class="backdrop"
            [src]="s.cover"
            alt=""
            width="1280"
            height="720"
            fetchpriority="high"
          />
        }
        <div class="container identity">
          <app-seller-logo [name]="s.name" [src]="s.avatar" [size]="logoSize" />
          <div class="titles">
            <p class="kind">
              {{ m.sellerTypes[s.type] }}
              @if (s.country) {
                <span class="dot" aria-hidden="true"></span>
                <span aria-hidden="true">{{ flagOf(s.country) }}</span> {{ place() }}
              }
            </p>
            <h1>{{ s.name }}</h1>
            @if (s.tagline) {
              <p class="tagline" [attr.lang]="s.bioLanguage">{{ s.tagline }}</p>
            }
            <ul class="meta">
              @if (s.verified) {
                <li class="verified">
                  <app-icon name="shield" [size]="15" /> {{ m.common.verified }}
                </li>
              }
              @if (s.founded) {
                <li><app-icon name="calendar" [size]="15" /> {{ m.store.since(s.founded) }}</li>
              }
              @if (s.languages.length) {
                <li><app-icon name="message" [size]="15" /> {{ languages() }}</li>
              }
            </ul>
          </div>
          @if (s.website) {
            <a
              class="btn btn-glass btn-sm website"
              [href]="s.website"
              rel="noopener nofollow"
              target="_blank"
            >
              <app-icon name="globe" [size]="15" /> {{ m.store.website }}
              <app-icon name="external" [size]="14" />
            </a>
          }
        </div>
        @if (s.coverCredit; as credit) {
          <a class="credit" [href]="credit.source" rel="noopener" target="_blank">
            {{ m.store.coverCredit }}: {{ credit.author }}, {{ credit.license }}
          </a>
        }
      </header>

      <nav class="tabs-bar" [attr.aria-label]="s.name">
        <div class="container tabs">
          <a
            [routerLink]="context.path()"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            >{{ m.store.tabs.overview }}</a
          >
          <a [routerLink]="context.path('for-sale')" routerLinkActive="active">
            {{ m.store.tabs.forSale }} <span class="count">{{ s.listingCount }}</span>
          </a>
          @if (s.horseCount) {
            <a [routerLink]="context.path('horses')" routerLinkActive="active">
              {{ m.store.tabs.horses }} <span class="count">{{ s.horseCount }}</span>
            </a>
          }
          @if (s.resultCount) {
            <a [routerLink]="context.path('results')" routerLinkActive="active">
              {{ m.store.tabs.results }} <span class="count">{{ s.resultCount }}</span>
            </a>
          }
          @if (s.postCount) {
            <a [routerLink]="context.path('news')" routerLinkActive="active">
              {{ m.store.tabs.news }} <span class="count">{{ s.postCount }}</span>
            </a>
          }
        </div>
      </nav>

      <div class="container body">
        @if (s.demo) {
          <p class="notice sample">{{ m.store.sample }}</p>
        }
        <router-outlet />
      </div>
    } @else if (context.missing()) {
      <section class="container missing">
        <p class="eyebrow">404</p>
        <h1>{{ m.store.notFound }}</h1>
        <a class="btn btn-dark" [routerLink]="i18n.path('sellers')">{{ m.sellers.title }}</a>
      </section>
    } @else {
      <div class="skeleton cover-skeleton"></div>
    }
  `,
  styles: `
    /* The cover: a full-bleed photo with the store's name set over it. */
    .store {
      position: relative;
      display: grid;
      align-items: end;
      min-height: clamp(420px, 68svh, 700px);
      color: #fff;
      isolation: isolate;
      overflow: hidden;
      background:
        radial-gradient(circle at 85% 10%, rgb(226 199 151 / 22%), transparent 45%),
        linear-gradient(135deg, var(--brand), var(--night));
    }
    .backdrop {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
      animation: settle 2.4s var(--ease) both;
    }
    @keyframes settle {
      from {
        transform: scale(1.06);
      }
    }
    .store::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(
        180deg,
        rgb(10 18 14 / 50%) 0%,
        rgb(10 18 14 / 0%) 28%,
        rgb(10 18 14 / 10%) 50%,
        rgb(10 18 14 / 78%) 100%
      );
    }
    .identity {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: end;
      gap: 16px 28px;
      padding-block: calc(var(--header-h) + 48px) clamp(36px, 5vw, 56px);
    }
    .kind {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      margin: 0 0 10px;
      font-size: var(--text-sm);
      font-weight: 500;
      color: rgb(255 255 255 / 85%);
    }
    .dot {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: currentColor;
      opacity: 0.6;
    }
    h1 {
      font-size: var(--display-lg);
      line-height: 0.95;
      letter-spacing: -0.02em;
      text-shadow: 0 2px 30px rgb(0 0 0 / 25%);
    }
    .tagline {
      max-width: 52ch;
      margin: 12px 0 0;
      font-family: var(--font-display);
      font-style: italic;
      font-size: clamp(1.2rem, 2vw, 1.55rem);
      line-height: 1.25;
      color: rgb(255 255 255 / 90%);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 18px 0 0;
      padding: 0;
      list-style: none;
    }
    .meta li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      background: rgb(255 255 255 / 14%);
      border: 1px solid rgb(255 255 255 / 22%);
      backdrop-filter: blur(8px);
      font-size: var(--text-xs);
      font-weight: 500;
    }
    .meta .verified {
      background: rgb(255 255 255 / 92%);
      color: var(--ok);
      font-weight: 600;
    }
    .credit {
      position: absolute;
      inset-inline-end: var(--gutter);
      inset-block-end: 12px;
      max-width: 60%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.68rem;
      color: rgb(255 255 255 / 60%);
    }
    .credit:hover {
      color: #fff;
      text-decoration: underline;
    }
    @media (max-width: 720px) {
      .identity {
        grid-template-columns: minmax(0, 1fr);
        gap: 14px;
      }
      app-seller-logo {
        --size: 72px !important;
      }
      .website {
        justify-self: start;
      }
      .credit {
        inset-inline-start: var(--gutter);
        max-width: none;
      }
    }
    .cover-skeleton {
      height: clamp(420px, 68svh, 700px);
      border-radius: 0;
    }

    .tabs-bar {
      position: sticky;
      top: var(--header-h);
      z-index: 10;
      background: rgb(246 243 236 / 90%);
      backdrop-filter: blur(14px);
      border-block-end: 1px solid var(--line);
    }
    @media (max-width: 1023px) {
      .tabs-bar {
        position: static;
      }
    }
    .tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tabs a {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      flex: none;
      padding: 18px 12px;
      font-size: 0.95rem;
      font-weight: 500;
      color: var(--muted);
      white-space: nowrap;
      transition: color 0.2s;
    }
    .tabs a:first-child {
      margin-inline-start: -12px;
    }
    .tabs a:hover {
      color: var(--ink);
    }
    .tabs a.active {
      color: var(--ink);
      font-weight: 600;
    }
    .tabs a.active::after {
      content: "";
      position: absolute;
      inset-inline: 12px;
      inset-block-end: -1px;
      height: 2px;
      background: var(--ink);
    }
    .count {
      min-width: 22px;
      padding: 1px 7px;
      border-radius: 999px;
      background: var(--surface);
      font-size: var(--text-xs);
      font-weight: 600;
      text-align: center;
      color: var(--ink-2);
    }
    .body {
      padding-block-start: clamp(32px, 5vw, 56px);
    }
    .sample {
      margin-block-end: 40px;
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 16px;
      padding-block: 96px;
    }
    .missing h1 {
      font-size: var(--display-lg);
    }
  `,
})
export class StoreLayout {
  protected readonly context = inject(StoreContext);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
  protected readonly logoSize = 104;

  protected readonly place = computed(() => {
    const s = this.context.store.data();
    return s
      ? [s.city, s.region, s.country ? this.i18n.country(s.country) : null]
          .filter(Boolean)
          .join(", ")
      : "";
  });

  protected readonly languages = computed(() =>
    (this.context.store.data()?.languages ?? []).map((l) => this.i18n.language(l)).join(", "),
  );

  constructor() {
    headerOverPhoto(() => this.context.store.hasValue());
    const setStatus = injectResponseStatus();
    const seo = inject(Seo);
    effect(() => {
      if (this.context.missing()) {
        setStatus(404);
        seo.set({ title: this.m.store.notFound, noindex: true });
      }
    });
  }
}
