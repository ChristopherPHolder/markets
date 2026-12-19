import { ChangeDetectionStrategy, Component, computed, effect, inject } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { injectResponseStatus } from "../../core/response-status";
import { Seo } from "../../core/seo";
import { flag, I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { SellerLogo } from "../../ui/seller-logo";
import { StoreContext } from "./context";

/** A seller's store: its header and tabs around the current tab. */
@Component({
  selector: "app-store-layout",
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icon, SellerLogo],
  providers: [StoreContext],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (context.store.data(); as s) {
      <header class="store">
        <div class="cover">
          @if (s.cover) {
            <img [src]="s.cover" alt="" width="1280" height="320" fetchpriority="high" />
          }
          @if (s.coverCredit; as credit) {
            <a class="credit" [href]="credit.source" rel="noopener" target="_blank">
              {{ m.store.coverCredit }}: {{ credit.author }}, {{ credit.license }}
            </a>
          }
        </div>
        <div class="container identity">
          <app-seller-logo [name]="s.name" [src]="s.avatar" [size]="104" />
          <div class="titles">
            <h1>
              {{ s.name }}
              @if (s.verified) {
                <span class="verified"
                  ><app-icon name="shield" [size]="18" /> {{ m.common.verified }}</span
                >
              }
            </h1>
            @if (s.tagline) {
              <p class="tagline" [attr.lang]="s.bioLanguage">{{ s.tagline }}</p>
            }
            <p class="meta">
              <span>{{ m.sellerTypes[s.type] }}</span>
              @if (s.country) {
                <span>
                  <span aria-hidden="true">{{ flagOf(s.country) }}</span>
                  {{ place() }}
                </span>
              }
              @if (s.founded) {
                <span>{{ m.store.since(s.founded) }}</span>
              }
              @if (s.languages.length) {
                <span>{{ m.listing.speaks }}: {{ languages() }}</span>
              }
              @if (s.website) {
                <a class="link" [href]="s.website" rel="noopener nofollow" target="_blank">
                  <app-icon name="globe" [size]="14" /> {{ m.store.website }}
                </a>
              }
            </p>
          </div>
        </div>
        <nav class="container tabs" [attr.aria-label]="s.name">
          <a
            [routerLink]="context.path()"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            >{{ m.store.tabs.overview }}</a
          >
          <a [routerLink]="context.path('for-sale')" routerLinkActive="active">
            {{ m.store.tabs.forSale }} <span>{{ s.listingCount }}</span>
          </a>
          @if (s.horseCount) {
            <a [routerLink]="context.path('horses')" routerLinkActive="active">
              {{ m.store.tabs.horses }} <span>{{ s.horseCount }}</span>
            </a>
          }
          @if (s.resultCount) {
            <a [routerLink]="context.path('results')" routerLinkActive="active">
              {{ m.store.tabs.results }} <span>{{ s.resultCount }}</span>
            </a>
          }
          @if (s.postCount) {
            <a [routerLink]="context.path('news')" routerLinkActive="active">
              {{ m.store.tabs.news }} <span>{{ s.postCount }}</span>
            </a>
          }
        </nav>
      </header>
      <div class="container body">
        @if (s.demo) {
          <p class="notice sample">{{ m.store.sample }}</p>
        }
        <router-outlet />
      </div>
    } @else if (context.missing()) {
      <section class="container missing">
        <h1>{{ m.store.notFound }}</h1>
        <a class="btn btn-dark" [routerLink]="i18n.path('sellers')">{{ m.sellers.title }}</a>
      </section>
    } @else {
      <div class="skeleton" style="height: 320px; border-radius: 0"></div>
    }
  `,
  styles: `
    .store {
      background: var(--paper);
      border-bottom: 1px solid var(--line);
    }
    .cover {
      position: relative;
      height: clamp(140px, 24vw, 300px);
      background: linear-gradient(135deg, var(--moss), var(--forest-700));
    }
    .cover img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .credit {
      position: absolute;
      right: 8px;
      bottom: 6px;
      padding: 1px 6px;
      border-radius: 4px;
      background: rgb(0 0 0 / 45%);
      color: #fff;
      font-size: 0.68rem;
    }
    .identity {
      display: flex;
      gap: 20px;
      align-items: flex-end;
    }
    app-seller-logo {
      margin-top: -44px;
    }
    .titles {
      padding-top: 14px;
      min-width: 0;
    }
    h1 {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      font-size: clamp(1.6rem, 4vw, 2.4rem);
    }
    .verified {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-family: var(--font);
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--ok);
    }
    .tagline {
      margin: 4px 0 0;
      font-size: 1.05rem;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      margin: 8px 0 0;
      font-size: 0.88rem;
      color: var(--muted);
    }
    .meta a {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    @media (max-width: 640px) {
      .identity {
        flex-direction: column;
        align-items: flex-start;
        gap: 0;
      }
    }
    .tabs {
      display: flex;
      gap: 4px;
      margin-top: 18px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .tabs a {
      flex: none;
      padding: 12px 14px;
      border-bottom: 3px solid transparent;
      font-weight: 600;
      color: var(--muted);
    }
    .tabs a span {
      margin-left: 4px;
      font-size: 0.8rem;
      font-weight: 500;
    }
    .tabs a:hover {
      color: var(--forest);
    }
    .tabs a.active {
      border-color: var(--brass);
      color: var(--forest);
    }
    .body {
      padding-top: 28px;
    }
    .sample {
      margin: 0 0 24px;
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 16px;
      padding-block: 80px;
    }
  `,
})
export class StoreLayout {
  protected readonly context = inject(StoreContext);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;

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
