import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type { Facets } from "../../../shared/domain";
import {
  breedName,
  LEVEL_BANDS,
  LICENCES,
  type LevelBand,
  VEHICLE_TYPES,
} from "../../../shared/vocabulary";
import { apiResource } from "../core/api-resource";
import { formText } from "../core/forms";
import { bandQuery } from "../core/search-query";
import { Seo } from "../core/seo";
import { SHOWCASE, srcset } from "../core/showcase";
import { flag, I18n } from "../i18n/i18n";
import { headerOverPhoto } from "../layout/header-theme";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { ProductCard } from "../ui/product-card";
import { StoreCard } from "../ui/store-card";
import { VehicleIcon } from "../ui/vehicle-icon";
import { SizedPipe, SrcsetPipe } from "../core/image";

/** Budgets offered in the opening search, in the visitor's currency. */
const BUDGETS = [10_000, 25_000, 50_000, 100_000, 250_000] as const;

@Component({
  selector: "app-home",
  imports: [
    RouterLink,
    Icon,
    ListingCard,
    ProductCard,
    StoreCard,
    VehicleIcon,
    SizedPipe,
    SrcsetPipe,
  ],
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
        <form class="searchbar finder" role="search" (submit)="search($event)">
          <label class="sr-only" for="home-q">{{ m.home.searchLabel }}</label>
          <input
            id="home-q"
            name="q"
            class="input"
            type="search"
            [placeholder]="m.home.searchPlaceholder"
          />
          <label class="sr-only" for="home-level">{{ m.home.level }}</label>
          <select id="home-level" name="band" class="select">
            <option value="">{{ m.home.anyLevel }}</option>
            @for (b of bands; track b.slug) {
              <option [value]="b.slug">{{ m.levelBands[b.slug] }}</option>
            }
          </select>
          <label class="sr-only" for="home-budget">{{ m.home.budget }}</label>
          <select id="home-budget" name="budget" class="select">
            <option value="">{{ m.home.anyBudget }}</option>
            @for (amount of budgets; track amount) {
              <option [value]="amount">{{ m.home.upTo(i18n.price(amount, currency())) }}</option>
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

    <p class="container notice demo">{{ m.home.demoNotice }}</p>

    <!-- Browse by height: one fence per band, more poles the higher it goes -->
    <section class="section container heights">
      <div class="section-head reveal">
        <div>
          <p class="eyebrow">01</p>
          <h2>{{ m.home.byHeight }}</h2>
          <p>{{ m.home.byHeightLead }}</p>
        </div>
      </div>
      <ul class="fences">
        @for (b of bands; track b.slug; let i = $index) {
          <li class="reveal">
            <a
              class="fence"
              [class.cross]="b.slug === 'young'"
              [routerLink]="i18n.path('horses')"
              [queryParams]="query(b.slug)"
              [style.--poles]="i === 0 ? 2 : i + 1"
            >
              <span class="jump" aria-hidden="true">
                <span class="wing"></span>
                <span class="poles">
                  @for (p of poles(b.slug, i); track p) {
                    <span class="pole" [style.--i]="p"></span>
                  }
                </span>
                <span class="wing"></span>
              </span>
              <span class="band">{{ m.levelBands[b.slug] }}</span>
              <span class="count">
                @if (facets.data()) {
                  {{ m.home.heightCount(bandCount(b.slug)) }}
                } @else {
                  &nbsp;
                }
              </span>
            </a>
          </li>
        }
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

    @if (stallions().length) {
      <section class="section dark studs">
        <div class="container">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">03</p>
              <h2>{{ m.home.stallions }}</h2>
              <p>{{ m.home.stallionsLead }}</p>
            </div>
            <a class="link" [routerLink]="i18n.path('stallions')"
              >{{ m.home.viewAll }} <app-icon name="arrow-right" [size]="16"
            /></a>
          </div>
          <div class="rail">
            @for (s of stallions(); track s.stable.slug + s.slug) {
              <a class="stud" [routerLink]="i18n.path('stables', s.stable.slug, 'horses', s.slug)">
                <span class="portrait">
                  @if (s.image) {
                    <img
                      [src]="s.image | sized"
                      [attr.srcset]="s.image | srcset"
                      sizes="(max-width: 640px) 70vw, 300px"
                      [alt]="s.name"
                      width="480"
                      height="600"
                      loading="lazy"
                    />
                  }
                  @if (s.levelCm) {
                    <span class="level">{{ i18n.jump(s.levelCm) }}</span>
                  }
                </span>
                <span class="name">{{ s.name }}</span>
                @if (s.sire) {
                  <span class="by"
                    >{{ s.sire }}
                    @if (s.damSire) {
                      <span class="x">×</span> {{ s.damSire }}
                    }
                  </span>
                }
                <span class="fee">
                  {{
                    s.studFee === null
                      ? m.stallions.feeOnRequest
                      : m.stallions.fee + " " + i18n.price(s.studFee, s.studCurrency ?? "EUR")
                  }}
                </span>
              </a>
            }
          </div>
        </div>
      </section>
    }

    @if (stores().length) {
      <section class="section container">
        <div class="section-head reveal">
          <div>
            <p class="eyebrow">04</p>
            <h2>{{ m.home.stables }}</h2>
            <p>{{ m.home.stablesLead }}</p>
          </div>
          <a class="link" [routerLink]="i18n.path('stables')"
            >{{ m.home.viewAll }} <app-icon name="arrow-right" [size]="16"
          /></a>
        </div>
        <div class="rail yards">
          @for (s of stores(); track s.slug) {
            <app-store-card [store]="s" />
          }
        </div>
      </section>
    }

    <!-- Transport by kind, from a trailer behind the car to a lorry you live in -->
    <section class="section container">
      <div class="section-head reveal">
        <div>
          <p class="eyebrow">05</p>
          <h2>{{ m.home.transport }}</h2>
          <p>{{ m.home.transportLead }}</p>
        </div>
        <a class="link" [routerLink]="i18n.path('transport')"
          >{{ m.home.viewAll }} <app-icon name="arrow-right" [size]="16"
        /></a>
      </div>
      <div class="road">
        <a class="road-photo reveal" [routerLink]="i18n.path('transport')">
          <img [src]="photos.transport.medium" alt="" width="1280" height="853" loading="lazy" />
          <span class="label">{{ m.categories.transport }}</span>
          <span class="count">{{ m.common.listings(transportTotal()) }}</span>
        </a>
        @for (v of vehicles; track v) {
          <a
            class="vehicle reveal"
            [routerLink]="i18n.path('transport')"
            [queryParams]="{ vehicleType: v }"
          >
            <app-vehicle-icon [type]="v" [width]="132" />
            <span class="v-label">{{ m.vehicleTypes[v] }}</span>
            <span class="v-meta">
              <span class="chip">{{ m.listing.licence }} {{ licences[v] }}</span>
              <span>{{ m.common.listings(vehicleCount(v)) }}</span>
            </span>
          </a>
        }
      </div>
    </section>

    <!-- The show village: a striped awning over the stands -->
    <section class="village">
      <div class="awning" aria-hidden="true"><span></span></div>
      <div class="container village-in">
        <div class="village-copy reveal">
          <p class="eyebrow">06</p>
          <h2>{{ m.home.village }}</h2>
          <p>{{ m.home.villageLead }}</p>
          <a class="btn btn-primary" [routerLink]="i18n.path('village')"
            >{{ m.home.villageCta }} <app-icon name="arrow-right" [size]="16"
          /></a>
        </div>
        @if (village.data(); as v) {
          <ul class="departments reveal">
            @for (d of v.departments.slice(0, 8); track d.department) {
              <li>
                <a
                  [routerLink]="i18n.path('village', 'products')"
                  [queryParams]="{ department: d.department }"
                >
                  <span class="thumb">
                    @if (d.image) {
                      <img [src]="d.image | sized" alt="" width="160" height="160" loading="lazy" />
                    }
                  </span>
                  <span>{{ m.departments[d.department] }}</span>
                </a>
              </li>
            }
          </ul>
        }
      </div>
      @if (village.data(); as v) {
        @if (v.picks.length) {
          <div class="container">
            <div class="grid rail-sm picks">
              @for (p of v.picks.slice(0, 4); track p.shop.slug + p.slug) {
                <app-product-card class="reveal" [product]="p" />
              }
            </div>
          </div>
        }
      }
    </section>

    <section class="section container split">
      <figure class="reveal">
        <img [src]="photos.trust.medium" alt="" width="1280" height="853" loading="lazy" />
      </figure>
      <div class="trust">
        <p class="eyebrow">07</p>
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
          <h2>{{ m.home.studbooks }}</h2>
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
          <h2>{{ m.home.sires }}</h2>
          <ul class="links">
            @for (s of f.sires.slice(0, 8); track s.value) {
              <li>
                <a [routerLink]="i18n.path('horses')" [queryParams]="{ sire: s.value }">
                  <span>{{ s.value }}</span> <span class="n">{{ s.count }}</span>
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
      min-height: clamp(640px, 100svh, 980px);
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
      object-position: 50% 35%;
    }
    @media (max-width: 760px) {
      /* Narrow screens keep the horse's head and the fence in the frame. */
      .backdrop {
        object-position: 74% 40%;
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
          rgb(10 18 14 / 10%) 42%,
          rgb(10 18 14 / 82%) 100%
        ),
        linear-gradient(90deg, rgb(10 18 14 / 55%), rgb(10 18 14 / 0%) 65%);
    }
    .content {
      padding-block: calc(var(--header-h) + 40px) clamp(56px, 8vw, 104px);
      animation: rise 1.2s var(--ease) 0.15s both;
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(24px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .content {
        animation: none;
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
      max-width: 12ch;
      font-size: var(--display-xl);
      line-height: 0.92;
      letter-spacing: -0.025em;
      text-shadow: 0 2px 30px rgb(0 0 0 / 25%);
    }
    .lead {
      max-width: 48ch;
      margin: 24px 0 32px;
      font-size: clamp(1.05rem, 1.5vw, 1.25rem);
      color: rgb(255 255 255 / 88%);
    }
    .finder {
      max-width: 880px;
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
    .demo {
      margin-block-start: clamp(24px, 3vw, 40px);
    }

    /* Fences, one per band */
    .fences {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 14px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    @media (max-width: 960px) {
      .fences {
        grid-auto-flow: column;
        grid-template-columns: none;
        grid-auto-columns: minmax(200px, 1fr);
        overflow-x: auto;
        scroll-snap-type: x mandatory;
        padding-block-end: 8px;
      }
      .fences li {
        scroll-snap-align: start;
      }
    }
    .fence {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 22px 20px 20px;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-lg);
      background: var(--surface);
      transition:
        border-color 0.3s,
        transform 0.4s var(--ease),
        box-shadow 0.4s var(--ease);
    }
    .fence:hover {
      border-color: var(--brand);
      transform: translateY(-4px);
      box-shadow: var(--shadow);
    }
    .jump {
      display: grid;
      grid-template-columns: 10px minmax(0, 1fr) 10px;
      align-items: end;
      height: 128px;
      margin-block-end: 16px;
      /* The ground the fence stands on. */
      border-block-end: 2px solid var(--line-strong);
    }
    .wing {
      height: calc(36px + var(--poles) * 16px);
      border-radius: 3px 3px 0 0;
      background: linear-gradient(180deg, var(--brand), var(--brand-600));
    }
    .poles {
      position: relative;
      display: flex;
      flex-direction: column-reverse;
      gap: 9px;
      padding-block-end: 10px;
    }
    .pole {
      height: 8px;
      border-radius: 4px;
      background: repeating-linear-gradient(
        90deg,
        var(--pole, var(--accent)) 0 22px,
        #fff 22px 44px
      );
      box-shadow: 0 1px 2px rgb(0 0 0 / 18%);
      transition: transform 0.4s var(--ease);
      transition-delay: calc(var(--i) * 40ms);
    }
    .pole:nth-child(even) {
      --pole: var(--brand);
    }
    .fence:hover .pole {
      transform: translateY(-3px);
    }
    .cross .poles {
      height: 70px;
      gap: 0;
    }
    .cross .pole {
      position: absolute;
      inset-inline: 0;
      inset-block-end: 30px;
    }
    .cross .pole:first-child {
      transform: rotate(14deg);
    }
    .cross .pole:last-child {
      transform: rotate(-14deg);
      --pole: var(--brand);
    }
    .cross:hover .pole:first-child {
      transform: rotate(14deg) translateY(-3px);
    }
    .cross:hover .pole:last-child {
      transform: rotate(-14deg) translateY(-3px);
    }
    .band {
      font-family: var(--font-display);
      font-size: clamp(1.35rem, 1.8vw, 1.65rem);
      line-height: 1.05;
    }
    .count {
      margin-block-start: 4px;
      font-size: var(--text-sm);
      color: var(--muted);
    }

    .latest {
      padding-block-end: clamp(56px, 9vw, 120px);
    }
    .card-skeleton {
      aspect-ratio: 4 / 3;
    }

    /* Stallions on the dark band */
    .studs .rail {
      grid-auto-columns: minmax(230px, 1fr);
    }
    .stud {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .portrait {
      position: relative;
      display: block;
      aspect-ratio: 4 / 5;
      margin-block-end: 10px;
      overflow: hidden;
      border-radius: var(--radius);
      background: var(--night-2);
    }
    .portrait::after {
      content: "";
      position: absolute;
      inset: 55% 0 0;
      background: linear-gradient(transparent, rgb(0 0 0 / 55%));
    }
    .portrait img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.6s var(--ease);
    }
    .stud:hover img {
      transform: scale(1.05);
    }
    .level {
      position: absolute;
      z-index: 1;
      inset-block-end: 12px;
      inset-inline-start: 14px;
      font-family: var(--font-display);
      font-size: 1.8rem;
      line-height: 1;
      color: #fff;
    }
    .name {
      font-family: var(--font-display);
      font-size: 1.6rem;
      line-height: 1.05;
    }
    .stud:hover .name {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 4px;
    }
    .by {
      color: rgb(255 255 255 / 82%);
      font-weight: 500;
    }
    .x {
      color: var(--accent);
    }
    .fee {
      font-size: var(--text-sm);
      color: rgb(255 255 255 / 62%);
    }

    .yards {
      grid-auto-columns: minmax(300px, 1fr);
    }

    /* Transport */
    .road {
      display: grid;
      grid-template-columns: 1.3fr repeat(3, minmax(0, 1fr));
      grid-template-rows: repeat(2, minmax(190px, auto));
      gap: 14px;
    }
    .road-photo {
      position: relative;
      grid-row: span 2;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: clamp(18px, 2vw, 28px);
      overflow: hidden;
      border-radius: var(--radius-lg);
      color: #fff;
      isolation: isolate;
      background: var(--night-2);
    }
    .road-photo img {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.8s var(--ease);
    }
    .road-photo::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(180deg, transparent 35%, rgb(10 18 14 / 80%));
    }
    .road-photo:hover img {
      transform: scale(1.05);
    }
    .road-photo .label {
      font-family: var(--font-display);
      font-size: clamp(2rem, 3.6vw, 3rem);
      line-height: 1;
    }
    .road-photo .count {
      color: rgb(255 255 255 / 80%);
    }
    .vehicle {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 20px;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-lg);
      background: var(--surface);
      color: var(--ink);
      transition:
        border-color 0.3s,
        background-color 0.3s;
    }
    .vehicle app-vehicle-icon {
      margin-block-end: auto;
      padding-block-end: 12px;
      color: var(--brand);
      transition: transform 0.6s var(--ease);
    }
    .vehicle:hover {
      border-color: var(--brand);
      background: var(--bg);
    }
    .vehicle:hover app-vehicle-icon {
      transform: translateX(-6px);
    }
    .v-label {
      font-family: var(--font-display);
      font-size: 1.35rem;
      line-height: 1.1;
    }
    .v-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px 8px;
      white-space: nowrap;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .chip {
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--line-strong);
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--ink-2);
    }
    @media (max-width: 960px) {
      .road {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-rows: none;
      }
      .road-photo {
        grid-column: 1 / -1;
        grid-row: auto;
        min-height: 260px;
      }
    }

    /* The village, under an awning */
    .village {
      position: relative;
      margin-block: clamp(24px, 4vw, 56px) clamp(56px, 9vw, 120px);
      padding-block: 0 clamp(48px, 6vw, 80px);
      background: var(--surface);
    }
    /* Green and white canvas with a scalloped edge, like a stand's awning. */
    .awning {
      filter: drop-shadow(0 6px 6px rgb(0 0 0 / 14%));
    }
    .awning span {
      display: block;
      height: 52px;
      background:
        linear-gradient(var(--brand-600), var(--brand-600)) 0 0 / 100% 6px no-repeat,
        repeating-linear-gradient(90deg, var(--brand) 0 56px, #fff 56px 112px);
      mask:
        radial-gradient(28px 18px at 28px 34px, #000 98%, transparent) 0 0 / 56px 52px repeat-x,
        linear-gradient(#000, #000) 0 0 / 100% 34px no-repeat;
    }
    .village-in {
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      gap: clamp(32px, 6vw, 80px);
      align-items: center;
      padding-block: clamp(40px, 6vw, 72px) clamp(32px, 4vw, 48px);
    }
    @media (max-width: 860px) {
      .village-in {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .village-copy h2 {
      margin-block: 14px 16px;
      font-size: var(--display-lg);
      line-height: 0.95;
    }
    .village-copy p:not(.eyebrow) {
      max-width: 44ch;
      margin: 0 0 28px;
      color: var(--ink-2);
      font-size: 1.1rem;
    }
    .departments {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 22px 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    @media (max-width: 520px) {
      .departments {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    .departments a {
      display: grid;
      justify-items: center;
      gap: 10px;
      min-width: 0;
      text-align: center;
      overflow-wrap: anywhere;
      hyphens: auto;
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .thumb {
      display: block;
      width: min(100%, 120px);
      aspect-ratio: 1;
      overflow: hidden;
      border-radius: 50%;
      background: var(--bg);
      box-shadow: 0 0 0 1px var(--line-strong);
      transition: box-shadow 0.3s;
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.6s var(--ease);
    }
    .departments a:hover .thumb {
      box-shadow: 0 0 0 2px var(--brand);
    }
    .departments a:hover img {
      transform: scale(1.08);
    }
    .picks {
      padding-block-start: 8px;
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

    /* Browse by studbook, sire, country */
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
  protected readonly flagOf = flag;
  protected readonly photos = SHOWCASE;
  protected readonly heroSrcset = srcset(SHOWCASE.hero);
  protected readonly bands = LEVEL_BANDS;
  protected readonly budgets = BUDGETS;
  protected readonly vehicles = VEHICLE_TYPES;
  protected readonly licences = LICENCES;
  /** Every photo on the page but the opening one, which carries its own credit. */
  protected readonly creditedPhotos = [SHOWCASE.transport, SHOWCASE.trust];
  protected readonly currency = computed(() => this.i18n.preferences().currency);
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
  protected readonly studs = apiResource({
    params: () => true,
    load: (client) => client.sellers.stallions(),
  });
  protected readonly village = apiResource({
    params: () => true,
    load: (client) => client.village.overview(),
  });

  protected readonly stores = computed(() => (this.storePage.data()?.items ?? []).slice(0, 8));
  protected readonly stallions = computed(() => (this.studs.data() ?? []).slice(0, 8));
  protected readonly transportTotal = computed(
    () => this.facets.data()?.categories.find((c) => c.value === "transport")?.count ?? 0,
  );

  constructor() {
    inject(Seo).set({});
    headerOverPhoto();
  }

  protected query(band: LevelBand): Readonly<Record<string, number>> {
    return bandQuery(band);
  }

  /** Pole indexes for a fence: a cross-rail for the young horses, then one more per band. */
  protected poles(band: LevelBand, index: number): ReadonlyArray<number> {
    return Array.from({ length: band === "young" ? 2 : index + 1 }, (_, i) => i);
  }

  protected bandCount(band: LevelBand): number {
    const facets: Facets | undefined = this.facets.data();
    if (!facets) return 0;
    if (band === "young") return facets.young;
    const { min, max } = LEVEL_BANDS.find((b) => b.slug === band)!;
    return facets.levels
      .filter((l) => {
        const cm = Number(l.value);
        return (min === null || cm >= min) && (max === null || cm <= max);
      })
      .reduce((sum, l) => sum + l.count, 0);
  }

  protected vehicleCount(type: string): number {
    return this.facets.data()?.vehicleTypes.find((v) => v.value === type)?.count ?? 0;
  }

  protected breedLabel(slug: string): string {
    return breedName(slug);
  }

  protected search(event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const q = formText(data, "q");
    const band = LEVEL_BANDS.find((b) => b.slug === formText(data, "band"))?.slug;
    const budget = Number(formText(data, "budget"));
    void this.router.navigate([this.i18n.path("horses")], {
      queryParams: {
        ...(q ? { q } : {}),
        ...(band ? bandQuery(band) : {}),
        ...(budget > 0 ? { priceMax: budget, currency: this.currency() } : {}),
      },
    });
  }
}
