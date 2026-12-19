import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";

/** "Sell": what the seller is about to list. */
@Component({
  selector: "app-sell",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ s.title }}</h1>
        <p class="lead">{{ s.lead }}</p>
      </header>
      <div class="choices">
        <a class="choice" [routerLink]="i18n.path('account', 'sell', 'horse')">
          <app-icon name="trophy" [size]="26" />
          <strong>{{ s.jumper }}</strong>
          <span>{{ s.jumperHint }}</span>
        </a>
        <a class="choice" [routerLink]="i18n.path('account', 'sell', 'vehicle')">
          <app-icon name="truck" [size]="26" />
          <strong>{{ s.vehicle }}</strong>
          <span>{{ s.vehicleHint }}</span>
        </a>
        <a class="choice" [routerLink]="i18n.path('account', 'stand')">
          <app-icon name="tent" [size]="26" />
          <strong>{{ s.product }}</strong>
          <span>{{ s.productHint }}</span>
        </a>
      </div>
    </div>
  `,
  styles: `
    .choice {
      padding: 24px;
      gap: 10px;
    }
    .choice app-icon {
      color: var(--accent);
    }
  `,
})
export class Sell {
  protected readonly i18n = inject(I18n);
  protected readonly a = this.i18n.m.account;
  protected readonly s = this.a.sell;

  constructor() {
    inject(Seo).set({ title: this.s.title, noindex: true });
  }
}
