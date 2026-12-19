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
        <a class="back link" [routerLink]="context.path('news')">
          <app-icon name="chevron-left" [size]="14" /> {{ m.news.allNews }}
        </a>
        <p class="date">
          <time [attr.datetime]="p.publishedAt">{{ i18n.date(p.publishedAt) }}</time>
          @if (p.horse; as horse) {
            ·
            <a class="link" [routerLink]="context.path('horses', horse.slug)">{{
              m.news.about(horse.name)
            }}</a>
          }
        </p>
        <h1>{{ p.title }}</h1>
        @if (p.language !== i18n.locale) {
          <p class="lang" [attr.lang]="i18n.locale">
            {{ m.listing.writtenIn(i18n.language(p.language)) }}
          </p>
        }
        @if (p.image) {
          <img [src]="p.image" alt="" width="1280" height="720" />
        }
        @for (para of paragraphs(); track $index) {
          <p>{{ para }}</p>
        }
        @if (p.photoCredits.length) {
          <p class="credits" [attr.lang]="i18n.locale">
            {{ m.listing.photoCredits }}:
            @for (c of p.photoCredits; track $index) {
              <a [href]="c.source" rel="noopener" target="_blank">{{ c.author }}</a>,
              {{ c.license }}
            }
          </p>
        }
      </article>
    } @else if (missing()) {
      <section class="missing">
        <h2>{{ m.news.notFound }}</h2>
        <a class="link" [routerLink]="context.path('news')">{{ m.news.allNews }}</a>
      </section>
    } @else {
      <div class="skeleton" style="height: 420px"></div>
    }
  `,
  styles: `
    article {
      max-width: 72ch;
    }
    .back {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.88rem;
    }
    .date,
    .lang,
    .credits {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .date {
      margin: 18px 0 6px;
    }
    h1 {
      font-size: clamp(1.6rem, 4vw, 2.3rem);
    }
    img {
      width: 100%;
      margin: 20px 0;
      border-radius: var(--radius);
    }
    article > p {
      margin: 0 0 14px;
    }
    .credits a {
      text-decoration: underline;
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding-block: 40px;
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
