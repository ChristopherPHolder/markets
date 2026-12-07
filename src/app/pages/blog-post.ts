import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  ViewEncapsulation,
} from "@angular/core";
import { DomSanitizer, type SafeHtml } from "@angular/platform-browser";
import { RouterLink } from "@angular/router";
import type { PostSummary } from "../../../shared/domain";
import { apiResource } from "../core/api-resource";
import { ShortDatePipe } from "../core/format";
import { Seo } from "../core/seo";
import { SITE } from "../core/site";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { Icon } from "../ui/icon";
import { isNotFound, NotFoundMessage } from "../ui/not-found-message";
import { BlogSidebar } from "./blog-sidebar";

/** Other posts, those sharing a category or tag with `post` first, newest first otherwise. */
const relatedTo = (post: PostSummary, all: ReadonlyArray<PostSummary>): PostSummary[] => {
  const topics = new Set([...post.categories, ...post.tags].map((t) => t.toLowerCase()));
  const score = (p: PostSummary) =>
    [...p.categories, ...p.tags].filter((t) => topics.has(t.toLowerCase())).length;
  return all
    .filter((p) => p.slug !== post.slug)
    .map((p, index) => ({ p, index, score: score(p) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 4)
    .map(({ p }) => p);
};

/**
 * A blog post. Served at the root path (`/el-muelle-mas-largo-del-mundo`) like the original
 * WordPress site, so the route sits after every fixed route.
 */
@Component({
  selector: "app-blog-post",
  imports: [RouterLink, Breadcrumbs, Icon, ShortDatePipe, BlogSidebar, NotFoundMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Unscoped styles so they reach the imported `contentHtml`; every rule is under `app-blog-post`.
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (post.error()) {
      @if (notFound()) {
        <app-not-found-message>
          <a routerLink="/blog" class="btn btn-outline">Ir al blog</a>
        </app-not-found-message>
      } @else {
        <p class="container load-error">
          No se pudo cargar el artículo. Intenta de nuevo más tarde.
        </p>
      }
    } @else {
      @let p = current();
      <section class="page-band">
        <div class="container">
          <app-breadcrumbs
            [items]="[{ label: 'Blog', path: '/blog' }, { label: p?.title ?? '' }]"
          />
        </div>
      </section>

      <section class="section">
        <div class="container layout">
          @if (p) {
            <article class="article card">
              @if (p.image) {
                <img class="cover" [src]="p.image" [alt]="p.title" width="1200" height="740" />
              }
              <div class="article-body">
                @if (p.categories.length) {
                  <p class="post-categories">
                    @for (c of p.categories; track c) {
                      <a routerLink="/blog" [queryParams]="{ categoria: c }" class="eyebrow">{{
                        c
                      }}</a>
                    }
                  </p>
                }
                <h1>{{ p.title }}</h1>
                <p class="post-meta">
                  <span><app-icon name="user" [size]="14" /> {{ p.author }}</span>
                  <span
                    ><app-icon name="calendar" [size]="14" />
                    <time [attr.datetime]="p.publishedAt">{{
                      p.publishedAt | shortDate
                    }}</time></span
                  >
                </p>
                <div class="content" [innerHTML]="content()"></div>
                @if (p.tags.length) {
                  <p class="post-tags">
                    <app-icon name="tag" [size]="14" />
                    @for (t of p.tags; track t) {
                      <a routerLink="/blog" [queryParams]="{ tag: t }" class="chip">{{ t }}</a>
                    }
                  </p>
                }
              </div>
            </article>
          } @else {
            <div class="skeleton article-skeleton"></div>
          }

          <app-blog-sidebar
            [posts]="allPosts()"
            [list]="related()"
            listTitle="Publicaciones relacionadas"
          />
        </div>
      </section>
    }
  `,
  styles: `
    app-blog-post {
      display: block;
    }
    app-blog-post .page-band {
      padding-block: 14px;
    }
    app-blog-post .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 320px;
      gap: 24px;
      align-items: start;
    }
    app-blog-post .article {
      overflow: hidden;
      box-shadow: var(--shadow);
    }
    app-blog-post .cover {
      width: 100%;
      height: auto;
      max-height: 520px;
      object-fit: cover;
    }
    app-blog-post .article-body {
      padding: 36px 40px 40px;
    }
    app-blog-post .post-categories {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0 0 14px;
    }
    app-blog-post h1 {
      color: var(--navy);
      font-size: clamp(1.7rem, 4vw, 2.6rem);
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    app-blog-post .post-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 20px;
      margin: 16px 0 28px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--line);
      color: var(--muted);
      font-size: 0.88rem;
    }
    app-blog-post .post-meta span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    app-blog-post .post-meta app-icon,
    app-blog-post .post-tags app-icon {
      color: var(--blue);
    }
    app-blog-post .content {
      color: var(--ink);
      font-size: 1rem;
      line-height: 1.8;
      overflow-wrap: break-word;
    }
    app-blog-post .content h2,
    app-blog-post .content h3,
    app-blog-post .content h4 {
      margin: 1.6em 0 0.6em;
      color: var(--navy);
      line-height: 1.25;
    }
    app-blog-post .content h2 {
      font-size: 1.5rem;
    }
    app-blog-post .content h3 {
      font-size: 1.25rem;
    }
    app-blog-post .content h4 {
      font-size: 1.05rem;
    }
    app-blog-post .content > :first-child,
    app-blog-post .content div:first-child > h2:first-child {
      margin-top: 0;
    }
    app-blog-post .content p {
      margin: 0 0 1.1em;
    }
    app-blog-post .content ul,
    app-blog-post .content ol {
      margin: 0 0 1.1em;
      padding-left: 1.4em;
    }
    app-blog-post .content img {
      height: auto;
      margin: 1.4em 0;
      border-radius: var(--radius-sm);
    }
    app-blog-post .content a {
      color: var(--blue);
      text-decoration: underline;
    }
    app-blog-post .post-tags {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: 28px 0 0;
      padding-top: 20px;
      border-top: 1px solid var(--line);
    }
    app-blog-post .post-tags .chip:hover {
      background: var(--blue);
      color: #fff;
    }
    app-blog-post .article-skeleton {
      height: 640px;
    }
    app-blog-post .load-error {
      padding-block: 80px;
      color: var(--muted);
      text-align: center;
    }
    @media (max-width: 1000px) {
      app-blog-post .layout {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 640px) {
      app-blog-post .article-body {
        padding: 24px 18px 28px;
      }
    }
  `,
})
export class BlogPost {
  /** Route param `:slug`. */
  readonly slug = input.required<string>();

  private readonly seo = inject(Seo);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly post = apiResource({
    params: () => ({ slug: this.slug() }),
    load: (client, params) => client.posts.get({ params }),
  });

  private readonly all = apiResource({
    params: () => ({}),
    load: (client) => client.posts.list({ query: {} }),
  });

  protected readonly current = this.post.data;
  protected readonly notFound = computed(() => isNotFound(this.post.error()));
  protected readonly allPosts = computed(() => this.all.data() ?? []);

  protected readonly related = computed(() => {
    const p = this.current();
    return p ? relatedTo(p, this.allPosts()) : [];
  });

  /**
   * `contentHtml` is trusted: it is the site's own blog content, imported from the original
   * WordPress site by a migration (no user-submitted HTML), so the sanitizer is bypassed to
   * keep its markup intact.
   */
  protected readonly content = computed((): SafeHtml | null => {
    const p = this.current();
    return p ? this.sanitizer.bypassSecurityTrustHtml(p.contentHtml) : null;
  });

  constructor() {
    effect(() => {
      const p = this.current();
      if (!p) return;
      const path = `/${p.slug}`;
      this.seo.set({
        title: p.title,
        description: p.excerpt,
        image: p.image,
        path,
        type: "article",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: p.title,
          description: p.excerpt,
          image: p.image ? [p.image] : undefined,
          datePublished: p.publishedAt,
          author: { "@type": "Person", name: p.author },
          publisher: {
            "@type": "Organization",
            name: SITE.name,
            logo: { "@type": "ImageObject", url: "/images/logo.svg" },
          },
          mainEntityOfPage: { "@type": "WebPage", "@id": path },
          articleSection: p.categories,
          keywords: p.tags.join(", ") || undefined,
        },
      });
    });
  }
}
