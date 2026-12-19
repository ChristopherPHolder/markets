import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Order } from "../../../shared/domain";
import { Bag } from "../core/bag";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";
import { BagGroup } from "../ui/bag-lines";
import { Icon } from "../ui/icon";

type Step = "paid" | "packed" | "ready" | "shipped" | "delivered";

const STEPS: Readonly<Record<Order["delivery"], ReadonlyArray<Step>>> = {
  collect: ["paid", "packed", "ready"],
  stable: ["paid", "packed", "delivered"],
  ship: ["paid", "packed", "shipped", "delivered"],
};

/** A placed order, as this browser kept it: what each stand does next. */
@Component({
  selector: "app-order",
  imports: [RouterLink, BagGroup, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      @if (order(); as o) {
        <header class="hero">
          <span class="tick"><app-icon name="check" [size]="34" /></span>
          <p class="eyebrow">{{ m.order.number(o.number) }}</p>
          <h1>{{ m.order.title }}</h1>
          <p class="lead">{{ m.order.lead }}</p>
          <p class="notice">{{ m.order.test }}</p>
          <p class="facts">
            <span>{{ m.order.placed(i18n.date(o.placedAt)) }}</span>
            <span>{{ m.order.paidWith(m.checkout.payments[o.payment]) }}</span>
            <span>
              @switch (o.delivery) {
                @case ("collect") {
                  {{ m.checkout.methods.collect }}
                }
                @case ("stable") {
                  {{ m.order.toStable }}
                }
                @case ("ship") {
                  {{ m.order.shipsTo(i18n.country(o.country ?? "")) }}
                }
              }
            </span>
          </p>
        </header>

        <div class="groups">
          @for (g of o.groups; track g.shop.slug) {
            <section class="group">
              <ol class="timeline">
                @for (step of steps(); track step; let first = $first) {
                  <li [class.done]="first">
                    <span class="dot">
                      @if (first) {
                        <app-icon name="check" [size]="12" />
                      }
                    </span>
                    {{ m.order.steps[step] }}
                    @if (first) {
                      <small>{{ i18n.date(o.placedAt) }}</small>
                    } @else if ($last) {
                      <small>{{ i18n.date(g.readyBy) }}</small>
                    }
                  </li>
                }
              </ol>
              <app-bag-group [group]="g" />
            </section>
          }
        </div>

        <dl class="totals">
          <div>
            <dt>{{ m.bag.subtotal }}</dt>
            <dd>{{ i18n.amount(o.subtotal) }}</dd>
          </div>
          <div>
            <dt>{{ m.bag.shipping }}</dt>
            <dd>{{ o.shipping ? i18n.amount(o.shipping) : m.bag.shippingFree }}</dd>
          </div>
          <div class="total">
            <dt>{{ m.bag.total }}</dt>
            <dd>{{ i18n.amount(o.total) }}</dd>
          </div>
        </dl>

        <a class="btn btn-dark" [routerLink]="i18n.path('village')">
          {{ m.order.continue }} <app-icon name="arrow-right" [size]="16" />
        </a>
      } @else if (looked()) {
        <div class="missing">
          <h1>{{ m.order.notFound }}</h1>
          <a class="btn btn-dark" [routerLink]="i18n.path('village')">{{ m.order.continue }}</a>
        </div>
      } @else {
        <div class="skeleton" style="height: 360px"></div>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 880px;
      padding-block: 48px 0;
    }
    .hero {
      display: grid;
      justify-items: center;
      gap: 6px;
      text-align: center;
    }
    .tick {
      display: grid;
      place-items: center;
      width: 76px;
      height: 76px;
      margin-block-end: 12px;
      border-radius: 50%;
      background: var(--brand);
      color: #fff;
      box-shadow: 0 0 0 10px var(--brand-50);
      animation: pop 0.6s var(--ease) both;
    }
    @keyframes pop {
      from {
        transform: scale(0.6);
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .tick {
        animation: none;
      }
    }
    h1 {
      font-size: var(--display-lg);
    }
    .lead {
      max-width: 52ch;
      margin: 8px 0 0;
      color: var(--ink-2);
    }
    .notice {
      margin-block-start: 20px;
      text-align: start;
    }
    .facts {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      margin: 16px 0 0;
    }
    .facts span {
      padding: 5px 12px;
      border-radius: 999px;
      background: var(--surface);
      font-size: var(--text-sm);
    }
    .groups {
      display: grid;
      gap: 28px;
      margin-block: 48px 32px;
    }
    .timeline {
      display: flex;
      gap: 0;
      margin: 0 0 14px;
      padding: 0;
      list-style: none;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--muted);
    }
    .timeline li {
      position: relative;
      flex: 1;
      display: grid;
      justify-items: center;
      gap: 6px;
      text-align: center;
    }
    .timeline li::before {
      content: "";
      position: absolute;
      inset-block-start: 10px;
      inset-inline-start: calc(-50% + 14px);
      inset-inline-end: calc(50% + 14px);
      height: 2px;
      background: var(--line-strong);
    }
    .timeline li:first-child::before {
      display: none;
    }
    .timeline small {
      font-weight: 400;
      font-size: var(--text-xs);
    }
    .dot {
      display: grid;
      place-items: center;
      width: 22px;
      height: 22px;
      border: 2px solid var(--line-strong);
      border-radius: 50%;
      background: var(--bg);
    }
    .done {
      color: var(--ink);
    }
    .done .dot {
      border-color: var(--brand);
      background: var(--brand);
      color: #fff;
    }
    .totals {
      display: grid;
      gap: 10px;
      max-width: 360px;
      margin: 0 0 32px auto;
    }
    .totals div {
      display: flex;
      justify-content: space-between;
    }
    dd {
      margin: 0;
      font-weight: 600;
    }
    .total {
      padding-block-start: 12px;
      border-block-start: 1px solid var(--line);
      font-size: 1.2rem;
    }
    .missing {
      display: grid;
      justify-items: start;
      gap: 16px;
      padding-block: 48px;
    }
  `,
})
export class OrderPage {
  /** From the URL, via the router's input binding. */
  readonly number = input.required<string>();

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  private readonly bag = inject(Bag);
  protected readonly order = signal<Order | null>(null);
  /** Whether the browser's storage has been looked in. */
  protected readonly looked = signal(false);
  protected readonly steps = computed(() => STEPS[this.order()?.delivery ?? "collect"]);

  constructor() {
    inject(Seo).set({ title: this.m.checkout.title, noindex: true });
    afterNextRender(() => {
      this.order.set(this.bag.order(this.number()));
      this.looked.set(true);
    });
  }
}
