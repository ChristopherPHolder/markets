import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { apiResource } from "../core/api-resource";
import { ShortDatePipe } from "../core/format";
import { Seo } from "../core/seo";
import { SITE } from "../core/site";
import type { Crumb } from "../ui/breadcrumbs";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { ContactBanner } from "../ui/contact-banner";
import { Icon } from "../ui/icon";
import { BlogSidebar } from "./blog-sidebar";

const clean = (value: string | undefined): string | undefined => value?.trim() || undefined;

@Component({
  selector: "app-blog",
  imports: [RouterLink, Breadcrumbs, Icon, ShortDatePipe, BlogSidebar, ContactBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-band band">
      <div class="container">
        <h1>Útimas noticias</h1>
        <app-breadcrumbs [items]="crumbs()" />
      </div>
    </section>

    <section class="section">
      <div class="container layout">
        <div>
          @if (filterLabel(); as label) {
            <div class="filter">
              <span>{{ label }}: <strong>{{ category() ?? tag() }}</strong></span>
              <a routerLink="/blog" class="clear" aria-label="Quitar filtro">
                <app-icon name="x" [size]="14" /> Quitar filtro
              </a>
            </div>
          }

          <div class="posts">
            @for (p of posts(); track p.slug; let first = $first) {
              <article class="post card" [class.lead]="first">
                <a [routerLink]="['/', p.slug]" class="media" tabindex="-1" aria-hidden="true">
                  @if (p.image) {
                    <img
                      [src]="p.image"
                      alt=""
                      width="800"
                      height="540"
                      [attr.loading]="first ? 'eager' : 'lazy'"
                    />
                  } @else {
                    <span class="placeholder"><app-icon name="image" [size]="32" /></span>
                  }
                </a>
                <div class="body">
                  <h2>
                    <a [routerLink]="['/', p.slug]">{{ p.title }}</a>
                  </h2>
                  <p class="meta">
                    <span><app-icon name="user" [size]="13" /> {{ p.author }}</span>
                    <span
                      ><app-icon name="calendar" [size]="13" />
                      <time [attr.datetime]="p.publishedAt">{{
                        p.publishedAt | shortDate
                      }}</time></span
                    >
                  </p>
                  <p class="excerpt">{{ p.excerpt }}</p>
                  <a [routerLink]="['/', p.slug]" class="more">
                    Leer más <app-icon name="arrow-right" [size]="14" />
                  </a>
                </div>
              </article>
            } @empty {
              @if (loading()) {
                <div class="skeleton post-skeleton lead"></div>
                <div class="skeleton post-skeleton"></div>
              } @else {
                <p class="empty">No hay publicaciones con este filtro.</p>
              }
            }
          </div>
        </div>

        <app-blog-sidebar
          [posts]="allPosts()"
          [list]="allPosts().slice(0, 3)"
          [activeCategory]="category()"
          [activeTag]="tag()"
        />
      </div>
    </section>

    <app-contact-banner />
  `,
  styles: `
    .band {
      padding-block: 40px 0;
    }
    .band h1 {
      margin-bottom: 24px;
      font-size: clamp(2rem, 5vw, 3rem);
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .band app-breadcrumbs {
      display: inline-block;
      padding: 8px 22px;
      border-radius: var(--radius-sm) var(--radius-sm) 0 0;
      background: rgb(255 255 255 / 18%);
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 320px;
      gap: 24px;
      align-items: start;
    }
    .filter {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 20px;
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      background: var(--ice);
      color: var(--navy);
    }
    .clear {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--blue);
      font-size: 0.85rem;
      font-weight: 500;
    }
    .posts {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 24px;
      align-items: start;
    }
    .post {
      overflow: hidden;
      border-radius: 4px;
      box-shadow: var(--shadow);
    }
    .post.lead {
      grid-column: span 2;
    }
    .media {
      display: block;
      aspect-ratio: 3 / 2;
      overflow: hidden;
      background: var(--mist);
    }
    .lead .media {
      aspect-ratio: 3 / 2;
    }
    .media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s;
    }
    .post:hover .media img {
      transform: scale(1.04);
    }
    .placeholder {
      display: grid;
      place-items: center;
      height: 100%;
      color: #c3cfdd;
    }
    .body {
      padding: 28px 28px 32px;
    }
    .lead .body {
      padding: 40px 36px;
    }
    h2 {
      color: var(--navy);
      font-size: 1.3rem;
      font-weight: 700;
      letter-spacing: -0.03em;
    }
    .lead h2 {
      font-size: clamp(1.4rem, 2.6vw, 1.9rem);
    }
    h2 a:hover {
      color: var(--blue);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 18px;
      margin: 16px 0;
      color: var(--muted);
      font-size: 0.82rem;
    }
    .meta span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .meta app-icon {
      color: var(--blue);
    }
    .excerpt {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin: 0 0 16px;
      color: var(--blue);
      font-size: 0.92rem;
      line-height: 1.7;
    }
    .lead .excerpt {
      color: var(--navy);
    }
    .more {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--navy);
      font-size: 0.88rem;
      font-weight: 500;
    }
    .more:hover {
      color: var(--blue);
    }
    .post-skeleton {
      height: 420px;
    }
    .post-skeleton.lead {
      grid-column: span 2;
    }
    .empty {
      grid-column: 1 / -1;
      color: var(--muted);
    }
    @media (max-width: 1000px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 640px) {
      .posts {
        grid-template-columns: 1fr;
      }
      .post.lead,
      .post-skeleton.lead {
        grid-column: auto;
      }
      .lead .body,
      .body {
        padding: 24px 20px;
      }
    }
  `,
})
export class Blog {
  /** Query param `?categoria=`. */
  readonly categoria = input<string | undefined>();
  /** Query param `?tag=`. */
  readonly tagParam = input<string | undefined>(undefined, { alias: "tag" });

  private readonly seo = inject(Seo);

  protected readonly category = computed(() => clean(this.categoria()));
  protected readonly tag = computed(() => clean(this.tagParam()));

  /** Every post, for the sidebar counts (and the list when there is no filter). */
  private readonly all = apiResource({
    params: () => ({}),
    load: (client) => client.posts.list({ query: {} }),
  });

  /** Posts matching `?categoria=` / `?tag=`. Idle when there is no filter. */
  private readonly filtered = apiResource({
    params: () => {
      const category = this.category();
      const tag = this.tag();
      return category || tag ? { category, tag } : undefined;
    },
    load: (client, query) => client.posts.list({ query }),
  });

  protected readonly allPosts = computed(() => this.all.data() ?? []);

  protected readonly posts = computed(() => {
    if (!this.category() && !this.tag()) return this.allPosts();
    return this.filtered.data() ?? [];
  });

  protected readonly loading = computed(() => this.all.isLoading() || this.filtered.isLoading());

  protected readonly filterLabel = computed(() =>
    this.category() ? "Categoría" : this.tag() ? "Etiqueta" : undefined,
  );

  protected readonly crumbs = computed((): Crumb[] => {
    const filter = this.category() ?? this.tag();
    return filter ? [{ label: "Blog", path: "/blog" }, { label: filter }] : [{ label: "Blog" }];
  });

  constructor() {
    effect(() => {
      const filter = this.category() ?? this.tag();
      this.seo.set({
        title: filter ? `${filter} – Blog` : "Blog",
        description:
          "Últimas noticias del mundo náutico en México: embarcaciones, motores, destinos y consejos de Mexico Marino.",
        path: "/blog",
        noindex: !!filter,
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `Blog – ${SITE.name}`,
          url: "/blog",
          blogPost: this.allPosts().map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            url: `/${p.slug}`,
            datePublished: p.publishedAt,
            author: { "@type": "Person", name: p.author },
          })),
        },
      });
    });
  }
}
