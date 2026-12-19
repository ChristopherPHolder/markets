import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { UserProfile } from "../../../shared/domain";
import { ACCOUNT_TYPE_LABELS } from "../../../shared/labels";
import { apiResource } from "../core/api-resource";
import { Seo } from "../core/seo";
import { SITE } from "../core/site";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { UserCard } from "../ui/user-card";

@Component({
  selector: "app-brokers",
  imports: [RouterLink, Breadcrumbs, Icon, ListingCard, UserCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="band">
      <div class="container">
        <h1>Brokers y Distribuidores</h1>
        <app-breadcrumbs [items]="[{ label: 'Brokers' }]" />
      </div>
    </section>

    <section class="section distribuidores">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Destacados</span>
            <h2>Distribuidores</h2>
          </div>
        </div>
        <div class="tiles">
          @for (u of featuredDistribuidores(); track u.id) {
            <app-user-card [user]="u" />
          } @empty {
            @if (distribuidores.isLoading()) {
              @for (i of placeholders; track i) {
                <div class="skeleton tile-skeleton"></div>
              }
            }
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow yellow">Destacados</span>
            <h2>Brokers</h2>
          </div>
        </div>
        <div class="tiles">
          @for (u of featuredBrokers(); track u.id) {
            <app-user-card [user]="u" />
          } @empty {
            @if (brokers.isLoading()) {
              @for (i of placeholders; track i) {
                <div class="skeleton tile-skeleton"></div>
              }
            }
          }
        </div>
      </div>
    </section>

    @if (others().length) {
      <section class="section others">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="eyebrow">Empresas</span>
              <h2>Más vendedores profesionales</h2>
            </div>
          </div>
          <ul class="business">
            @for (u of others(); track u.id) {
              <li>
                <a class="biz" [routerLink]="['/user', u.slug]">
                  @if (u.avatar) {
                    <img [src]="u.avatar" alt="" width="56" height="56" loading="lazy" />
                  } @else {
                    <span class="initials" aria-hidden="true">{{ initials(u.name) }}</span>
                  }
                  <span class="biz-body">
                    <span class="biz-name">{{ u.name }}</span>
                    <span class="biz-meta">
                      <span class="chip">{{ typeLabel(u) }}</span>
                      <span class="count">
                        <app-icon name="tag" [size]="12" />
                        {{ u.listingCount }}
                        {{ u.listingCount === 1 ? "publicación" : "publicaciones" }}
                      </span>
                    </span>
                  </span>
                  <app-icon name="chevron-right" [size]="16" class="go" />
                </a>
              </li>
            }
          </ul>
        </div>
      </section>
    }

    <section class="cta">
      <div class="container">
        <span class="eyebrow">Contactanos</span>
        <h2>Contactanos y hazte Broker/Distribuidor</h2>
        <a
          routerLink="/login-and-register"
          [queryParams]="{ tab: 'register' }"
          class="btn btn-blue register"
        >
          ¡Registrate! <app-icon name="arrow-right" [size]="16" />
        </a>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>Publicaciones relacionadas</h2>
          <a routerLink="/clasificados" class="btn btn-primary">
            Ver todo <app-icon name="chevron-right" [size]="16" />
          </a>
        </div>
        <div class="listings">
          @for (l of related.data()?.items ?? []; track l.id) {
            <app-listing-card [listing]="l" />
          } @empty {
            @if (related.isLoading()) {
              @for (i of [0, 1, 2]; track i) {
                <div class="skeleton card-skeleton"></div>
              }
            }
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .band {
      padding-block: 56px 28px;
      background:
        linear-gradient(rgb(18 37 98 / 65%), rgb(18 37 98 / 65%)),
        url("/images/hero-cancun.webp") center / cover;
      color: #fff;
      border-bottom: 8px solid var(--ice);
    }
    .band h1 {
      margin-bottom: 22px;
      color: #fff;
      font-size: clamp(2rem, 5vw, 3.4rem);
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .band app-breadcrumbs {
      display: inline-block;
      padding: 8px 16px;
      border-radius: var(--radius-sm);
      background: rgb(255 255 255 / 14%);
    }
    .distribuidores {
      background: var(--ice);
    }
    .eyebrow.yellow {
      background: var(--yellow);
      color: var(--navy);
    }
    .tiles {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 16px;
    }
    .tile-skeleton {
      aspect-ratio: 4 / 5;
    }
    .others {
      background: #fff;
    }
    .business {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .biz {
      display: flex;
      align-items: center;
      gap: 14px;
      height: 100%;
      padding: 12px 14px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--section);
      transition:
        box-shadow 0.2s,
        border-color 0.2s;
    }
    .biz:hover {
      border-color: var(--blue);
      box-shadow: var(--shadow);
    }
    .biz img,
    .initials {
      width: 56px;
      height: 56px;
      flex: none;
      border-radius: 50%;
      object-fit: cover;
      background: #fff;
      border: 1px solid var(--line);
    }
    .initials {
      display: grid;
      place-items: center;
      background: var(--navy);
      color: var(--yellow);
      font-weight: 700;
    }
    .biz-body {
      display: grid;
      gap: 6px;
      flex: 1;
      min-width: 0;
    }
    .biz-name {
      overflow: hidden;
      color: var(--navy);
      font-weight: 700;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .biz-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .count {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--muted);
      font-size: 0.8rem;
    }
    .go {
      color: var(--blue);
    }
    .cta {
      padding-block: 72px;
      background:
        linear-gradient(rgb(18 37 98 / 35%), rgb(18 37 98 / 35%)),
        url("/images/contacto-velero.webp") center / cover;
      text-align: center;
    }
    .cta h2 {
      margin: 16px 0 22px;
      color: #fff;
      font-size: clamp(1.5rem, 3.5vw, 2.4rem);
      font-weight: 700;
      text-shadow: 0 2px 8px rgb(0 0 0 / 30%);
    }
    .register {
      color: var(--yellow);
    }
    .listings {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .card-skeleton {
      aspect-ratio: 3 / 4;
    }
    @media (max-width: 1100px) {
      .tiles {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .business {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 760px) {
      .tiles {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .business,
      .listings {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class Brokers {
  protected readonly placeholders = [0, 1, 2, 3, 4];

  protected readonly distribuidores = apiResource({
    params: () => ({}),
    load: (client) => client.users.list({ query: { type: "distribuidor" } }),
  });

  protected readonly brokers = apiResource({
    params: () => ({}),
    load: (client) => client.users.list({ query: { type: "broker" } }),
  });

  protected readonly empresas = apiResource({
    params: () => ({}),
    load: (client) => client.users.list({ query: { type: "empresarial" } }),
  });

  protected readonly related = apiResource({
    params: () => ({}),
    load: (client) => client.listings.search({ query: { sort: "newest", perPage: 6 } }),
  });

  protected readonly featuredDistribuidores = computed(() =>
    (this.distribuidores.data() ?? []).filter((u) => u.featured),
  );
  protected readonly featuredBrokers = computed(() =>
    (this.brokers.data() ?? []).filter((u) => u.featured),
  );

  /** Business accounts that are not featured above, most listings first. */
  protected readonly others = computed(() =>
    [
      ...(this.empresas.data() ?? []),
      ...(this.distribuidores.data() ?? []).filter((u) => !u.featured),
      ...(this.brokers.data() ?? []).filter((u) => !u.featured),
    ].sort((a, b) => b.listingCount - a.listingCount || a.name.localeCompare(b.name, "es")),
  );

  constructor() {
    inject(Seo).set({
      title: "Brokers y Distribuidores",
      description:
        "Brokers, distribuidores y empresas náuticas en México que venden lanchas, yates, motores y artículos marinos en Mexico Marino.",
      path: "/brokers",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: `Brokers y Distribuidores – ${SITE.name}`,
        url: "/brokers",
      },
    });
  }

  protected typeLabel(user: UserProfile): string {
    return ACCOUNT_TYPE_LABELS[user.accountType] ?? user.accountType;
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("");
  }
}
