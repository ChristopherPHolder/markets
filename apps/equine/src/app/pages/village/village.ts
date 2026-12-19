import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ShopCard as Shop } from "../../../../shared/domain";
import { SHOP_KINDS, type ShopKind } from "../../../../shared/village";
import { apiResource } from "../../core/api-resource";
import { Seo } from "../../core/seo";
import { SHOWCASE, srcset } from "../../core/showcase";
import { I18n } from "../../i18n/i18n";
import { headerOverPhoto } from "../../layout/header-theme";
import { Icon } from "../../ui/icon";
import { ProductCard } from "../../ui/product-card";
import { ShopCard } from "../../ui/shop-card";
import { VillageMap } from "../../ui/village-map";
import { livery } from "../../../../shared/livery";
import { SizedPipe } from "../../core/image";

/** The village: the show ground's stands, open all year. */
@Component({
  selector: "app-village",
  imports: [RouterLink, Icon, ProductCard, ShopCard, SizedPipe, VillageMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero under-header dark">
      <img
        class="backdrop"
        [src]="photo.medium"
        [attr.srcset]="srcsetOf(photo)"
        sizes="100vw"
        alt=""
        width="1920"
        height="1080"
        fetchpriority="high"
      />
      <div class="container content">
        <p class="kicker">{{ m.village.kicker }}</p>
        <h1>{{ m.village.title }}</h1>
        <p class="lead">{{ m.village.lead }}</p>
        <div class="promises">
          <span><app-icon name="tent" [size]="16" /> {{ m.checkout.methods.collect }}</span>
          <span><app-icon name="stable" [size]="16" /> {{ m.checkout.methods.stable }}</span>
          <span><app-icon name="truck" [size]="16" /> {{ m.checkout.methods.ship }}</span>
        </div>
      </div>
      <a class="credit" [href]="photo.source" rel="noopener" target="_blank">
        {{ photo.author }}, {{ photo.license }}
      </a>
    </section>

    <div class="container">
      <p class="notice sample">{{ m.village.sample }}</p>
    </div>

    @if (overview.data(); as o) {
      <section class="container section">
        <div class="section-head">
          <div>
            <p class="eyebrow">01</p>
            <h2>{{ m.village.departments }}</h2>
          </div>
          <a class="link more" [routerLink]="i18n.path('village', 'products')">
            {{ m.village.allProducts }} <app-icon name="arrow-right" [size]="16" />
          </a>
        </div>
        <ul class="departments">
          @for (d of o.departments; track d.department) {
            <li>
              <a
                [routerLink]="i18n.path('village', 'products')"
                [queryParams]="{ department: d.department }"
              >
                <span class="thumb">
                  @if (d.image) {
                    <img [src]="d.image | sized" alt="" loading="lazy" width="200" height="200" />
                  }
                </span>
                <span class="name">{{ m.departments[d.department] }}</span>
                <span class="count">{{ i18n.number(d.count) }}</span>
              </a>
            </li>
          }
        </ul>
      </section>

      <section class="plan-band dark">
        <div class="container section">
          <div class="section-head">
            <div>
              <p class="eyebrow">02</p>
              <h2>{{ m.village.plan }}</h2>
              <p class="sub">{{ m.village.standsLead }}</p>
            </div>
          </div>
          <app-village-map class="map" [shops]="o.shops" />
          <div class="plan" role="list">
            @for (row of rows(); track row.kind) {
              <div class="avenue" role="listitem">
                <p class="avenue-name">{{ m.shopKinds[row.kind] }}</p>
                <ul class="tents">
                  @for (s of row.shops; track s.slug) {
                    <li>
                      <a [routerLink]="i18n.path('village', 'stands', s.slug)">
                        <span
                          class="code"
                          [style.background]="colours(s.name).ground"
                          [style.color]="colours(s.name).accent"
                          >{{ s.stand }}</span
                        >
                        <span class="tent-name">{{ s.name }}</span>
                      </a>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        </div>
      </section>

      <section class="container section">
        <div class="section-head">
          <div>
            <p class="eyebrow">03</p>
            <h2>{{ m.village.picks }}</h2>
          </div>
        </div>
        <div class="grid picks rail-sm">
          @for (p of o.picks; track p.shop.slug + p.slug) {
            <app-product-card [product]="p" />
          }
        </div>
      </section>

      <section class="container section">
        <div class="section-head">
          <div>
            <p class="eyebrow">04</p>
            <h2>{{ m.village.stands }}</h2>
          </div>
        </div>
        <div class="grid stands">
          @for (s of o.shops; track s.slug) {
            <app-shop-card [shop]="s" />
          }
        </div>
      </section>
    } @else {
      <div class="container section">
        <div class="skeleton" style="height: 420px"></div>
      </div>
    }
  `,
  styles: `
    .hero {
      position: relative;
      display: grid;
      align-items: end;
      min-height: clamp(520px, 78svh, 820px);
      overflow: hidden;
      isolation: isolate;
      color: #fff;
    }
    .backdrop {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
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
          rgb(10 18 14 / 5%) 30%,
          rgb(10 18 14 / 82%) 100%
        ),
        linear-gradient(90deg, rgb(10 18 14 / 45%), transparent 60%);
    }
    .content {
      padding-block: calc(var(--header-h) + 48px) clamp(48px, 7vw, 88px);
    }
    .kicker {
      margin: 0 0 14px;
      font-family: var(--font-display);
      font-style: italic;
      font-size: clamp(1.2rem, 2vw, 1.6rem);
      color: #f1dcb5;
    }
    h1 {
      font-size: var(--display-xl);
      line-height: 0.9;
      letter-spacing: -0.025em;
    }
    .lead {
      max-width: 52ch;
      margin: 22px 0 0;
      font-size: clamp(1.05rem, 1.5vw, 1.22rem);
      color: rgb(255 255 255 / 88%);
    }
    .promises {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-block-start: 28px;
    }
    .promises span {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 16px;
      border: 1px solid rgb(255 255 255 / 25%);
      border-radius: 999px;
      background: rgb(255 255 255 / 10%);
      backdrop-filter: blur(10px);
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .credit {
      position: absolute;
      inset-inline-end: var(--gutter);
      inset-block-end: 14px;
      font-size: 0.68rem;
      color: rgb(255 255 255 / 60%);
    }
    .sample {
      margin-block-start: 28px;
    }
    .more {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .sub {
      max-width: 56ch;
      margin: 12px 0 0;
      color: var(--muted);
    }

    .departments {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
      gap: 22px 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .departments a {
      display: grid;
      justify-items: center;
      gap: 4px;
      text-align: center;
      color: inherit;
    }
    .thumb {
      display: block;
      width: 100%;
      max-width: 132px;
      aspect-ratio: 1;
      margin-block-end: 8px;
      overflow: hidden;
      border-radius: 50%;
      background: var(--surface);
      box-shadow: inset 0 0 0 1px var(--line);
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.6s var(--ease);
    }
    .departments a:hover img {
      transform: scale(1.08);
    }
    .name {
      font-weight: 600;
      font-size: var(--text-sm);
      line-height: 1.25;
    }
    .count {
      font-size: var(--text-xs);
      color: var(--muted);
    }

    /* The plan: avenues of tents, as on a show ground's map. */
    .plan-band {
      background:
        radial-gradient(circle at 15% 0%, rgb(163 116 58 / 18%), transparent 40%), var(--night);
    }
    .map {
      margin-block-end: clamp(28px, 4vw, 44px);
    }
    .plan {
      display: grid;
      gap: 0;
      border-block-start: 1px dashed var(--line-strong);
    }
    .avenue {
      display: grid;
      grid-template-columns: minmax(150px, 220px) minmax(0, 1fr);
      gap: 24px;
      align-items: center;
      padding-block: 22px;
      border-block-end: 1px dashed var(--line-strong);
    }
    .avenue-name {
      margin: 0;
      font-family: var(--font-display);
      font-size: 1.5rem;
      line-height: 1.1;
    }
    .tents {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tents a {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px 8px 8px;
      border: 1px solid var(--line-strong);
      border-radius: 12px;
      color: inherit;
      transition:
        background-color 0.2s,
        border-color 0.2s;
    }
    .tents a:hover {
      border-color: var(--accent-200);
      background: rgb(255 255 255 / 6%);
    }
    .code {
      display: grid;
      place-items: center;
      min-width: 44px;
      height: 36px;
      padding-inline: 6px;
      border-radius: 8px;
      background: var(--accent-200);
      color: var(--night);
      font-weight: 700;
      font-size: var(--text-sm);
    }
    .tent-name {
      font-weight: 500;
    }
    @media (max-width: 720px) {
      .avenue {
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }
    }

    .picks {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    }
    .stands {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    }
  `,
})
export class Village {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly photo = SHOWCASE.village;
  /** A stand's colours, as on its tent and crest. */
  protected readonly colours = livery;
  protected readonly srcsetOf = srcset;

  protected readonly overview = apiResource({
    params: () => true,
    load: (client) => client.village.overview(),
  });

  /** The stands, grouped into avenues by what they sell. */
  protected readonly rows = computed(() => {
    const shops = this.overview.data()?.shops ?? [];
    const byKind = new Map<ShopKind, Shop[]>();
    for (const shop of shops) byKind.set(shop.kind, [...(byKind.get(shop.kind) ?? []), shop]);
    return SHOP_KINDS.filter((kind) => byKind.has(kind)).map((kind) => ({
      kind,
      shops: byKind.get(kind)!,
    }));
  });

  constructor() {
    headerOverPhoto();
    inject(Seo).set({ title: this.m.village.title, description: this.m.village.lead });
  }
}
