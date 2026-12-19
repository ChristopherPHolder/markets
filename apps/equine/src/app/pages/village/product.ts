import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Product } from "../../../../shared/domain";
import { MAX_MONOGRAM, MAX_QUANTITY } from "../../../../shared/village";
import { apiResource } from "../../core/api-resource";
import { Bag } from "../../core/bag";
import { isNotFound } from "../../core/not-found";
import { injectResponseStatus } from "../../core/response-status";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Gallery } from "../../ui/gallery";
import { Heart } from "../../ui/heart";
import { Icon } from "../../ui/icon";
import { ProductCard } from "../../ui/product-card";
import { colourHex } from "../../../../shared/colours";

/** A product at a stand: pick the options, add a monogram, put it in the bag. */
@Component({
  selector: "app-product",
  imports: [RouterLink, Gallery, Icon, ProductCard, Heart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (product.data(); as p) {
      <div class="container page">
        <nav class="crumbs" [attr.aria-label]="m.listing.breadcrumb">
          <a [routerLink]="i18n.path('village')">{{ m.village.title }}</a>
          <app-icon name="chevron-right" [size]="14" />
          <a [routerLink]="i18n.path('village', 'stands', p.shop.slug)">{{ p.shop.name }}</a>
          <app-icon name="chevron-right" [size]="14" />
          <a
            [routerLink]="i18n.path('village', 'products')"
            [queryParams]="{ department: p.department }"
          >
            {{ m.departments[p.department] }}
          </a>
        </nav>

        <div class="layout">
          <div class="media">
            <app-gallery [images]="p.images" [alt]="p.name" ratio="4 / 5" [show]="colourPhoto()" />
            @if (p.photoCredits.length) {
              <p class="credits">
                {{ m.listing.photoCredits }}:
                @for (c of p.photoCredits; track c.source; let last = $last) {
                  <a [href]="c.source" rel="noopener" target="_blank">{{ c.author }}</a>
                  ({{ c.license }}){{ last ? "" : ", " }}
                }
              </p>
            }
          </div>

          <div class="buy">
            <a class="stand" [routerLink]="i18n.path('village', 'stands', p.shop.slug)">
              <app-icon name="tent" [size]="14" /> {{ m.product.soldBy(p.shop.name) }} ·
              {{ m.village.stand(p.shop.stand) }}
            </a>
            <h1 [attr.lang]="p.language">{{ p.name }}</h1>
            <p class="price">
              <span class="now">{{ i18n.amount(unitPrice()) }}</span>
              @if (p.wasPrice) {
                <s>{{ m.product.was(i18n.amount(p.wasPrice)) }}</s>
              }
              @if (converted(); as c) {
                <span class="converted">{{ c }}</span>
              }
            </p>
            <p class="vat">{{ m.bag.vatIncluded }}</p>

            <p class="availability" [class.low]="p.stock !== null && p.stock > 0 && p.stock <= 3">
              @if (p.stock === null) {
                <app-icon name="clock" [size]="15" /> {{ m.product.madeToOrder(p.makeDays ?? 10) }}
              } @else if (p.stock === 0) {
                <app-icon name="x" [size]="15" /> {{ m.product.soldOut }}
              } @else if (p.stock <= 3) {
                <app-icon name="sparkle" [size]="15" /> {{ m.product.lowStock(p.stock) }}
              } @else {
                <app-icon name="check" [size]="15" /> {{ m.product.inStock }}
              }
            </p>

            <form (submit)="$event.preventDefault(); add(p)">
              @for (option of p.options; track option.name) {
                <fieldset class="option">
                  <legend>
                    {{ m.options[option.name] }}
                    @if (choices()[option.name]; as chosen) {
                      <span class="chosen">{{ chosen }}</span>
                    }
                  </legend>
                  <div class="values">
                    @for (value of option.values; track value) {
                      <label class="value" [class.on]="choices()[option.name] === value">
                        <input
                          type="radio"
                          [name]="option.name"
                          [value]="value"
                          [checked]="choices()[option.name] === value"
                          (change)="choose(option.name, value)"
                        />
                        @if (option.name === "colour" && swatch(value); as hex) {
                          <span class="dot" [style.background]="hex"></span>
                        }
                        {{ value }}
                      </label>
                    }
                  </div>
                </fieldset>
              }

              @if (p.monogramFee !== null) {
                <div class="monogram">
                  <label class="check">
                    <input
                      type="checkbox"
                      [checked]="withMonogram()"
                      (change)="withMonogram.set($any($event.target).checked)"
                    />
                    <app-icon name="pen" [size]="16" /> {{ m.product.monogram }}
                    <span class="fee">{{ m.product.monogramFee(i18n.amount(p.monogramFee)) }}</span>
                  </label>
                  @if (withMonogram()) {
                    <label class="field">
                      <span>{{ m.product.monogramLabel }}</span>
                      <input
                        class="input"
                        [attr.maxlength]="maxMonogram"
                        [value]="monogram()"
                        (input)="monogram.set($any($event.target).value)"
                        autocomplete="off"
                      />
                      <small>{{ m.product.monogramHint(maxMonogram) }}</small>
                    </label>
                  }
                </div>
              }

              <div class="actions">
                <div class="stepper" role="group" [attr.aria-label]="m.product.quantity">
                  <button
                    type="button"
                    [attr.aria-label]="m.product.decrease"
                    (click)="step(-1)"
                    [disabled]="quantity() <= 1"
                  >
                    <app-icon name="minus" [size]="16" />
                  </button>
                  <output aria-live="polite">{{ quantity() }}</output>
                  <button
                    type="button"
                    [attr.aria-label]="m.product.increase"
                    (click)="step(1)"
                    [disabled]="quantity() >= maxQuantity()"
                  >
                    <app-icon name="plus" [size]="16" />
                  </button>
                </div>
                <button class="btn btn-dark add" type="submit" [disabled]="!canAdd()">
                  <app-icon name="bag" [size]="18" /> {{ m.product.addToBag }}
                </button>
              </div>
              @if (justAdded()) {
                <p class="added" role="status">
                  <app-icon name="check" [size]="16" /> {{ m.product.added }} ·
                  <a class="link" [routerLink]="i18n.path('bag')">{{ m.product.viewBag }}</a>
                </p>
              }
            </form>
            <app-heart
              class="keep"
              kind="product"
              variant="inline"
              [parent]="p.shop.slug"
              [slug]="p.slug"
              [price]="p.price"
              [status]="p.stock === 0 ? 'sold' : 'available'"
              [label]="p.name"
            />

            <ul class="delivery">
              <li><app-icon name="tent" [size]="18" /> {{ m.product.collect(p.shop.stand) }}</li>
              <li><app-icon name="stable" [size]="18" /> {{ m.product.toStable }}</li>
              <li>
                <app-icon name="truck" [size]="18" />
                <span>
                  {{ m.product.ships(p.shopDelivery.shipDaysMin, p.shopDelivery.shipDaysMax) }}
                  @if (p.shopDelivery.freeShippingOver !== null) {
                    <small>{{
                      m.product.freeOver(i18n.amount(p.shopDelivery.freeShippingOver))
                    }}</small>
                  }
                </span>
              </li>
              <li>
                <app-icon name="return" [size]="18" />
                {{
                  p.shopDelivery.returnDays
                    ? m.product.returns(p.shopDelivery.returnDays)
                    : m.product.noReturns
                }}
              </li>
            </ul>

            <section class="description">
              <h2>{{ m.product.description }}</h2>
              @for (para of paragraphs(); track $index) {
                <p [attr.lang]="p.language">{{ para }}</p>
              }
              @if (p.language !== i18n.locale) {
                <p class="written">
                  <app-icon name="globe" [size]="14" />
                  {{ m.product.writtenIn(i18n.language(p.language)) }}
                </p>
              }
            </section>
          </div>
        </div>

        @if (more().length) {
          <section class="section">
            <div class="section-head">
              <h2>{{ m.village.moreFrom(p.shop.name) }}</h2>
              <a class="link" [routerLink]="i18n.path('village', 'stands', p.shop.slug)">
                {{ m.village.visit }}
              </a>
            </div>
            <div class="grid more rail-sm">
              @for (item of more(); track item.slug) {
                <app-product-card [product]="item" [showStand]="false" />
              }
            </div>
          </section>
        }
      </div>
    } @else if (missing()) {
      <section class="container missing">
        <p class="eyebrow">404</p>
        <h1>{{ m.village.productNotFound }}</h1>
        <a class="btn btn-dark" [routerLink]="i18n.path('village')">{{ m.village.title }}</a>
      </section>
    } @else {
      <div class="container page"><div class="skeleton" style="height: 520px"></div></div>
    }
  `,
  styles: `
    .page {
      padding-block: 24px 0;
    }
    .crumbs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-block-end: 20px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .crumbs a:hover {
      color: var(--ink);
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: clamp(28px, 5vw, 72px);
      align-items: start;
    }
    @media (max-width: 900px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .media {
      position: sticky;
      top: calc(var(--header-h) + 16px);
    }
    @media (max-width: 900px) {
      .media {
        position: static;
      }
    }
    .credits {
      margin: 8px 0 0;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .credits a {
      text-decoration: underline;
    }
    .stand {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--accent);
    }
    .stand:hover {
      text-decoration: underline;
    }
    h1 {
      margin-block: 10px 14px;
      font-size: var(--display-md);
      line-height: 1;
    }
    .price {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px 14px;
      margin: 0;
    }
    .now {
      font-size: 1.7rem;
      font-weight: 600;
    }
    s,
    .converted {
      color: var(--muted);
    }
    .vat {
      margin: 4px 0 0;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .availability {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 16px 0 0;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--ok);
    }
    .availability.low {
      color: var(--accent);
    }
    form {
      display: grid;
      gap: 20px;
      margin-block-start: 24px;
      padding-block-start: 24px;
      border-block-start: 1px solid var(--line);
    }
    /* A colour choice shows the colour, as the stand names it. */
    .dot {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      box-shadow:
        inset 0 0 0 1px rgb(0 0 0 / 18%),
        inset 0 2px 3px rgb(255 255 255 / 25%);
    }
    .option {
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      display: flex;
      gap: 8px;
      margin-block-end: 10px;
      font-size: var(--text-sm);
      font-weight: 600;
    }
    .chosen {
      font-weight: 400;
      color: var(--muted);
    }
    .values {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .value {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 52px;
      padding: 9px 14px;
      border: 1px solid var(--line-strong);
      border-radius: 10px;
      background: var(--card);
      font-size: var(--text-sm);
      font-weight: 500;
      cursor: pointer;
      transition:
        border-color 0.15s,
        box-shadow 0.15s;
    }
    .value:hover {
      border-color: var(--ink);
    }
    .value.on {
      border-color: var(--ink);
      box-shadow: inset 0 0 0 1px var(--ink);
    }
    .value input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
    .value:has(input:focus-visible) {
      outline: 2px solid var(--brand);
      outline-offset: 2px;
    }
    .monogram {
      display: grid;
      gap: 12px;
      padding: 16px;
      border-radius: var(--radius);
      background: var(--surface);
    }
    .check {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 500;
      cursor: pointer;
    }
    .fee {
      margin-inline-start: auto;
      color: var(--muted);
    }
    .field {
      display: grid;
      gap: 6px;
      font-size: var(--text-sm);
    }
    .field small {
      color: var(--muted);
    }
    .actions {
      display: flex;
      gap: 12px;
    }
    .stepper {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--line-strong);
      border-radius: 999px;
      background: var(--card);
    }
    .stepper button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 50px;
      border: 0;
      background: none;
      color: inherit;
      cursor: pointer;
    }
    .stepper button:disabled {
      opacity: 0.35;
      cursor: default;
    }
    output {
      min-width: 24px;
      text-align: center;
      font-weight: 600;
    }
    .keep {
      margin-block-start: 12px;
    }
    .add {
      flex: 1;
      justify-content: center;
      min-height: 52px;
      font-size: 1rem;
    }
    .added {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--ok);
    }
    .delivery {
      display: grid;
      gap: 14px;
      margin: 28px 0 0;
      padding: 22px 0;
      border-block: 1px solid var(--line);
      list-style: none;
      font-size: var(--text-sm);
    }
    .delivery li {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .delivery app-icon {
      color: var(--accent);
    }
    .delivery small {
      display: block;
      color: var(--muted);
    }
    .description {
      margin-block-start: 28px;
    }
    .description h2 {
      margin-block-end: 12px;
      font-size: 1.6rem;
    }
    .description p {
      color: var(--ink-2);
      line-height: 1.7;
    }
    .written {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: var(--text-xs);
      color: var(--muted) !important;
    }
    .more {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 16px;
      padding-block: 96px;
    }
  `,
})
export class ProductPage {
  /** A colour word ("Marine", "Zwart") as a swatch colour, when it names one. */
  protected readonly swatch = colourHex;
  /** From the URL, via the router's input binding. */
  readonly slug = input.required<string>();
  readonly productSlug = input.required<string>({ alias: "product" });

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  private readonly bag = inject(Bag);
  private readonly setStatus = injectResponseStatus();
  protected readonly maxMonogram = MAX_MONOGRAM;

  protected readonly product = apiResource({
    params: () => ({ slug: this.slug(), product: this.productSlug() }),
    load: (client, params) => client.village.product({ params }),
  });
  protected readonly missing = computed(() => isNotFound(this.product.error()));
  private readonly siblings = apiResource({
    params: () => ({ shop: this.slug() }),
    load: (client, query) => client.village.products({ query }),
  });
  protected readonly more = computed(() =>
    (this.siblings.data()?.items ?? []).filter((p) => p.slug !== this.productSlug()).slice(0, 4),
  );

  /** One choice per option; a single value is chosen for the buyer. */
  protected readonly choices = linkedSignal<Readonly<Record<string, string>>>(() => {
    const options = this.product.data()?.options ?? [];
    return Object.fromEntries(
      options.filter((o) => o.values.length === 1).map((o) => [o.name, o.values[0]!]),
    );
  });
  protected readonly withMonogram = linkedSignal(() => this.productSlug() === "");
  protected readonly monogram = linkedSignal(() => (this.productSlug() ? "" : ""));
  /** Back to one when another product opens. */
  protected readonly quantity = linkedSignal(() => (this.productSlug() ? 1 : 1));
  protected readonly justAdded = linkedSignal(() => this.productSlug() === "");

  protected readonly maxQuantity = computed(() => {
    const stock = this.product.data()?.stock;
    return stock === null || stock === undefined ? MAX_QUANTITY : Math.min(MAX_QUANTITY, stock);
  });
  protected readonly unitPrice = computed(() => {
    const p = this.product.data();
    if (!p) return 0;
    return (
      p.price + (this.withMonogram() && this.monogram().trim() && p.monogramFee ? p.monogramFee : 0)
    );
  });
  protected readonly converted = computed(() => this.i18n.converted(this.unitPrice(), "EUR"));
  protected readonly paragraphs = computed(() =>
    (this.product.data()?.description ?? "").split(/\n{2,}/).filter((p) => p.trim()),
  );
  protected readonly canAdd = computed(() => {
    const p = this.product.data();
    if (!p || p.stock === 0) return false;
    const chosen = this.choices();
    if (!p.options.every((o) => chosen[o.name] !== undefined)) return false;
    return !this.withMonogram() || this.monogram().trim().length > 0;
  });

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      if (this.missing()) {
        this.setStatus(404);
        seo.set({ title: this.m.village.productNotFound, noindex: true });
        return;
      }
      const p = this.product.data();
      if (!p) return;
      seo.set({
        title: `${p.name} – ${p.shop.name}`,
        description: `${this.i18n.amount(p.price)} · ${p.description}`,
        image: p.images[0] ?? null,
        type: "product",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          image: p.images,
          description: p.description,
          brand: { "@type": "Brand", name: p.shop.name },
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: "EUR",
            availability:
              p.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          },
        },
      });
    });
  }

  /**
   * When a product has a photo per colour (in the order of its colour choices), the photo of
   * the colour the buyer picked.
   */
  protected readonly colourPhoto = computed(() => {
    const p = this.product.data();
    const colours = p?.options.find((o) => o.name === "colour")?.values ?? [];
    const chosen = this.choices()["colour"];
    if (!p || chosen === undefined || colours.length !== p.images.length) return null;
    return colours.indexOf(chosen);
  });

  protected choose(option: string, value: string): void {
    this.choices.update((c) => ({ ...c, [option]: value }));
  }

  protected step(by: number): void {
    this.quantity.update((q) => Math.min(this.maxQuantity(), Math.max(1, q + by)));
  }

  protected add(p: Product): void {
    if (!this.canAdd()) return;
    const monogram = this.withMonogram() ? this.monogram().trim() : "";
    this.bag.add(
      {
        shop: p.shop.slug,
        product: p.slug,
        options: this.choices(),
        ...(monogram ? { monogram } : {}),
        quantity: this.quantity(),
      },
      p.name,
    );
    this.justAdded.set(true);
  }
}
