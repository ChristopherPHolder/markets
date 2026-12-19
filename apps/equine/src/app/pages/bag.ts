import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { apiResource } from "../core/api-resource";
import { Bag } from "../core/bag";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { BagGroup } from "../ui/bag-lines";
import { Icon } from "../ui/icon";

/** The bag: what the visitor picked at the stands, priced by the server. */
@Component({
  selector: "app-bag-page",
  imports: [RouterLink, BagGroup, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      <h1>{{ m.bag.title }}</h1>

      @if (!bag.ready()) {
        <div class="skeleton" style="height: 320px"></div>
      } @else if (bag.lines().length === 0) {
        <div class="empty">
          <span class="icon"><app-icon name="bag" [size]="32" /></span>
          <p class="big">{{ m.bag.empty }}</p>
          <p>{{ m.bag.emptyHint }}</p>
          <a class="btn btn-dark" [routerLink]="i18n.path('village')">{{ m.bag.toVillage }}</a>
        </div>
      } @else {
        <div class="layout">
          <div class="groups">
            @if (quote.data(); as q) {
              @for (g of q.groups; track g.shop.slug) {
                <app-bag-group
                  [group]="g"
                  [indexes]="indexesOf(g.shop.slug)"
                  [editable]="true"
                  (quantity)="bag.setQuantity($event.index, $event.quantity)"
                  (remove)="bag.remove($event)"
                />
              }
            } @else {
              <div class="skeleton" style="height: 260px"></div>
            }
          </div>

          <aside class="summary">
            <h2>{{ m.checkout.summary }}</h2>
            @if (quote.data(); as q) {
              <dl>
                <div>
                  <dt>{{ m.bag.subtotal }} · {{ m.bag.items(q.itemCount) }}</dt>
                  <dd>{{ i18n.amount(q.subtotal) }}</dd>
                </div>
                <div>
                  <dt>{{ m.bag.shipping }}</dt>
                  <dd class="muted">{{ m.bag.shippingLater }}</dd>
                </div>
                <div class="total">
                  <dt>{{ m.bag.total }}</dt>
                  <dd>
                    {{ i18n.amount(q.subtotal) }}
                    @if (i18n.converted(q.subtotal, "EUR"); as c) {
                      <small>{{ c }}</small>
                    }
                  </dd>
                </div>
              </dl>
              <p class="vat">{{ m.bag.vatIncluded }}</p>
              <p class="sellers">{{ m.checkout.sellers }}</p>
              <a
                class="btn btn-dark btn-block go"
                [class.disabled]="hasProblems()"
                [attr.aria-disabled]="hasProblems()"
                [routerLink]="hasProblems() ? null : i18n.path('checkout')"
              >
                <app-icon name="lock" [size]="16" /> {{ m.bag.checkout }}
              </a>
              <ul class="ways">
                <li><app-icon name="tent" [size]="16" /> {{ m.checkout.methods.collect }}</li>
                <li><app-icon name="stable" [size]="16" /> {{ m.checkout.methods.stable }}</li>
                <li><app-icon name="truck" [size]="16" /> {{ m.checkout.methods.ship }}</li>
              </ul>
            }
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .page {
      padding-block: 40px 0;
    }
    h1 {
      margin-block-end: 28px;
      font-size: var(--display-md);
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 32px;
      align-items: start;
    }
    @media (max-width: 960px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .groups {
      display: grid;
      gap: 20px;
    }
    .summary {
      position: sticky;
      top: calc(var(--header-h) + 20px);
      padding: 24px;
      border-radius: var(--radius-lg);
      background: var(--card);
      box-shadow: var(--shadow);
    }
    .summary h2 {
      margin-block-end: 16px;
      font-size: 1.6rem;
    }
    dl {
      display: grid;
      gap: 10px;
      margin: 0;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    dt {
      color: var(--ink-2);
    }
    dd {
      margin: 0;
      font-weight: 600;
      text-align: end;
    }
    dd small {
      display: block;
      font-weight: 400;
      color: var(--muted);
    }
    .muted {
      font-weight: 400;
      color: var(--muted);
    }
    .total {
      margin-block-start: 6px;
      padding-block-start: 14px;
      border-block-start: 1px solid var(--line);
      font-size: 1.15rem;
    }
    .vat {
      margin: 8px 0 10px;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    /* Equine is the marketplace: the stands are the sellers. */
    .sellers {
      margin: 0 0 18px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      background: var(--surface);
      font-size: var(--text-xs);
      line-height: 1.5;
      color: var(--muted);
    }
    .go {
      justify-content: center;
      min-height: 52px;
    }
    .go.disabled {
      opacity: 0.4;
      pointer-events: none;
    }
    .ways {
      display: grid;
      gap: 8px;
      margin: 20px 0 0;
      padding: 16px 0 0;
      border-block-start: 1px solid var(--line);
      list-style: none;
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
    .ways li {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .ways app-icon {
      color: var(--accent);
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 64px 24px;
      border-radius: var(--radius-lg);
      background: var(--surface);
      text-align: center;
    }
    .empty p {
      margin: 0;
      color: var(--muted);
    }
    .empty .big {
      font-family: var(--font-display);
      font-size: 1.8rem;
      color: var(--ink);
    }
    .empty .btn {
      margin-block-start: 16px;
    }
    .icon {
      display: grid;
      place-items: center;
      width: 72px;
      height: 72px;
      margin-block-end: 8px;
      border-radius: 50%;
      background: var(--card);
      color: var(--accent);
    }
  `,
})
export class BagPage {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly bag = inject(Bag);

  protected readonly quote = apiResource({
    params: () => (this.bag.lines().length ? this.bag.lines() : undefined),
    load: (client, lines) =>
      client.village.quote({ payload: { lines: [...lines], delivery: "ship" } }),
  });
  protected readonly hasProblems = computed(
    () => this.quote.data()?.groups.some((g) => g.lines.some((l) => l.problem)) ?? true,
  );

  constructor() {
    inject(Seo).set({ title: this.m.bag.title, noindex: true });
  }

  /** The bag's index of each of a stand's lines, in the order the quote lists them. */
  protected indexesOf(shop: string): ReadonlyArray<number> {
    return this.bag.lines().flatMap((line, index) => (line.shop === shop ? [index] : []));
  }
}
