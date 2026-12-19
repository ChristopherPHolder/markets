import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { breedName, CATEGORIES, type Category } from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { formText } from "../core/forms";
import { Seo } from "../core/seo";
import { flag, I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";

@Component({
  selector: "app-home",
  imports: [RouterLink, Icon, ListingCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <div class="container">
        <h1>{{ m.home.title }}</h1>
        <p class="lead">{{ m.home.lead }}</p>
        <form class="search" role="search" (submit)="search($event)">
          <label class="sr-only" for="home-q">{{ m.home.searchLabel }}</label>
          <input
            id="home-q"
            name="q"
            class="input"
            type="search"
            [placeholder]="m.home.searchPlaceholder"
          />
          <label class="sr-only" for="home-category">{{ m.search.filters }}</label>
          <select id="home-category" name="category" class="select">
            @for (c of categories; track c) {
              <option [value]="c">{{ m.categories[c] }}</option>
            }
          </select>
          <button class="btn btn-primary" type="submit">
            <app-icon name="search" [size]="16" /> {{ m.home.search }}
          </button>
        </form>
      </div>
    </section>

    <div class="container">
      <p class="notice demo">{{ m.home.demoNotice }}</p>
    </div>

    <section class="section container">
      <div class="section-head">
        <h2>{{ m.home.browse }}</h2>
      </div>
      <ul class="tiles">
        @for (c of categories; track c) {
          <li>
            <a class="tile card" [routerLink]="i18n.path(c)">
              <strong>{{ m.categories[c] }}</strong>
              <span>{{ m.common.listings(categoryCount(c)) }}</span>
            </a>
          </li>
        }
      </ul>
    </section>

    <section class="section container">
      <div class="section-head">
        <h2>{{ m.home.featured }}</h2>
        <a class="link" [routerLink]="i18n.path('horses')">{{ m.home.viewAll }}</a>
      </div>
      <div class="grid">
        @if (latest.data(); as page) {
          @for (listing of page.items; track listing.id) {
            <app-listing-card [listing]="listing" />
          }
        } @else {
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="skeleton card-skeleton"></div>
          }
        }
      </div>
    </section>

    @if (facets.data(); as f) {
      <section class="section container browse-by">
        <div>
          <h2>{{ m.home.breeds }}</h2>
          <ul class="links">
            @for (b of f.breeds.slice(0, 12); track b.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ breed: b.value }">
                  {{ breedLabel(b.value) }} <span>{{ b.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
        <div>
          <h2>{{ m.home.disciplines }}</h2>
          <ul class="links">
            @for (d of f.disciplines.slice(0, 12); track d.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ discipline: d.value }">
                  {{ disciplineLabel(d.value) }} <span>{{ d.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
        <div>
          <h2>{{ m.home.countries }}</h2>
          <ul class="links">
            @for (c of f.countries.slice(0, 12); track c.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ country: c.value }">
                  <span aria-hidden="true" class="flag">{{ flagOf(c.value) }}</span>
                  {{ i18n.country(c.value) }} <span>{{ c.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
      </section>
    }

    <section class="section trust">
      <div class="container">
        <h2>{{ m.home.trustTitle }}</h2>
        <ul>
          @for (point of m.home.trust; track $index) {
            <li>
              <app-icon name="shield" [size]="28" />
              <h3>{{ point.title }}</h3>
              <p>{{ point.text }}</p>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    .hero {
      padding-block: 64px 72px;
      background:
        radial-gradient(circle at 85% 20%, rgb(200 155 74 / 28%), transparent 45%),
        linear-gradient(160deg, var(--forest), var(--forest-700));
      color: #fff;
    }
    h1 {
      max-width: 14ch;
      font-size: clamp(2.2rem, 6vw, 3.6rem);
      color: #fff;
    }
    .lead {
      max-width: 56ch;
      margin: 14px 0 28px;
      font-size: 1.1rem;
      color: rgb(255 255 255 / 85%);
    }
    .search {
      display: grid;
      grid-template-columns: 1fr 220px auto;
      gap: 8px;
      max-width: 820px;
      padding: 8px;
      border-radius: var(--radius);
      background: rgb(255 255 255 / 12%);
      backdrop-filter: blur(6px);
    }
    .search .input,
    .search .select {
      min-height: 48px;
      border: 0;
      color: var(--ink);
    }
    @media (max-width: 700px) {
      .search {
        grid-template-columns: 1fr;
      }
    }
    .demo {
      margin-top: 24px;
    }
    .tiles {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tile {
      display: grid;
      gap: 4px;
      padding: 22px;
      transition: border-color 0.15s;
    }
    .tile:hover {
      border-color: var(--forest);
    }
    .tile strong {
      font-family: var(--font-display);
      font-size: 1.25rem;
      color: var(--forest);
    }
    .tile span {
      color: var(--muted);
      font-size: 0.9rem;
    }
    .card-skeleton {
      height: 360px;
    }
    .browse-by {
      display: grid;
      gap: 32px;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }
    .browse-by h2 {
      margin-bottom: 14px;
      font-size: 1.35rem;
    }
    .links {
      display: grid;
      gap: 2px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .links a {
      display: flex;
      gap: 8px;
      align-items: baseline;
      padding: 6px 0;
      border-bottom: 1px solid var(--line);
    }
    .links a:hover {
      color: var(--moss);
    }
    .links a span:last-child {
      margin-left: auto;
      color: var(--muted);
      font-size: 0.85rem;
    }
    .trust {
      background: var(--paper);
      border-block: 1px solid var(--line);
    }
    .trust h2 {
      margin-bottom: 28px;
      font-size: clamp(1.5rem, 3vw, 2rem);
    }
    .trust ul {
      display: grid;
      gap: 28px;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .trust app-icon {
      color: var(--brass);
    }
    .trust h3 {
      margin: 10px 0 6px;
      font-size: 1.15rem;
    }
    .trust p {
      margin: 0;
      color: var(--muted);
    }
  `,
})
export class Home {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly categories = CATEGORIES;
  protected readonly flagOf = flag;
  private readonly router = inject(Router);

  protected readonly latest = apiResource({
    params: () => true,
    load: (client) => client.listings.search({ query: { category: "horses", perPage: 8 } }),
  });
  protected readonly facets = apiResource({
    params: () => true,
    load: (client) => client.listings.facets(),
  });

  private readonly counts = computed(
    () => new Map((this.facets.data()?.categories ?? []).map((c) => [c.value, c.count])),
  );

  constructor() {
    inject(Seo).set({});
  }

  protected categoryCount(category: Category): number {
    return this.counts().get(category) ?? 0;
  }

  protected breedLabel(slug: string): string {
    return breedName(slug);
  }

  protected disciplineLabel(value: string): string {
    return (this.m.disciplines as Readonly<Record<string, string>>)[value] ?? value;
  }

  protected search(event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const q = formText(data, "q");
    const category = formText(data, "category") || "horses";
    void this.router.navigate([this.i18n.path(category)], { queryParams: q ? { q } : {} });
  }
}
