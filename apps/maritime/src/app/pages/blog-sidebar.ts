import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { PostSummary } from "../../../shared/domain";
import { ShortDatePipe } from "../core/format";
import { Icon } from "../ui/icon";

interface Count {
  readonly name: string;
  readonly count: number;
}

const countBy = (posts: ReadonlyArray<PostSummary>, key: "categories" | "tags"): Count[] => {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const name of post[key]) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
};

/** Blog sidebar: categories with counts, a list of other posts and the tag cloud. */
@Component({
  selector: "app-blog-sidebar",
  imports: [RouterLink, Icon, ShortDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="widget card" aria-labelledby="blog-categories">
      <h2 id="blog-categories">Categorías</h2>
      <ul class="categories">
        @for (c of categories(); track c.name) {
          <li>
            <a
              routerLink="/blog"
              [queryParams]="{ categoria: c.name }"
              [class.active]="c.name.toLowerCase() === activeCategory()?.toLowerCase()"
            >
              <span>{{ c.name }}</span>
              <span class="badge">{{ c.count }}</span>
            </a>
          </li>
        }
      </ul>
    </section>

    @if (list().length) {
      <section class="widget card" aria-labelledby="blog-list">
        <h2 id="blog-list">{{ listTitle() }}</h2>
        <ul class="posts">
          @for (p of list(); track p.slug) {
            <li>
              <a [routerLink]="['/', p.slug]" class="post">
                @if (p.image) {
                  <img [src]="p.image" alt="" width="70" height="70" loading="lazy" />
                } @else {
                  <span class="thumb"><app-icon name="image" [size]="18" /></span>
                }
                <span>
                  <span class="title">{{ p.title }}</span>
                  <span class="date"
                    ><app-icon name="calendar" [size]="12" /> {{ p.publishedAt | shortDate }}</span
                  >
                </span>
              </a>
            </li>
          }
        </ul>
      </section>
    }

    @if (tags().length) {
      <section class="widget card" aria-labelledby="blog-tags">
        <h2 id="blog-tags">Tag Cloud</h2>
        <ul class="tags">
          @for (t of tags(); track t.name) {
            <li>
              <a
                routerLink="/blog"
                [queryParams]="{ tag: t.name }"
                class="chip"
                [class.active]="t.name.toLowerCase() === activeTag()?.toLowerCase()"
                >{{ t.name }}</a
              >
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 24px;
      align-content: start;
    }
    .widget {
      padding: 0 0 20px;
    }
    h2 {
      padding: 20px 22px;
      margin-bottom: 16px;
      border-bottom: 1px solid var(--line);
      color: var(--navy);
      font-size: 0.95rem;
      font-weight: 700;
    }
    ul {
      margin: 0;
      padding: 0 22px;
      list-style: none;
    }
    .categories a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 0;
      color: var(--navy);
      font-weight: 500;
    }
    .categories a:hover,
    .categories a.active {
      color: var(--blue);
    }
    .badge {
      display: grid;
      place-items: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 9px;
      background: var(--yellow);
      color: var(--navy);
      font-size: 0.7rem;
      font-weight: 700;
    }
    .posts {
      display: grid;
      gap: 12px;
    }
    .post {
      display: grid;
      grid-template-columns: 70px 1fr;
      gap: 16px;
      align-items: center;
    }
    .post img,
    .thumb {
      width: 70px;
      height: 70px;
      border-radius: 4px;
      object-fit: cover;
      background: var(--mist);
    }
    .thumb {
      display: grid;
      place-items: center;
      color: var(--muted);
    }
    .title {
      display: block;
      color: var(--navy);
      font-size: 0.85rem;
      font-weight: 700;
      line-height: 1.25;
    }
    .post:hover .title {
      color: var(--blue);
    }
    .date {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-top: 8px;
      color: var(--muted);
      font-size: 0.78rem;
    }
    .date app-icon {
      color: var(--blue);
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .tags .chip {
      padding: 0.3rem 0.7rem;
      color: var(--navy);
    }
    .tags .chip:hover,
    .tags .chip.active {
      background: var(--blue);
      color: #fff;
    }
  `,
})
export class BlogSidebar {
  /** Every post (unfiltered), for the counts. */
  readonly posts = input.required<ReadonlyArray<PostSummary>>();
  /** Posts for the middle widget ("Publicaciones recientes", "Publicaciones relacionadas"). */
  readonly list = input<ReadonlyArray<PostSummary>>([]);
  readonly listTitle = input("Publicaciones recientes");
  readonly activeCategory = input<string | undefined>();
  readonly activeTag = input<string | undefined>();

  protected readonly categories = computed(() => countBy(this.posts(), "categories"));
  protected readonly tags = computed(() => countBy(this.posts(), "tags"));
}
