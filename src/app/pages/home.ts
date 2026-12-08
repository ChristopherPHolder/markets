import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import type { ListingQuery } from "../../../shared/domain";
import { apiResource } from "../core/api-resource";
import { paramsFromQuery } from "../core/search-params";
import { Seo } from "../core/seo";
import { QUICK_CATEGORIES, SITE } from "../core/site";
import { ContactBanner } from "../ui/contact-banner";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { UserCard } from "../ui/user-card";

interface RecentTab {
  readonly label: string;
  readonly query: Partial<ListingQuery>;
}

const RECENT_TABS: ReadonlyArray<RecentTab> = [
  { label: "Todo", query: {} },
  { label: "Lancha", query: { category: "lancha" } },
  { label: "Yate", query: { category: "yate" } },
  { label: "Motores", query: { type: "motores" } },
  { label: "Velero", query: { category: "velero" } },
];

@Component({
  selector: "app-home",
  imports: [RouterLink, FormsModule, Icon, ListingCard, UserCard, ContactBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <div class="container">
        <h1 class="sr-only">Mexico Marino: lanchas, yates y embarcaciones en venta</h1>
        <div class="search">
          <span class="tab">Venta embarcaciones</span>
          <form class="search-box" (ngSubmit)="search()">
            <label class="sr-only" for="brand">Marca Embarcacion</label>
            <select id="brand" class="select" name="brand" [(ngModel)]="brand">
              <option value="">Marca Embarcacion</option>
              @for (o of facets.data()?.brands ?? []; track o.value) {
                <option [value]="o.value">{{ o.label }} ({{ o.count }})</option>
              }
            </select>
            <label class="sr-only" for="boatType">Tipo de Embarcacion</label>
            <select id="boatType" class="select" name="boatType" [(ngModel)]="boatType">
              <option value="">Tipo de Embarcacion</option>
              @for (o of facets.data()?.boatTypes ?? []; track o.value) {
                <option [value]="o.value">{{ o.label }} ({{ o.count }})</option>
              }
            </select>
            <label class="sr-only" for="state">Ubicación</label>
            <select id="state" class="select" name="state" [(ngModel)]="state">
              <option value="">Ubicación</option>
              @for (o of facets.data()?.states ?? []; track o.value) {
                <option [value]="o.value">{{ o.label }} ({{ o.count }})</option>
              }
            </select>
            <button type="submit" class="btn btn-primary go" aria-label="Buscar">
              <app-icon name="search" [size]="20" />
            </button>
          </form>
          <p class="quick">
            <span>En venta:</span>
            @for (link of quick; track link.label; let last = $last) {
              <span class="quick-item">
                <a [routerLink]="link.path" [queryParams]="link.query">{{ link.label }}</a>
                @if (!last) {
                  <span aria-hidden="true">,</span>
                }
              </span>
            }
          </p>
        </div>
      </div>
    </section>

    <div class="cta-band">
      <a routerLink="/panel/create" class="btn btn-primary">
        ¡Anuncia tu embarcacion Sin Costo! <app-icon name="plus" [size]="16" />
      </a>
    </div>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Destacados</span>
            <h2>Embarcaciones en venta que te pueden interesar</h2>
          </div>
        </div>
        <div class="grid grid-4">
          @for (l of featured.data()?.items ?? []; track l.id; let i = $index) {
            <app-listing-card [listing]="l" variant="featured" [eager]="i < 4" />
          } @empty {
            @for (i of placeholders(8); track i) {
              <div class="skeleton card-skeleton"></div>
            }
          }
        </div>
        <div class="center">
          <a routerLink="/clasificados/embarcaciones-venta" class="btn btn-primary">
            Buscar Embarcacion <app-icon name="chevron-right" [size]="16" />
          </a>
        </div>
      </div>
    </section>

    <section class="section brokers">
      <div class="container brokers-grid">
        <div class="brokers-intro">
          <span class="eyebrow">Los Mejores Brokers y Distribuidores!</span>
          <h2>Brokers y Distribuidores</h2>
          <p>Nuestros Brokers te ayudaran a encontrar la embarcacion en venta ideal para ti!</p>
          <a routerLink="/brokers" class="btn btn-primary">
            Ver Todo <app-icon name="arrow-right" [size]="16" />
          </a>
        </div>
        <div class="grid grid-4">
          @for (u of (brokers.data() ?? []).slice(0, 8); track u.id) {
            <app-user-card [user]="u" />
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Publicaciones recien agregadas</span>
            <h2>Lo más reciente</h2>
          </div>
          <div class="tabs" role="tablist" aria-label="Filtrar por categoría">
            @for (t of tabs; track t.label; let i = $index) {
              <button
                type="button"
                role="tab"
                class="btn btn-ghost"
                [class.active]="tab() === i"
                [attr.aria-selected]="tab() === i"
                (click)="tab.set(i)"
              >
                {{ t.label }}
              </button>
            }
            <a
              routerLink="/clasificados"
              [queryParams]="recentLinkParams()"
              class="btn btn-primary"
            >
              Ver todo <app-icon name="arrow-right" [size]="16" />
            </a>
          </div>
        </div>
        <div class="grid grid-5">
          @for (l of recent.data()?.items ?? []; track l.id) {
            <app-listing-card [listing]="l" />
          } @empty {
            @if (recent.isLoading()) {
              @for (i of placeholders(10); track i) {
                <div class="skeleton card-skeleton"></div>
              }
            } @else {
              <p>No hay publicaciones en esta categoría todavía.</p>
            }
          }
        </div>
      </div>
    </section>

    <section class="section market">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Articulos</span>
            <h2>Market Marino</h2>
          </div>
          <div class="tabs">
            <a routerLink="/clasificados/articulos-marinos" class="btn btn-blue"
              >Articulos Marinos</a
            >
            <a routerLink="/clasificados/motores" class="btn btn-blue">Motores</a>
            <a routerLink="/clasificados/articulos-marinos" class="btn btn-primary">
              Ver todo <app-icon name="arrow-right" [size]="16" />
            </a>
          </div>
        </div>
        <div class="grid grid-5">
          @for (l of market.data()?.items ?? []; track l.id) {
            <app-listing-card [listing]="l" />
          }
        </div>
      </div>
    </section>

    <app-contact-banner />
  `,
  styles: `
    .hero {
      position: relative;
      padding-block: 80px 110px;
      background:
        linear-gradient(rgb(0 30 80 / 15%), rgb(0 30 80 / 15%)),
        url("/images/hero-cancun.webp") center / cover;
    }
    .search {
      max-width: 880px;
    }
    .tab {
      display: inline-block;
      position: relative;
      padding: 12px 20px 16px;
      border-radius: var(--radius-sm) var(--radius-sm) 0 0;
      background: #fff;
      color: var(--navy);
      font-weight: 500;
    }
    .tab::after {
      content: "";
      position: absolute;
      left: 50%;
      bottom: 6px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--yellow);
    }
    .search-box {
      display: grid;
      grid-template-columns: repeat(3, 1fr) auto;
      gap: 12px;
      padding: 12px;
      border-radius: 0 var(--radius) var(--radius) var(--radius);
      background: #fff;
      box-shadow: var(--shadow);
    }
    .search-box .select {
      min-height: 50px;
      background-color: #fff;
    }
    .go {
      width: 58px;
      min-height: 50px;
      padding: 0;
      border-radius: 50%;
    }
    .quick {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 18px 0 0;
      color: #fff;
      font-size: 0.85rem;
      text-shadow: 0 1px 2px rgb(0 0 0 / 40%);
    }
    .quick > span:first-child {
      color: var(--yellow);
    }
    .quick-item {
      display: inline-flex;
    }
    .quick a:hover {
      color: var(--yellow);
    }
    .cta-band {
      display: flex;
      justify-content: center;
      background: var(--ice);
      height: 40px;
    }
    .cta-band .btn {
      transform: translateY(-50%);
      box-shadow: var(--shadow);
    }
    .grid {
      display: grid;
      gap: 16px;
    }
    .grid-4 {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    .grid-5 {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
    .card-skeleton {
      aspect-ratio: 3 / 4;
    }
    .center {
      display: flex;
      justify-content: center;
      margin-top: 40px;
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .brokers {
      background: #fff;
    }
    .brokers-grid {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 40px;
      align-items: center;
    }
    .brokers-intro h2 {
      margin: 14px 0 8px;
      font-size: clamp(1.6rem, 3vw, 2.2rem);
    }
    .brokers-intro p {
      margin: 0 0 24px;
      color: var(--blue);
    }
    .market {
      background: var(--ice);
    }
    @media (max-width: 1100px) {
      .grid-5 {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .grid-4 {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .brokers-grid {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 760px) {
      .search-box {
        grid-template-columns: 1fr;
      }
      .go {
        width: 100%;
        border-radius: var(--radius-sm);
      }
      /* One row per section that scrolls sideways, instead of a column of full-width cards
         (that made the page ~19,000px tall on phones). The next card peeks in at the edge. */
      .grid-4,
      .grid-5 {
        grid-template-columns: none;
        grid-auto-flow: column;
        grid-auto-columns: 45%;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scroll-padding-inline: 16px;
        margin-inline: -16px;
        padding: 4px 16px 12px;
        scrollbar-width: none;
      }
      .grid-4::-webkit-scrollbar,
      .grid-5::-webkit-scrollbar {
        display: none;
      }
      .grid > * {
        scroll-snap-align: start;
      }
      .center {
        margin-top: 24px;
      }
    }
    @media (max-width: 480px) {
      .grid-4,
      .grid-5 {
        grid-auto-columns: 82%;
      }
      .cta-band .btn {
        white-space: normal;
        text-align: center;
      }
    }
  `,
})
export class Home {
  private readonly router = inject(Router);
  protected readonly quick = QUICK_CATEGORIES;
  protected readonly tabs = RECENT_TABS;
  protected readonly tab = signal(0);

  protected brand = "";
  protected boatType = "";
  protected state = "";

  protected readonly facets = apiResource({
    params: () => ({}),
    load: (client) => client.listings.facets(),
  });

  protected readonly featured = apiResource({
    params: () => ({}),
    load: (client) => client.listings.search({ query: { featured: "true", perPage: 8 } }),
  });

  protected readonly brokers = apiResource({
    params: () => ({}),
    load: (client) => client.users.list({ query: { featured: "true" } }),
  });

  protected readonly recent = apiResource({
    params: () => RECENT_TABS[this.tab()]!.query,
    load: (client, query) =>
      client.listings.search({ query: { ...query, sort: "newest", perPage: 10 } }),
  });

  protected readonly market = apiResource({
    params: () => ({}),
    load: (client) =>
      client.listings.search({ query: { type: "articulos-marinos", sort: "newest", perPage: 10 } }),
  });

  protected readonly recentLinkParams = computed(() =>
    paramsFromQuery(RECENT_TABS[this.tab()]!.query),
  );

  constructor() {
    inject(Seo).set({
      path: "/",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE.name,
        url: "/",
        potentialAction: {
          "@type": "SearchAction",
          target: "/clasificados?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
    });
  }

  protected placeholders(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i);
  }

  protected search(): void {
    void this.router.navigate(["/clasificados"], {
      queryParams: paramsFromQuery({
        type: "embarcaciones-venta",
        brand: this.brand || undefined,
        boatType: this.boatType || undefined,
        state: this.state || undefined,
      }),
    });
  }
}
