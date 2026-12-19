import { ChangeDetectionStrategy, Component, inject, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { QuoteGroup } from "../../../shared/domain";
import { MAX_QUANTITY } from "../../../shared/village";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";
import { SellerLogo } from "./seller-logo";
import { Awning } from "./awning";

/** One stand's part of the bag: its lines, editable on the bag page, read-only at checkout. */
@Component({
  selector: "app-bag-group",
  imports: [RouterLink, Icon, SellerLogo, Awning],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let g = group();
    <app-awning class="awning" [name]="g.shop.name" [stripe]="20" />
    <header class="head">
      <app-seller-logo [name]="g.shop.name" [src]="g.shop.logo" [size]="36" />
      <a [routerLink]="i18n.path('village', 'stands', g.shop.slug)">{{ g.shop.name }}</a>
      @if (g.shop.stand) {
        <span class="stand">{{ m.village.stand(g.shop.stand) }}</span>
      }
    </header>
    <ul class="lines">
      @for (line of g.lines; track $index) {
        <li [class.problem]="line.problem">
          <a class="thumb" [routerLink]="i18n.path('village', 'stands', line.shop, line.product)">
            @if (line.image) {
              <img [src]="line.image" alt="" width="120" height="150" loading="lazy" />
            }
          </a>
          <div class="info">
            <a class="name" [routerLink]="i18n.path('village', 'stands', line.shop, line.product)">
              {{ line.name ?? line.product }}
            </a>
            <p class="choices">
              @for (o of optionList(line.options); track o.name) {
                <span>{{ optionLabel(o.name) }}: {{ o.value }}</span>
              }
              @if (line.monogram) {
                <span>{{ m.bag.monogram(line.monogram) }}</span>
              }
            </p>
            @if (line.problem) {
              <p class="warn">
                <app-icon name="x" [size]="14" /> {{ m.bag.problems[line.problem] }}
              </p>
            }
            @if (editable()) {
              <div class="edit">
                <label class="qty">
                  <span class="sr-only">{{ m.product.quantity }}</span>
                  <select
                    class="select"
                    (change)="
                      quantity.emit({
                        index: indexes()[$index]!,
                        quantity: +$any($event.target).value,
                      })
                    "
                  >
                    @for (n of quantities; track n) {
                      <option [value]="n" [selected]="n === line.quantity">{{ n }}</option>
                    }
                  </select>
                </label>
                <button type="button" class="remove" (click)="remove.emit(indexes()[$index]!)">
                  {{ m.bag.remove }}
                </button>
              </div>
            } @else {
              <p class="choices">{{ m.product.quantity }}: {{ line.quantity }}</p>
            }
          </div>
          <p class="total">{{ i18n.amount(line.total) }}</p>
        </li>
      }
    </ul>
    @if (g.freeShippingGap !== null && editable()) {
      <p class="gap">
        <app-icon name="truck" [size]="15" /> {{ m.bag.freeGap(i18n.amount(g.freeShippingGap)) }}
      </p>
    }
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      padding: 0 20px 20px;
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      background: var(--card);
    }
    .awning {
      margin-inline: -20px;
      margin-block-end: 6px;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-block-end: 16px;
      border-block-end: 1px solid var(--line);
      font-weight: 600;
    }
    .head a:hover {
      text-decoration: underline;
    }
    .stand {
      margin-inline-start: auto;
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--accent-50);
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--accent);
      white-space: nowrap;
    }
    .lines {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: 84px minmax(0, 1fr) auto;
      gap: 16px;
      padding-block: 16px;
      border-block-end: 1px solid var(--line);
    }
    li:last-child {
      border-block-end: 0;
      padding-block-end: 0;
    }
    li.problem .thumb {
      opacity: 0.5;
    }
    .thumb {
      display: block;
      aspect-ratio: 4 / 5;
      overflow: hidden;
      border-radius: 10px;
      background: var(--surface);
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .name {
      font-weight: 600;
      line-height: 1.3;
    }
    .name:hover {
      text-decoration: underline;
    }
    .choices {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
      margin: 6px 0 0;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .warn {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 8px 0 0;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--danger, #b3261e);
    }
    .edit {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-block-start: 12px;
    }
    .qty .select {
      min-width: 72px;
      padding-block: 6px;
    }
    .remove {
      border: 0;
      background: none;
      padding: 0;
      font: inherit;
      font-size: var(--text-sm);
      color: var(--muted);
      text-decoration: underline;
      cursor: pointer;
    }
    .remove:hover {
      color: var(--ink);
    }
    .total {
      margin: 0;
      font-weight: 600;
      white-space: nowrap;
    }
    .gap {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 16px 0 0;
      padding: 10px 14px;
      border-radius: var(--radius);
      background: var(--accent-50);
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
    @media (max-width: 520px) {
      li {
        grid-template-columns: 64px minmax(0, 1fr);
      }
      .total {
        grid-column: 2;
      }
    }
  `,
})
export class BagGroup {
  readonly group = input.required<QuoteGroup>();
  /** The bag's index of each of the group's lines, for editing. */
  readonly indexes = input<ReadonlyArray<number>>([]);
  readonly editable = input(false);
  readonly quantity = output<{ index: number; quantity: number }>();
  readonly remove = output<number>();

  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly quantities = Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1);

  protected optionList(options: Readonly<Record<string, string>>) {
    return Object.entries(options).map(([name, value]) => ({ name, value }));
  }

  protected optionLabel(name: string): string {
    return (this.m.options as Readonly<Record<string, string>>)[name] ?? name;
  }
}
