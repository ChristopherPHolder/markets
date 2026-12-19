import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { apiResource } from "../../core/api-resource";
import { isNotFound } from "../../core/not-found";
import { injectResponseStatus } from "../../core/response-status";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** One of a store's news posts. */
@Component({
  selector: "app-post-page",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (post.data(); as p) {
      <article [attr.lang]="p.language">
        <a class="back" [routerLink]="context.path('news')">
          <app-icon name="arrow-left" [size]="16" /> {{ m.news.allNews }}
        </a>
        <header>
          <p class="meta">
            <time [attr.datetime]="p.publishedAt">{{ i18n.date(p.publishedAt) }}</time>
            @if (p.horse; as horse) {
              <a class="horse" [routerLink]="context.path('horses', horse.slug)">{{
                m.news.about(horse.name)
              }}</a>
            }
          </p>
          <h1>{{ p.title }}</h1>
          @if (p.language !== i18n.locale) {
            <p class="lang" [attr.lang]="i18n.locale">
              <app-icon name="globe" [size]="14" />
              {{ m.listing.writtenIn(i18n.language(p.language)) }}
            </p>
          }
        </header>
        @if (p.image) {
          <figure>
            <img [src]="p.image" alt="" width="1280" height="720" />
            @if (p.photoCredits.length) {
              <figcaption [attr.lang]="i18n.locale">
                {{ m.listing.photoCredits }}:
                @for (c of p.photoCredits; track $index) {
                  <a [href]="c.source" rel="noopener" target="_blank">{{ c.author }}</a>,
                  {{ c.license }}
                }
              </figcaption>
            }
          </figure>
        }
        <div class="prose">
          @for (para of paragraphs(); track $index) {
            <p>{{ para }}</p>
          }
        </div>
      </article>
    } @else if (missing()) {
      <section class="missing">
        <p class="eyebrow">404</p>
        <h1>{{ m.news.notFound }}</h1>
        <a class="link" [routerLink]="context.path('news')">{{ m.news.allNews }}</a>
      </section>
    } @else {
      <div class="skeleton" style="height: 420px"></div>
    }
  `,
  styles: `
    article {
      display: grid;
      justify-items: center;
    }
    article > * {
      width: 100%;
      max-width: 720px;
    }
    .back {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--muted);
    }
    .back:hover {
      color: var(--ink);
    }
    header {
      margin-block: 28px 32px;
      text-align: center;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 6px 12px;
      margin: 0 0 14px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .horse {
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--brand-50);
      color: var(--brand);
      font-weight: 600;
    }
    .horse:hover {
      background: var(--brand);
      color: #fff;
    }
    h1 {
      font-size: var(--display-md);
      line-height: 1.04;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 16px 0 0;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    figure {
      max-width: 1000px;
      margin: 0 0 36px;
    }
    img {
      width: 100%;
      max-height: 560px;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: var(--radius-lg);
    }
    figcaption {
      margin-block-start: 10px;
      font-size: var(--text-xs);
      color: var(--muted);
      text-align: center;
    }
    figcaption a {
      text-decoration: underline;
    }
    .prose {
      font-size: 1.12rem;
      line-height: 1.75;
      color: var(--ink-2);
    }
    .prose p {
      margin: 0 0 18px;
    }
    .prose p:first-child::first-letter {
      initial-letter: 2;
      margin-inline-end: 10px;
      font-family: var(--font-display);
      color: var(--brand);
    }
    @supports not (initial-letter: 2) {
      .prose p:first-child::first-letter {
        float: inline-start;
        padding-block-start: 6px;
        font-size: 3.5em;
        line-height: 0.75;
      }
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding-block: 48px;
    }
    .missing h1 {
      font-size: var(--display-md);
    }
  `,
})
export class PostPage {
  readonly postSlug = input.required<string>({ alias: "post" });

  protected readonly context = inject(StoreContext);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;

  protected readonly post = apiResource({
    params: () =>
      this.context.slug() ? { slug: this.context.slug(), post: this.postSlug() } : undefined,
    load: (client, params) => client.sellers.post({ params }),
  });
  protected readonly missing = computed(() => isNotFound(this.post.error()));
  protected readonly paragraphs = computed(() =>
    (this.post.data()?.body ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );

  constructor() {
    const setStatus = injectResponseStatus();
    effect(() => {
      if (this.missing()) setStatus(404);
    });
    storeSeo(() => {
      const p = this.post.data();
      if (this.missing()) return { title: this.m.news.notFound };
      return p ? { title: p.title, description: p.excerpt, image: p.image } : undefined;
    });
  }
}
