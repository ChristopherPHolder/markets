import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { PostSummary } from "../../../shared/domain";
import { I18n } from "../i18n/i18n";
import { SizedPipe, SrcsetPipe } from "../core/image";

/** A news post in a store's list. */
@Component({
  selector: "app-post-card",
  imports: [RouterLink, SizedPipe, SrcsetPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class.wide]": "wide()" },
  template: `
    @let p = post();
    <article>
      @if (p.image) {
        <div class="media">
          <img
            [src]="p.image | sized: 960"
            [attr.srcset]="p.image | srcset"
            sizes="(max-width: 640px) 92vw, 640px"
            alt=""
            width="640"
            height="400"
            loading="lazy"
          />
        </div>
      }
      <div class="body" [attr.lang]="p.language">
        <p class="meta">
          <time [attr.datetime]="p.publishedAt">{{ i18n.date(p.publishedAt) }}</time>
          @if (p.horse; as horse) {
            <span class="horse">{{ horse.name }}</span>
          }
        </p>
        <h3>
          <a [routerLink]="i18n.path('stables', seller(), 'news', p.slug)">{{ p.title }}</a>
        </h3>
        <p class="excerpt">{{ p.excerpt }}</p>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    article {
      position: relative;
      display: grid;
      grid-template-columns: 132px minmax(0, 1fr);
      gap: 18px;
      align-items: start;
    }
    article:not(:has(.media)) {
      grid-template-columns: minmax(0, 1fr);
    }
    :host(.wide) article {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }
    .media {
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--surface);
      aspect-ratio: 1;
    }
    :host(.wide) .media {
      aspect-ratio: 16 / 10;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    article:hover img {
      transform: scale(1.04);
    }
    .body {
      display: grid;
      gap: 6px;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 10px;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .horse {
      padding: 1px 8px;
      border-radius: 999px;
      background: var(--brand-50);
      color: var(--brand);
      font-weight: 600;
    }
    h3 {
      font-family: var(--font-display);
      font-size: 1.45rem;
      font-weight: 400;
      letter-spacing: -0.01em;
      line-height: 1.15;
    }
    :host(.wide) h3 {
      font-size: var(--display-sm);
    }
    /* The whole card is the link. */
    h3 a::after {
      content: "";
      position: absolute;
      inset: 0;
    }
    article:hover h3 a {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 4px;
    }
    p {
      margin: 0;
    }
    .excerpt {
      font-size: var(--text-sm);
      color: var(--ink-2);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    :host(.wide) .excerpt {
      font-size: 1rem;
    }
  `,
})
export class PostCard {
  readonly post = input.required<PostSummary>();
  readonly seller = input.required<string>();
  /** A lead story: a big picture on top instead of a thumbnail beside. */
  readonly wide = input(false);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
}
