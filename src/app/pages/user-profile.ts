import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { UserProfile as Profile } from "../../../shared/domain";
import { ACCOUNT_TYPE_LABELS } from "../../../shared/labels";
import { apiResource } from "../core/api-resource";
import { timeAgo } from "../core/format";
import { Seo } from "../core/seo";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { Icon, type IconName } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { isNotFound, NotFoundMessage } from "../ui/not-found-message";
import { Pagination } from "../ui/pagination";

const PER_PAGE = 12;

interface SocialLink {
  readonly icon: IconName;
  readonly label: string;
  readonly url: string;
}

/** "Miembro hace: 2 años" (or "Miembro desde el año pasado" for Intl's relative phrases). */
const memberSince = (iso: string): string => {
  const ago = timeAgo(iso);
  return ago.startsWith("hace ") ? `Miembro hace: ${ago.slice(5)}` : `Miembro desde ${ago}`;
};

@Component({
  selector: "app-user-profile",
  imports: [RouterLink, Breadcrumbs, Icon, ListingCard, NotFoundMessage, Pagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (user.error()) {
      @if (notFound()) {
        <app-not-found-message
          title="Vendedor no encontrado"
          message="El vendedor que buscas no existe o ya no está disponible."
        >
          <a routerLink="/brokers" class="btn btn-outline">Ver brokers y distribuidores</a>
        </app-not-found-message>
      } @else {
        <p class="container error">No se pudo cargar el perfil. Intenta de nuevo más tarde.</p>
      }
    } @else {
      @let u = profile();
      <section class="page-band">
        <div class="container">
          <app-breadcrumbs [items]="crumbs()" />
        </div>
      </section>

      <section class="section profile-section">
        <div class="container">
          @if (u) {
            <header class="profile card">
              <div class="avatar">
                @if (u.avatar) {
                  <img [src]="u.avatar" [alt]="u.name" width="160" height="160" />
                } @else {
                  <span class="initials" aria-hidden="true">{{ initials(u.name) }}</span>
                }
              </div>
              <div class="info">
                <span class="eyebrow">{{ typeLabel(u) }}</span>
                <h1>{{ u.name }}</h1>
                <ul class="meta">
                  <li><app-icon name="clock" [size]="14" /> {{ since() }}</li>
                  <li>
                    <app-icon name="tag" [size]="14" />
                    {{ u.listingCount }}
                    {{ u.listingCount === 1 ? "publicación" : "publicaciones" }}
                  </li>
                  @if (u.whatsapp) {
                    <li><app-icon name="whatsapp" [size]="14" /> Acepta WhatsApp</li>
                  }
                </ul>
                @if (u.description) {
                  <p class="description">{{ u.description }}</p>
                }
                @if (socials().length) {
                  <div class="socials">
                    @for (s of socials(); track s.icon) {
                      <a
                        [href]="s.url"
                        target="_blank"
                        rel="noopener nofollow"
                        [attr.aria-label]="s.label + ' de ' + u.name"
                      >
                        <app-icon [name]="s.icon" [size]="16" />
                      </a>
                    }
                  </div>
                }
              </div>
            </header>
          } @else {
            <div class="skeleton profile-skeleton"></div>
          }

          <div class="section-head listings-head">
            <div>
              <span class="eyebrow">Publicaciones</span>
              <h2>Publicaciones de {{ u?.name ?? "este vendedor" }}</h2>
            </div>
            @if (listings.data(); as page) {
              @if (page.total) {
                <p class="range">
                  Mostrando {{ rangeStart() }}–{{ rangeEnd() }} de {{ page.total }}
                </p>
              }
            }
          </div>

          <div class="grid">
            @for (l of listings.data()?.items ?? []; track l.id; let i = $index) {
              <app-listing-card [listing]="l" [eager]="i < 4" />
            } @empty {
              @if (listings.isLoading()) {
                @for (i of placeholders; track i) {
                  <div class="skeleton card-skeleton"></div>
                }
              } @else {
                <p class="empty">Este vendedor no tiene publicaciones activas.</p>
              }
            }
          </div>

          <app-pagination [page]="page()" [pages]="listings.data()?.pages ?? 0" />
        </div>
      </section>
    }
  `,
  styles: `
    .page-band {
      padding-block: 14px;
    }
    .profile-section {
      padding-top: 40px;
    }
    .profile {
      display: grid;
      grid-template-columns: 160px 1fr;
      gap: 32px;
      align-items: center;
      padding: 28px;
      margin-bottom: 48px;
      box-shadow: var(--shadow);
    }
    .avatar img,
    .initials {
      width: 160px;
      height: 160px;
      border-radius: 50%;
      border: 4px solid var(--ice);
      object-fit: cover;
      background: #fff;
    }
    .initials {
      display: grid;
      place-items: center;
      background: var(--navy);
      color: var(--yellow);
      font-size: 3rem;
      font-weight: 700;
    }
    h1 {
      margin: 10px 0 12px;
      color: var(--navy);
      font-size: clamp(1.6rem, 4vw, 2.4rem);
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
      margin: 0;
      padding: 0;
      list-style: none;
      color: var(--muted);
      font-size: 0.9rem;
    }
    .meta li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .meta app-icon {
      color: var(--blue);
    }
    .description {
      max-width: 70ch;
      margin: 16px 0 0;
      white-space: pre-line;
    }
    .socials {
      display: flex;
      gap: 10px;
      margin-top: 18px;
    }
    .socials a {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border: 1px solid var(--blue);
      border-radius: 50%;
      color: var(--blue);
    }
    .socials a:hover {
      background: var(--blue);
      color: #fff;
    }
    .profile-skeleton {
      height: 216px;
      margin-bottom: 48px;
    }
    .range {
      margin: 0;
      color: var(--muted);
      font-size: 0.9rem;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }
    .card-skeleton {
      aspect-ratio: 3 / 4;
    }
    .empty,
    .error {
      grid-column: 1 / -1;
      color: var(--muted);
    }
    .error {
      padding-block: 80px;
      text-align: center;
    }
    @media (max-width: 1100px) {
      .grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 760px) {
      .profile {
        grid-template-columns: 1fr;
        justify-items: center;
        gap: 16px;
        padding: 24px 18px;
        text-align: center;
      }
      .avatar img,
      .initials {
        width: 120px;
        height: 120px;
      }
      .meta,
      .socials {
        justify-content: center;
      }
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 480px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class UserProfile {
  /** Route param `:slug`. */
  readonly slug = input.required<string>();
  /** Query param `?pagina=N`. */
  readonly pagina = input<string | undefined>();

  private readonly seo = inject(Seo);
  protected readonly placeholders = [0, 1, 2, 3];

  protected readonly page = computed(() => {
    const n = Number(this.pagina());
    return Number.isInteger(n) && n >= 1 ? n : 1;
  });

  protected readonly user = apiResource({
    params: () => ({ slug: this.slug() }),
    load: (client, params) => client.users.get({ params }),
  });

  protected readonly listings = apiResource({
    params: () => ({ seller: this.slug(), page: this.page() }),
    load: (client, p) =>
      client.listings.search({ query: { seller: p.seller, page: p.page, perPage: PER_PAGE } }),
  });

  protected readonly profile = this.user.data;

  protected readonly notFound = computed(() => isNotFound(this.user.error()));

  protected readonly crumbs = computed(() => [
    { label: "Brokers", path: "/brokers" },
    { label: this.profile()?.name ?? "Vendedor" },
  ]);

  protected readonly since = computed(() => {
    const u = this.profile();
    return u ? memberSince(u.createdAt) : "";
  });

  protected readonly socials = computed((): SocialLink[] => {
    const s = this.profile()?.socials;
    if (!s) return [];
    const links: Array<SocialLink | null> = [
      s.facebook ? { icon: "facebook", label: "Facebook", url: s.facebook } : null,
      s.instagram ? { icon: "instagram", label: "Instagram", url: s.instagram } : null,
      s.tiktok ? { icon: "tiktok", label: "TikTok", url: s.tiktok } : null,
      s.website ? { icon: "online", label: "Sitio web", url: s.website } : null,
    ];
    return links.filter((l): l is SocialLink => !!l && /^https?:\/\//i.test(l.url));
  });

  protected readonly rangeStart = computed(() => (this.page() - 1) * PER_PAGE + 1);
  protected readonly rangeEnd = computed(() =>
    Math.min(this.page() * PER_PAGE, this.listings.data()?.total ?? 0),
  );

  constructor() {
    effect(() => {
      const u = this.profile();
      if (!u) return;
      const path = `/user/${u.slug}`;
      this.seo.set({
        title: u.name,
        description:
          u.description ??
          `${u.name} (${this.typeLabel(u)}) en Mexico Marino: ${u.listingCount} publicaciones de lanchas, yates y artículos marinos.`,
        image: u.avatar,
        path,
        type: "website",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: path,
          dateCreated: u.createdAt,
          mainEntity: {
            "@type": u.accountType === "particular" ? "Person" : "Organization",
            name: u.name,
            image: u.avatar ?? undefined,
            description: u.description ?? undefined,
            sameAs: this.socials().map((s) => s.url),
          },
        },
      });
    });
  }

  protected typeLabel(user: Profile): string {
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
