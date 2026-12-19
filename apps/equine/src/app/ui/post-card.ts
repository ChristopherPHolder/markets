import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { PostSummary } from "../../../shared/domain";
import { I18n } from "../i18n/i18n";

/** A news post in a store's list. */
@Component({
  selector: "app-post-card",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = post();
    <article class="card">
      @if (p.image) {
        <img [src]="p.image" alt="" width="500" height="280" loading="lazy" />
      }
      <div class="body" [attr.lang]="p.language">
        <p class="date">
          <time [attr.datetime]="p.publishedAt">{{ i18n.date(p.publishedAt) }}</time>
          @if (p.horse; as horse) {
            · {{ m.news.about(horse.name) }}
          }
        </p>
        <h3>
          <a [routerLink]="i18n.path('sellers', seller(), 'news', p.slug)">{{ p.title }}</a>
        </h3>
        <p>{{ p.excerpt }}</p>
      </div>
    </article>
  `,
  styles: `
    .card {
      position: relative;
      overflow: hidden;
      height: 100%;
    }
    img {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
    }
    .body {
      display: grid;
      gap: 6px;
      padding: 16px;
    }
    h3 {
      font-size: 1.15rem;
    }
    /* The whole card is the link. */
    h3 a::after {
      content: "";
      position: absolute;
      inset: 0;
    }
    h3 a:hover {
      text-decoration: underline;
    }
    p {
      margin: 0;
      font-size: 0.92rem;
    }
    .date {
      font-size: 0.8rem;
      color: var(--muted);
    }
  `,
})
export class PostCard {
  readonly post = input.required<PostSummary>();
  readonly seller = input.required<string>();
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
}
