import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { breedName, CATEGORIES, type Category } from "../../../shared/vocabulary";
import { LOCALES } from "../../../shared/locales";
import { apiResource } from "../core/api-resource";
import { formText } from "../core/forms";
import { Seo } from "../core/seo";
import { SHOWCASE, type ShowcasePhoto, srcset } from "../core/showcase";
import { flag, I18n } from "../i18n/i18n";
import { headerOverPhoto } from "../layout/header-theme";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { StoreCard } from "../ui/store-card";

/** The category tiles, in the order they are laid out (the first is the big one). */
const TILES = [
  { key: "horses", photo: SHOWCASE.horses },
  { key: "tack", photo: SHOWCASE.tack },
  { key: "transport", photo: SHOWCASE.transport },
  { key: "property", photo: SHOWCASE.property },
] as const satisfies ReadonlyArray<{ key: Category; photo: ShowcasePhoto }>;

@Component({
  selector: "app-home",
  imports: [RouterLink, Icon, ListingCard, StoreCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero under-header">
      <img
        class="backdrop"
        [src]="photos.hero.medium"
        [srcset]="heroSrcset"
        sizes="100vw"
        alt=""
        width="1920"
        height="1281"
        fetchpriority="high"
      />
      <div class="container content">
        <p class="kicker">{{ m.home.kicker }}</p>
        <h1>{{ m.home.title }}</h1>
        <p class="lead">{{ m.home.lead }}</p>
        <form class="searchbar" role="search" (submit)="search($event)">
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
            <app-icon name="search" [size]="18" /> {{ m.home.search }}
          </button>
        </form>
      </div>
      <a class="credit" [href]="photos.hero.source" rel="noopener" target="_blank"
        >{{ m.listing.photoCredits }}: {{ photos.hero.author }}, {{ photos.hero.license }}</a
      >
    </section>

    <section class="container stats" [attr.aria-label]="m.home.kicker">
      <dl>
        <div>
          <dd>{{ i18n.number(listingTotal()) }}</dd>
          <dt>{{ m.home.stats.listings }}</dt>
        </div>
        <div>
          <dd>{{ i18n.number(storeTotal()) }}</dd>
          <dt>{{ m.home.stats.sellers }}</dt>
        </div>
        <div>
          <dd>{{ i18n.number(countryTotal()) }}</dd>
          <dt>{{ m.home.stats.countries }}</dt>
        </div>
        <div>
          <dd>{{ i18n.number(languageTotal) }}</dd>
          <dt>{{ m.home.stats.languages }}</dt>
        </div>
      </dl>
      <p class="notice">{{ m.home.demoNotice }}</p>
    </section>

    <section class="section container">
      <div class="section-head reveal">
        <div>
          <p class="eyebrow">01</p>
          <h2>{{ m.home.browse }}</h2>
        </div>
      </div>
      <ul class="tiles">
        @for (t of tiles; track t.key; let first = $first) {
          <li class="reveal" [class.big]="first">
            <a class="tile" [routerLink]="i18n.path(t.key)">
              <img
                [src]="first ? t.photo.medium : t.photo.small"
                alt=""
                width="1280"
                height="853"
                loading="lazy"
              />
              <span class="label">{{ m.categories[t.key] }}</span>
              <span class="count">{{ m.common.listings(categoryCount(t.key)) }}</span>
              <span class="go"><app-icon name="arrow-right" [size]="18" /></span>
            </a>
          </li>
        }
        <li class="reveal">
          <a class="tile" [routerLink]="i18n.path('sellers')">
            <img [src]="photos.sellers.small" alt="" width="500" height="333" loading="lazy" />
            <span class="label">{{ m.nav.sellers }}</span>
            <span class="count">{{ m.sellers.results(storeTotal()) }}</span>
            <span class="go"><app-icon name="arrow-right" [size]="18" /></span>
          </a>
        </li>
      </ul>
    </section>

    <section class="container latest">
      <div class="section-head reveal">
        <div>
          <p class="eyebrow">02</p>
          <h2>{{ m.home.featured }}</h2>
        </div>
        <a class="link" [routerLink]="i18n.path('horses')"
          >{{ m.home.viewAll }} <app-icon name="arrow-right" [size]="16"
        /></a>
      </div>
      <div class="grid rail-sm">
        @if (latest.data(); as page) {
          @for (listing of page.items; track listing.id) {
            <app-listing-card class="reveal" [listing]="listing" />
          }
        } @else {
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="skeleton card-skeleton"></div>
          }
        }
      </div>
    </section>

    @if (breedNames().length) {
      <div class="marquee" aria-hidden="true">
        <div class="track">
          @for (round of [0, 1]; track round) {
            @for (b of breedNames(); track b) {
              <span>{{ b }}</span>
              <span class="star">✦</span>
            }
          }
        </div>
      </div>
    }

    @if (stores().length) {
      <section class="section dark stores">
        <div class="container">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">03</p>
              <h2>{{ m.nav.sellers }}</h2>
              <p>{{ m.sellers.lead }}</p>
            </div>
            <a class="link" [routerLink]="i18n.path('sellers')"
              >{{ m.home.viewAll }} <app-icon name="arrow-right" [size]="16"
            /></a>
          </div>
          <div class="rail">
            @for (s of stores(); track s.slug) {
              <app-store-card [store]="s" />
            }
          </div>
        </div>
      </section>
    }

    <section class="section container split">
      <figure class="reveal">
        <img [src]="photos.trust.medium" alt="" width="1280" height="853" loading="lazy" />
      </figure>
      <div class="trust">
        <p class="eyebrow">04</p>
        <h2>{{ m.home.trustTitle }}</h2>
        <ol>
          @for (point of m.home.trust; track $index; let i = $index) {
            <li class="reveal">
              <span class="n">0{{ i + 1 }}</span>
              <div>
                <h3>{{ point.title }}</h3>
                <p>{{ point.text }}</p>
              </div>
            </li>
          }
        </ol>
      </div>
    </section>

    @if (facets.data(); as f) {
      <section class="container browse-by reveal">
        <div>
          <h2>{{ m.home.breeds }}</h2>
          <ul class="links">
            @for (b of f.breeds.slice(0, 8); track b.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ breed: b.value }">
                  <span>{{ breedLabel(b.value) }}</span> <span class="n">{{ b.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
        <div>
          <h2>{{ m.home.disciplines }}</h2>
          <ul class="links">
            @for (d of f.disciplines.slice(0, 8); track d.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ discipline: d.value }">
                  <span>{{ disciplineLabel(d.value) }}</span> <span class="n">{{ d.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
        <div>
          <h2>{{ m.home.countries }}</h2>
          <ul class="links">
            @for (c of f.countries.slice(0, 8); track c.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ country: c.value }">
                  <span
                    ><span aria-hidden="true" class="flag">{{ flagOf(c.value) }}</span>
                    {{ i18n.country(c.value) }}</span
                  >
                  <span class="n">{{ c.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
      </section>
    }

    <p class="container credits">
      {{ m.listing.photoCredits }}:
      @for (p of creditedPhotos; track p.source; let last = $last) {
        <a [href]="p.source" rel="noopener" target="_blank">{{ p.author }}</a> ({{ p.license }}){{
          last ? "." : ","
        }}
      }
    </p>
  `,
  styles: `
    /* The opening photograph */
    .hero {
      position: relative;
      display: grid;
      align-items: end;
      min-height: clamp(620px, 100svh, 960px);
      color: #fff;
      isolation: isolate;
      overflow: hidden;
      background: var(--night);
    }
    .backdrop {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: 50% 30%;
      animation: settle 2.4s var(--ease) both;
    }
    @keyframes settle {
      from {
        transform: scale(1.06);
      }
      to {
        transform: none;
      }
    }
    .hero::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background:
        linear-gradient(
          180deg,
          rgb(10 18 14 / 55%) 0%,
          rgb(10 18 14 / 0%) 26%,
          rgb(10 18 14 / 8%) 40%,
          rgb(10 18 14 / 78%) 100%
        ),
        linear-gradient(90deg, rgb(10 18 14 / 50%), rgb(10 18 14 / 0%) 65%);
    }
    .content {
      padding-block: calc(var(--header-h) + 40px) clamp(48px, 8vw, 96px);
      animation: rise 1.2s var(--ease) 0.15s both;
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(24px);
      }
    }
    .kicker {
      margin: 0 0 18px;
      font-family: var(--font-display);
      font-style: italic;
      font-size: clamp(1.2rem, 2vw, 1.6rem);
      color: #f1dcb5;
      text-shadow: 0 1px 18px rgb(0 0 0 / 45%);
    }
    h1 {
      max-width: 11ch;
      font-size: var(--display-xl);
      line-height: 0.92;
      letter-spacing: -0.025em;
      text-shadow: 0 2px 30px rgb(0 0 0 / 25%);
    }
    .lead {
      max-width: 46ch;
      margin: 24px 0 32px;
      font-size: clamp(1.05rem, 1.5vw, 1.25rem);
      color: rgb(255 255 255 / 88%);
    }
    .credit {
      position: absolute;
      inset-inline-end: var(--gutter);
      inset-block-end: 16px;
      font-size: 0.68rem;
      color: rgb(255 255 255 / 60%);
    }
    .credit:hover {
      color: #fff;
      text-decoration: underline;
    }
    @media (max-width: 640px) {
      .credit {
        inset-inline-start: var(--gutter);
        inset-block-end: 10px;
      }
    }

    /* The numbers under the photo */
    .stats {
      display: grid;
      gap: 28px;
      padding-block: clamp(32px, 5vw, 56px) 0;
    }
    dl {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      margin: 0;
      border-block-end: 1px solid var(--line-strong);
    }
    dl div {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 24px 28px;
      border-inline-start: 1px solid var(--line-strong);
    }
    dl div:first-child {
      padding-inline-start: 0;
      border-inline-start: 0;
    }
    dd {
      margin: 0;
      font-family: var(--font-display);
      font-size: clamp(2.6rem, 5vw, 4.2rem);
      line-height: 1;
      letter-spacing: -0.02em;
      font-variant-numeric: lining-nums;
    }
    dt {
      font-size: var(--text-sm);
      color: var(--muted);
    }
    @media (max-width: 640px) {
      dl {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      dl div:nth-child(3) {
        padding-inline-start: 0;
        border-inline-start: 0;
      }
    }

    /* Category tiles */
    .tiles {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-auto-rows: clamp(200px, 19vw, 280px);
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tiles .big {
      grid-column: span 2;
      grid-row: span 2;
    }
    @media (max-width: 860px) {
      .tiles {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-rows: 190px;
        gap: 10px;
      }
      .tiles .big {
        grid-row: span 1;
      }
      .tiles :not(.big) .label {
        padding-inline-end: 0;
        font-size: 1.3rem;
      }
      .tiles :not(.big) .go {
        display: none;
      }
    }
    .tile {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      height: 100%;
      padding: clamp(16px, 2vw, 26px);
      overflow: hidden;
      border-radius: var(--radius-lg);
      color: #fff;
      isolation: isolate;
      background: var(--night-2);
    }
    .tile img {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.8s var(--ease);
    }
    .tile::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(180deg, rgb(10 18 14 / 0%) 30%, rgb(10 18 14 / 78%) 100%);
    }
    .tile:hover img {
      transform: scale(1.06);
    }
    .label {
      font-family: var(--font-display);
      font-size: clamp(1.5rem, 2.6vw, 2.2rem);
      line-height: 1;
      hyphens: auto;
      padding-inline-end: 44px;
    }
    .big .label {
      font-size: clamp(2rem, 4.4vw, 3.6rem);
    }
    .count {
      margin-block-start: 6px;
      font-size: var(--text-sm);
      color: rgb(255 255 255 / 80%);
    }
    .go {
      position: absolute;
      inset-inline-end: clamp(14px, 2vw, 22px);
      inset-block-end: clamp(14px, 2vw, 22px);
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: rgb(255 255 255 / 18%);
      border: 1px solid rgb(255 255 255 / 40%);
      backdrop-filter: blur(8px);
      transition:
        background-color 0.3s,
        color 0.3s,
        transform 0.3s var(--ease);
    }
    .tile:hover .go {
      background: #fff;
      color: var(--ink);
      transform: translateX(3px);
    }

    .latest {
      padding-block-end: clamp(56px, 9vw, 120px);
    }
    .card-skeleton {
      aspect-ratio: 4 / 3;
    }

    /* The breeds ribbon */
    .marquee {
      overflow: hidden;
      padding-block: 26px;
      border-block: 1px solid var(--line-strong);
      mask: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
    }
    .track {
      display: flex;
      gap: 32px;
      width: max-content;
      animation: marquee 60s linear infinite;
    }
    .track span {
      flex: none;
      font-family: var(--font-display);
      font-style: italic;
      font-size: clamp(2rem, 4vw, 3.4rem);
      line-height: 1;
      white-space: nowrap;
    }
    .track .star {
      font-style: normal;
      font-size: 1.2rem;
      align-self: center;
      color: var(--accent);
    }
    @keyframes marquee {
      to {
        transform: translateX(-50%);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .track {
        animation: none;
      }
    }

    /* Stores on the dark band */
    .stores {
      margin-block-start: clamp(56px, 9vw, 120px);
    }
    .stores .rail {
      grid-auto-columns: minmax(300px, 1fr);
    }

    /* Photo and promises */
    .split {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: clamp(32px, 6vw, 96px);
      align-items: center;
    }
    @media (max-width: 860px) {
      .split {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    figure {
      margin: 0;
      overflow: hidden;
      border-radius: var(--radius-lg);
      aspect-ratio: 4 / 5;
    }
    figure img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: 35% 50%;
    }
    .trust h2 {
      margin-block: 14px clamp(28px, 4vw, 48px);
      font-size: var(--display-md);
      line-height: 1;
    }
    .trust ol {
      display: grid;
      gap: 0;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .trust li {
      display: grid;
      grid-template-columns: 56px minmax(0, 1fr);
      gap: 16px;
      padding-block: 22px;
      border-block-start: 1px solid var(--line-strong);
    }
    .trust .n {
      font-family: var(--font-display);
      font-size: 1.8rem;
      line-height: 1;
      color: var(--accent);
    }
    .trust h3 {
      margin: 0 0 6px;
      font-size: 1.1rem;
    }
    .trust p {
      margin: 0;
      color: var(--muted);
    }

    /* Browse by breed, discipline, country */
    .browse-by {
      display: grid;
      gap: 48px;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
    }
    .browse-by h2 {
      margin-block-end: 14px;
      font-size: 1.9rem;
    }
    .links {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .links a {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      align-items: baseline;
      padding: 11px 0;
      border-block-end: 1px solid var(--line);
      transition:
        padding 0.25s var(--ease),
        color 0.2s;
    }
    .links a:hover {
      padding-inline-start: 6px;
      color: var(--brand);
    }
    .links .n {
      color: var(--muted);
      font-size: var(--text-sm);
      font-variant-numeric: tabular-nums;
    }

    .credits {
      margin-block: clamp(48px, 6vw, 80px) 0;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .credits a {
      text-decoration: underline;
    }
  `,
})
export class Home {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly categories = CATEGORIES;
  protected readonly flagOf = flag;
  protected readonly photos = SHOWCASE;
  protected readonly heroSrcset = srcset(SHOWCASE.hero);
  protected readonly tiles = TILES;
  /** Every photo on the page but the opening one, which carries its own credit. */
  protected readonly creditedPhotos = [
    ...TILES.map((t) => t.photo),
    SHOWCASE.sellers,
    SHOWCASE.trust,
  ];
  protected readonly languageTotal = LOCALES.length;
  private readonly router = inject(Router);

  protected readonly latest = apiResource({
    params: () => true,
    load: (client) => client.listings.search({ query: { category: "horses", perPage: 8 } }),
  });
  protected readonly facets = apiResource({
    params: () => true,
    load: (client) => client.listings.facets(),
  });
  protected readonly storePage = apiResource({
    params: () => true,
    load: (client) => client.sellers.list({ query: {} }),
  });

  /** The first few stores, to show the stores exist. */
  protected readonly stores = computed(() => (this.storePage.data()?.items ?? []).slice(0, 6));
  protected readonly storeTotal = computed(() => this.storePage.data()?.total ?? 0);
  protected readonly listingTotal = computed(() =>
    (this.facets.data()?.categories ?? []).reduce((sum, c) => sum + c.count, 0),
  );
  protected readonly countryTotal = computed(() => this.facets.data()?.countries.length ?? 0);
  protected readonly breedNames = computed(() =>
    (this.facets.data()?.breeds ?? []).map((b) => breedName(b.value)),
  );

  private readonly counts = computed(
    () => new Map((this.facets.data()?.categories ?? []).map((c) => [c.value, c.count])),
  );

  constructor() {
    inject(Seo).set({});
    headerOverPhoto();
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
