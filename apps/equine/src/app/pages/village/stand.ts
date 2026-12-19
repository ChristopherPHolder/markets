import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { isDepartment } from "../../../../shared/village";
import { apiResource } from "../../core/api-resource";
import { isNotFound } from "../../core/not-found";
import { injectResponseStatus } from "../../core/response-status";
import { Seo } from "../../core/seo";
import { flag, I18n } from "../../i18n/i18n";
import { headerOverPhoto } from "../../layout/header-theme";
import { EnquiryForm } from "../../ui/enquiry-form";
import { Icon } from "../../ui/icon";
import { ProductCard } from "../../ui/product-card";
import { SellerLogo } from "../../ui/seller-logo";
import { Awning } from "../../ui/awning";

/** A stand's own shop: its sign, its promises, and everything it sells. */
@Component({
  selector: "app-stand",
  imports: [RouterLink, Icon, ProductCard, SellerLogo, EnquiryForm, Awning],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shop.data(); as s) {
      <header class="cover under-header dark">
        @if (s.cover) {
          <img class="backdrop" [src]="s.cover" alt="" width="1280" height="720" />
        }
        <div class="container identity">
          <app-seller-logo [name]="s.name" [src]="s.logo" [size]="96" />
          <div class="titles">
            <p class="where">
              <span class="stand"
                ><app-icon name="tent" [size]="14" /> {{ m.village.stand(s.stand) }}</span
              >
              {{ m.shopKinds[s.kind] }} ·
              <span aria-hidden="true">{{ flagOf(s.country) }}</span>
              {{ s.city ? s.city + ", " : "" }}{{ i18n.country(s.country) }}
            </p>
            <h1>{{ s.name }}</h1>
            <p class="tagline" [attr.lang]="s.language">{{ s.tagline }}</p>
            <ul class="meta">
              @if (s.verified) {
                <li class="verified">
                  <app-icon name="shield" [size]="14" /> {{ m.common.verified }}
                </li>
              }
              @if (s.rating) {
                <li>
                  <app-icon name="star" [size]="14" /> {{ i18n.number(s.rating) }} ·
                  {{ m.village.reviews(s.reviewCount) }}
                </li>
              }
              @if (s.founded) {
                <li><app-icon name="calendar" [size]="14" /> {{ m.store.since(s.founded) }}</li>
              }
            </ul>
          </div>
        </div>
        @if (s.coverCredit; as credit) {
          <a class="credit" [href]="credit.source" rel="noopener" target="_blank">
            {{ credit.author }}, {{ credit.license }}
          </a>
        }
      </header>
      <app-awning class="awning" [name]="s.name" [stripe]="52" />

      <div class="promises-bar">
        <ul class="container promises">
          <li><app-icon name="tent" [size]="18" /> {{ m.product.collect(s.stand) }}</li>
          <li>
            <app-icon name="truck" [size]="18" />
            {{ m.product.ships(s.delivery.shipDaysMin, s.delivery.shipDaysMax) }}
          </li>
          <li>
            <app-icon name="package" [size]="18" />
            @if (s.delivery.freeShippingOver !== null) {
              {{ m.product.freeOver(i18n.amount(s.delivery.freeShippingOver)) }}
            } @else {
              {{ m.product.shippingFee(i18n.amount(s.delivery.shippingFee)) }}
            }
          </li>
          <li>
            <app-icon name="return" [size]="18" />
            {{
              s.delivery.returnDays ? m.product.returns(s.delivery.returnDays) : m.product.noReturns
            }}
          </li>
        </ul>
      </div>

      <div class="container body">
        @if (s.demo) {
          <p class="notice sample">{{ m.village.sample }}</p>
        }

        <div class="layout">
          <section class="products" [attr.aria-label]="s.name">
            @if (s.departments.length > 1) {
              <nav class="filters" [attr.aria-label]="m.village.departments">
                <a
                  class="pill"
                  [routerLink]="i18n.path('village', 'stands', s.slug)"
                  [class.on]="!department()"
                  >{{ m.village.allDepartments }}</a
                >
                @for (d of s.departments; track d) {
                  <a
                    class="pill"
                    [routerLink]="i18n.path('village', 'stands', s.slug)"
                    [queryParams]="{ department: d }"
                    [class.on]="department() === d"
                    >{{ m.departments[d] }}</a
                  >
                }
              </nav>
            }
            <div class="grid items">
              @for (p of products.data()?.items ?? []; track p.slug) {
                <app-product-card [product]="p" [showStand]="false" />
              } @empty {
                @if (products.isLoading()) {
                  @for (i of [1, 2, 3, 4, 5, 6]; track i) {
                    <div class="skeleton card-skeleton"></div>
                  }
                } @else {
                  <p class="empty">{{ m.village.noProducts }}</p>
                }
              }
            </div>
          </section>

          <aside class="aside">
            <section class="panel">
              <h2>{{ m.village.about }}</h2>
              @for (p of about(); track $index) {
                <p [attr.lang]="s.language">{{ p }}</p>
              }
              @if (s.languages.length) {
                <p class="speaks">
                  <app-icon name="message" [size]="15" /> {{ m.listing.speaks }}: {{ languages() }}
                </p>
              }
              @if (s.website) {
                <a
                  class="btn btn-outline btn-sm"
                  [href]="s.website"
                  rel="noopener nofollow"
                  target="_blank"
                >
                  <app-icon name="globe" [size]="15" /> {{ m.store.website }}
                </a>
              }
            </section>
            <section class="panel contact">
              <app-enquiry-form
                kind="shop"
                topic="shop"
                [slug]="s.slug"
                [seller]="s.name"
                [demo]="s.demo"
              />
            </section>
          </aside>
        </div>
      </div>
    } @else if (missing()) {
      <section class="container missing">
        <p class="eyebrow">404</p>
        <h1>{{ m.village.notFound }}</h1>
        <a class="btn btn-dark" [routerLink]="i18n.path('village')">{{ m.village.title }}</a>
      </section>
    } @else {
      <div class="skeleton" style="height: 460px; border-radius: 0"></div>
    }
  `,
  styles: `
    .cover {
      position: relative;
      display: grid;
      align-items: end;
      min-height: clamp(400px, 58svh, 600px);
      overflow: hidden;
      isolation: isolate;
      color: #fff;
      background:
        radial-gradient(circle at 85% 10%, rgb(226 199 151 / 22%), transparent 45%),
        linear-gradient(135deg, var(--brand), var(--night));
    }
    .backdrop {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cover::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(
        180deg,
        rgb(10 18 14 / 50%) 0%,
        rgb(10 18 14 / 5%) 30%,
        rgb(10 18 14 / 80%) 100%
      );
    }
    .identity {
      display: flex;
      align-items: flex-end;
      gap: 24px;
      padding-block: calc(var(--header-h) + 40px) clamp(32px, 5vw, 52px);
    }
    .where {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      margin: 0 0 10px;
      font-size: var(--text-sm);
      color: rgb(255 255 255 / 85%);
    }
    .stand {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--accent-200);
      color: var(--night);
      font-weight: 700;
      font-size: var(--text-xs);
    }
    h1 {
      font-size: var(--display-lg);
      line-height: 0.95;
    }
    .tagline {
      max-width: 56ch;
      margin: 10px 0 0;
      font-family: var(--font-display);
      font-style: italic;
      font-size: clamp(1.15rem, 2vw, 1.5rem);
      color: rgb(255 255 255 / 90%);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }
    .meta li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border: 1px solid rgb(255 255 255 / 22%);
      border-radius: 999px;
      background: rgb(255 255 255 / 12%);
      backdrop-filter: blur(8px);
      font-size: var(--text-xs);
      font-weight: 500;
    }
    .meta .verified {
      background: rgb(255 255 255 / 92%);
      color: var(--ok);
      font-weight: 600;
    }
    .credit {
      position: absolute;
      inset-inline-end: var(--gutter);
      inset-block-end: 12px;
      font-size: 0.68rem;
      color: rgb(255 255 255 / 60%);
    }
    @media (max-width: 720px) {
      .identity {
        flex-direction: column;
        align-items: flex-start;
        gap: 14px;
      }
    }

    /* The stand's awning, its scallops hanging over the promises below. */
    .awning {
      position: relative;
      z-index: 1;
      margin-block-end: -18px;
    }
    .promises-bar {
      padding-block-start: 14px;
      border-block-end: 1px solid var(--line);
      background: var(--card);
    }
    .promises {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 32px;
      margin: 0 auto;
      padding-block: 16px;
      list-style: none;
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .promises li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .promises app-icon {
      color: var(--accent);
    }

    .body {
      padding-block: clamp(28px, 4vw, 48px) 0;
    }
    .sample {
      margin-block-end: 28px;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 320px;
      gap: 48px;
      align-items: start;
    }
    @media (max-width: 1023px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-block-end: 24px;
    }
    .items {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
    }
    .card-skeleton {
      aspect-ratio: 4 / 5;
    }
    .aside {
      display: grid;
      gap: 20px;
      align-content: start;
    }
    .panel {
      padding: clamp(20px, 2.4vw, 28px);
    }
    .panel h2 {
      margin-block-end: 12px;
      font-size: 1.6rem;
    }
    .panel p {
      margin: 0 0 12px;
      color: var(--ink-2);
    }
    .speaks {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: var(--text-sm);
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 16px;
      padding-block: calc(var(--header-h) + 64px) 96px;
    }
  `,
})
export class Stand {
  /** From the URL, via the router's input binding. */
  readonly slug = input.required<string>();

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly flagOf = flag;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  private readonly setStatus = injectResponseStatus();

  protected readonly department = computed(() => {
    const value = this.params().get("department");
    return isDepartment(value) ? value : undefined;
  });

  protected readonly shop = apiResource({
    params: () => this.slug(),
    load: (client, slug) => client.village.shop({ params: { slug } }),
  });
  protected readonly products = apiResource({
    params: () => ({ shop: this.slug(), department: this.department() }),
    load: (client, query) => client.village.products({ query }),
  });
  protected readonly missing = computed(() => isNotFound(this.shop.error()));
  protected readonly about = computed(() =>
    (this.shop.data()?.about ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );
  protected readonly languages = computed(() =>
    (this.shop.data()?.languages ?? []).map((l) => this.i18n.language(l)).join(", "),
  );

  constructor() {
    headerOverPhoto(() => this.shop.hasValue());
    const seo = inject(Seo);
    effect(() => {
      if (this.missing()) {
        this.setStatus(404);
        seo.set({ title: this.m.village.notFound, noindex: true });
        return;
      }
      const s = this.shop.data();
      if (s) seo.set({ title: s.name, description: `${s.tagline} ${s.about}`, image: s.cover });
    });
  }
}
