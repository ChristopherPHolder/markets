import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { COUNTRIES } from "../../../shared/vocabulary";
import {
  DELIVERY_METHODS,
  type DeliveryMethod,
  PAYMENT_METHODS,
  type PaymentMethod,
} from "../../../shared/village";
import { Api } from "../core/api";
import { apiResource } from "../core/api-resource";
import { Bag } from "../core/bag";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { BagGroup } from "../ui/bag-lines";
import { Icon } from "../ui/icon";

const METHOD_ICONS = { collect: "tent", stable: "stable", ship: "truck" } as const;

/**
 * Checkout, in test mode: the visitor's details stay on this page (nothing is sent but the
 * bag, the delivery method and the country), and no payment is taken.
 */
@Component({
  selector: "app-checkout",
  imports: [RouterLink, BagGroup, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      <a class="back" [routerLink]="i18n.path('bag')">
        <app-icon name="arrow-left" [size]="16" /> {{ m.bag.title }}
      </a>
      <h1>{{ m.checkout.title }}</h1>
      <p class="notice">{{ m.checkout.testMode }}</p>

      <form class="layout" (submit)="place($event)">
        <div class="steps">
          <section class="step">
            <h2><span class="n">1</span> {{ m.checkout.contact }}</h2>
            <div class="fields two">
              <label class="field wide">
                <span>{{ m.checkout.email }}</span>
                <input class="input" type="email" name="email" autocomplete="email" required />
              </label>
              <label class="field">
                <span>{{ m.checkout.name }}</span>
                <input class="input" name="name" autocomplete="name" required />
              </label>
              <label class="field">
                <span>{{ m.checkout.phone }}</span>
                <input class="input" type="tel" name="phone" autocomplete="tel" />
              </label>
            </div>
          </section>

          <section class="step">
            <h2><span class="n">2</span> {{ m.checkout.delivery }}</h2>
            <div class="choices" role="radiogroup">
              @for (method of methods; track method) {
                <label class="choice" [class.on]="delivery() === method">
                  <input
                    type="radio"
                    name="delivery"
                    [value]="method"
                    [checked]="delivery() === method"
                    (change)="delivery.set(method)"
                  />
                  <app-icon [name]="methodIcon[method]" [size]="22" />
                  <span class="label">
                    <strong>{{ m.checkout.methods[method] }}</strong>
                    <small>{{ m.checkout.methodHints[method] }}</small>
                  </span>
                </label>
              }
            </div>
            @if (delivery() === "stable") {
              <div class="fields">
                <label class="field">
                  <span>{{ m.checkout.stableNumber }}</span>
                  <input class="input" name="stable" required placeholder="B 112" />
                </label>
              </div>
            }
            @if (delivery() === "ship") {
              <div class="fields two">
                <label class="field wide">
                  <span>{{ m.checkout.address }}</span>
                  <input class="input" name="address" autocomplete="street-address" required />
                </label>
                <label class="field">
                  <span>{{ m.checkout.postcode }}</span>
                  <input class="input" name="postcode" autocomplete="postal-code" required />
                </label>
                <label class="field">
                  <span>{{ m.checkout.city }}</span>
                  <input class="input" name="city" autocomplete="address-level2" required />
                </label>
                <label class="field wide">
                  <span>{{ m.checkout.country }}</span>
                  <select
                    class="select"
                    name="country"
                    required
                    (change)="country.set($any($event.target).value || null)"
                  >
                    <option value=""></option>
                    @for (c of countries(); track c.value) {
                      <option [value]="c.value" [selected]="c.value === country()">
                        {{ c.label }}
                      </option>
                    }
                  </select>
                </label>
              </div>
            }
          </section>

          <section class="step">
            <h2><span class="n">3</span> {{ m.checkout.payment }}</h2>
            <div class="choices pay" role="radiogroup">
              @for (method of payments; track method) {
                <label class="choice" [class.on]="payment() === method">
                  <input
                    type="radio"
                    name="payment"
                    [value]="method"
                    [checked]="payment() === method"
                    (change)="payment.set(method)"
                  />
                  <span class="mark" [attr.data-method]="method"></span>
                  <span class="label"><strong>{{ m.checkout.payments[method] }}</strong></span>
                </label>
              }
            </div>
            @if (payment() === "card") {
              <div class="test-card" aria-readonly="true">
                <app-icon name="card" [size]="20" />
                <span>
                  <small>{{ m.checkout.testCard }}</small>
                  4242 4242 4242 4242 · 12/34 · 123
                </span>
                <app-icon name="lock" [size]="16" />
              </div>
            } @else {
              <p class="hint">{{ m.checkout.redirectNote }}</p>
            }
          </section>
        </div>

        <aside class="summary">
          <h2>{{ m.checkout.summary }}</h2>
          @if (quote.data(); as q) {
            <div class="groups">
              @for (g of q.groups; track g.shop.slug) {
                <div class="group">
                  <app-bag-group [group]="g" />
                  <p class="when">
                    <app-icon [name]="methodIcon[q.delivery]" [size]="15" />
                    @if (q.delivery === "collect") {
                      {{ m.order.collectAt(g.shop.stand) }} ·
                    }
                    {{ when(g.readyFrom, g.readyBy) }}
                  </p>
                </div>
              }
            </div>
            <dl>
              <div>
                <dt>{{ m.bag.subtotal }}</dt>
                <dd>{{ i18n.amount(q.subtotal) }}</dd>
              </div>
              <div>
                <dt>{{ m.bag.shipping }}</dt>
                <dd>
                  @if (q.delivery === "ship" && !q.country) {
                    <span class="muted">{{ m.bag.shippingLater }}</span>
                  } @else {
                    {{ q.shipping ? i18n.amount(q.shipping) : m.bag.shippingFree }}
                  }
                </dd>
              </div>
              <div class="total">
                <dt>{{ m.bag.total }}</dt>
                <dd>
                  {{ i18n.amount(q.total) }}
                  @if (i18n.converted(q.total, "EUR"); as c) {
                    <small>{{ c }}</small>
                  }
                </dd>
              </div>
            </dl>
            <p class="vat">{{ m.bag.vatIncluded }}</p>
            <p class="sellers">{{ m.checkout.sellers }}</p>
            @if (failed()) {
              <p class="error" role="alert">{{ m.checkout.failed }}</p>
            }
            <button
              class="btn btn-dark btn-block pay-now"
              type="submit"
              [disabled]="!q.ok || placing()"
            >
              <app-icon name="lock" [size]="16" />
              {{ placing() ? m.checkout.placing : m.checkout.place(i18n.amount(q.total)) }}
            </button>
          } @else {
            <div class="skeleton" style="height: 240px"></div>
          }
        </aside>
      </form>
    </div>
  `,
  styles: `
    .page {
      padding-block: 32px 0;
    }
    .back {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .back:hover {
      color: var(--ink);
    }
    h1 {
      margin-block: 12px 16px;
      font-size: var(--display-md);
    }
    .notice {
      margin-block-end: 32px;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 420px;
      gap: 40px;
      align-items: start;
    }
    @media (max-width: 1023px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .steps {
      display: grid;
      gap: 20px;
    }
    .step {
      padding: 24px;
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      background: var(--card);
    }
    .step h2 {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-block-end: 20px;
      font-size: 1.6rem;
    }
    .n {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: var(--ink);
      color: var(--bg);
      font-family: var(--font);
      font-size: var(--text-sm);
      font-weight: 600;
    }
    .fields {
      display: grid;
      gap: 14px;
      margin-block-start: 16px;
    }
    .fields.two {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .step > .fields:first-of-type {
      margin-block-start: 0;
    }
    .field {
      display: grid;
      gap: 6px;
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .field.wide {
      grid-column: 1 / -1;
    }
    @media (max-width: 560px) {
      .fields.two {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .choices {
      display: grid;
      gap: 10px;
    }
    .choices.pay {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
    }
    .choice {
      position: relative;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius);
      cursor: pointer;
      transition:
        border-color 0.15s,
        box-shadow 0.15s;
    }
    .choice:hover {
      border-color: var(--ink);
    }
    .choice.on {
      border-color: var(--ink);
      box-shadow: inset 0 0 0 1px var(--ink);
      background: var(--bg);
    }
    .choice input {
      position: absolute;
      opacity: 0;
    }
    .choice:has(input:focus-visible) {
      outline: 2px solid var(--brand);
      outline-offset: 2px;
    }
    .choice app-icon {
      color: var(--accent);
    }
    .label {
      display: grid;
      gap: 2px;
    }
    .label small {
      color: var(--muted);
    }
    .mark {
      width: 34px;
      height: 24px;
      flex: none;
      border-radius: 5px;
      background: var(--surface-2);
    }
    .mark[data-method="card"] {
      background: linear-gradient(135deg, #1c2b4a, #3c5a99);
    }
    .mark[data-method="paypal"] {
      background: linear-gradient(135deg, #003087, #009cde);
    }
    .mark[data-method="klarna"] {
      background: #ffb3c7;
    }
    .mark[data-method="ideal"] {
      background: linear-gradient(135deg, #cc0066, #1d1d42);
    }
    .mark[data-method="apple-pay"] {
      background: #111;
    }
    .test-card {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-block-start: 16px;
      padding: 14px 16px;
      border: 1px dashed var(--line-strong);
      border-radius: var(--radius);
      background: var(--surface);
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.04em;
    }
    .test-card span {
      flex: 1;
      display: grid;
    }
    .test-card small {
      font-size: var(--text-xs);
      letter-spacing: 0;
      color: var(--muted);
    }
    .hint {
      margin: 14px 0 0;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .summary {
      position: sticky;
      top: calc(var(--header-h) + 20px);
      padding: 24px;
      border-radius: var(--radius-lg);
      background: var(--surface);
    }
    .summary h2 {
      margin-block-end: 16px;
      font-size: 1.6rem;
    }
    .groups {
      display: grid;
      gap: 14px;
      margin-block-end: 20px;
    }
    .group app-bag-group {
      padding: 16px;
    }
    .when {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 8px 4px 0;
      font-size: var(--text-xs);
      color: var(--ink-2);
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
      padding-block-start: 14px;
      border-block-start: 1px solid var(--line-strong);
      font-size: 1.2rem;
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
    .error {
      margin: 0 0 12px;
      font-size: var(--text-sm);
      font-weight: 500;
      color: #b3261e;
    }
    .pay-now {
      justify-content: center;
      min-height: 54px;
      font-size: 1rem;
    }
  `,
})
export class Checkout {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  private readonly bag = inject(Bag);
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly methods = DELIVERY_METHODS;
  protected readonly payments = PAYMENT_METHODS;
  protected readonly methodIcon = METHOD_ICONS;

  protected readonly delivery = signal<DeliveryMethod>("collect");
  protected readonly country = signal<string | null>(null);
  protected readonly payment = signal<PaymentMethod>("card");
  protected readonly placing = signal(false);
  protected readonly failed = signal(false);

  protected readonly quote = apiResource({
    params: () =>
      this.bag.lines().length
        ? {
            lines: [...this.bag.lines()],
            delivery: this.delivery(),
            ...(this.delivery() === "ship" && this.country() ? { country: this.country()! } : {}),
          }
        : undefined,
    load: (client, payload) => client.village.quote({ payload }),
  });

  protected readonly countries = computed(() =>
    COUNTRIES.map((code) => ({ value: code, label: this.i18n.country(code) })).sort((a, b) =>
      a.label.localeCompare(b.label, this.i18n.locale),
    ),
  );

  constructor() {
    inject(Seo).set({ title: this.m.checkout.title, noindex: true });
    // Nothing to check out: back to the bag.
    effect(() => {
      if (this.bag.ready() && this.bag.lines().length === 0 && !this.placing()) {
        void this.router.navigateByUrl(this.i18n.path("bag"));
      }
    });
  }

  protected when(from: string, to: string): string {
    const today = new Date().toISOString().slice(0, 10);
    if (to <= today) return this.m.checkout.readyToday;
    return from === to
      ? this.m.checkout.readyBy(this.i18n.date(to))
      : this.m.checkout.readyFromTo(this.i18n.date(from), this.i18n.date(to));
  }

  protected async place(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if (!form.reportValidity() || this.placing()) return;
    this.placing.set(true);
    this.failed.set(false);
    try {
      const order = await this.api.run((client) =>
        client.village.order({
          payload: {
            lines: [...this.bag.lines()],
            delivery: this.delivery(),
            ...(this.delivery() === "ship" && this.country() ? { country: this.country()! } : {}),
            payment: this.payment(),
          },
        }),
      );
      this.bag.keepOrder(order);
      await this.router.navigateByUrl(this.i18n.path("orders", order.number));
      this.bag.clear();
    } catch {
      this.failed.set(true);
      this.placing.set(false);
      this.quote.reload();
    }
  }
}
