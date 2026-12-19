import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import type { ShopInput, Status } from "../../../../shared/account";
import { SHOP_KINDS } from "../../../../shared/village";
import { Api } from "../../core/api";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { PhotoPicker } from "../../ui/photo-picker";
import { countryOptions, LANGUAGE_OPTIONS, saveError, toggle } from "./shared";

type Draft = { -readonly [K in keyof ShopInput]: ShopInput[K] };

/** Open the seller's stand in the village, or edit it: the stand, its delivery and returns. */
@Component({
  selector: "app-stand-form",
  imports: [FormsModule, RouterLink, Icon, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ stand() ? t.edit : t.new }}</h1>
        <p class="lead">{{ t.lead }}</p>
        @if (stand(); as code) {
          <p class="pitch"><app-icon name="pin" [size]="16" /> {{ t.pitch(code) }}</p>
        }
      </header>

      @if (draft(); as d) {
        <form class="form-stack" (ngSubmit)="save('published')">
          <section class="form-card">
            <h2>{{ t.stand }}</h2>
            <div class="form-grid">
              <label class="field">
                <span>{{ t.name }}</span>
                <input
                  class="input"
                  name="name"
                  required
                  minlength="2"
                  maxlength="80"
                  [(ngModel)]="d.name"
                />
              </label>
              <label class="field">
                <span>{{ t.kind }}</span>
                <select class="select" name="kind" [(ngModel)]="d.kind">
                  @for (k of kinds; track k) {
                    <option [ngValue]="k">{{ m.shopKinds[k] }}</option>
                  }
                </select>
              </label>
              <label class="field wide">
                <span>{{ t.tagline }}</span>
                <input class="input" name="tagline" maxlength="140" [(ngModel)]="d.tagline" />
              </label>
              <label class="field wide">
                <span>{{ t.about }}</span>
                <textarea
                  class="input"
                  name="about"
                  rows="7"
                  maxlength="6000"
                  [(ngModel)]="d.about"
                ></textarea>
              </label>
              <label class="field">
                <span>{{ a.sell.language }}</span>
                <select class="select" name="language" [(ngModel)]="d.language">
                  @for (l of languages; track l.code) {
                    <option [ngValue]="l.code">{{ l.name }}</option>
                  }
                </select>
              </label>
            </div>
          </section>

          <section class="form-card">
            <h2>{{ t.look }}</h2>
            <div class="form-grid">
              <div class="field">
                <span>{{ t.cover }}</span>
                <app-photo-picker [max]="1" [(photos)]="cover" />
              </div>
              <div class="field">
                <span>{{ t.logo }}</span>
                <app-photo-picker [max]="1" [(photos)]="logo" />
              </div>
            </div>
          </section>

          <section class="form-card">
            <h2>{{ t.where }}</h2>
            <div class="form-grid">
              <label class="field">
                <span>{{ a.sell.country }}</span>
                <select class="select" name="country" required [(ngModel)]="d.country">
                  <option value="" disabled>{{ a.sell.chooseCountry }}</option>
                  @for (c of countries; track c.code) {
                    <option [value]="c.code">{{ c.name }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ a.sell.city }}</span>
                <input class="input" name="city" maxlength="80" [(ngModel)]="d.city" />
              </label>
              <fieldset class="field wide">
                <legend>{{ t.languages }}</legend>
                <div class="toggles">
                  @for (l of languages; track l.code) {
                    <button
                      type="button"
                      class="pill"
                      [class.on]="d.languages.includes(l.code)"
                      [attr.aria-pressed]="d.languages.includes(l.code)"
                      (click)="d.languages = toggle(d.languages, l.code)"
                    >
                      {{ l.name }}
                    </button>
                  }
                </div>
              </fieldset>
            </div>
          </section>

          <section class="form-card">
            <header>
              <h2>{{ t.delivery }}</h2>
              <p>{{ t.deliveryLead }}</p>
            </header>
            <div class="form-grid">
              <label class="field">
                <span>{{ t.shippingFee }}</span>
                <input
                  class="input"
                  type="number"
                  name="shippingFee"
                  min="0"
                  step="0.01"
                  required
                  [(ngModel)]="d.shippingFee"
                />
              </label>
              <label class="field">
                <span>{{ t.freeOver }}</span>
                <input
                  class="input"
                  type="number"
                  name="freeShippingOver"
                  min="0"
                  step="0.01"
                  [(ngModel)]="d.freeShippingOver"
                />
                <small class="hint">{{ t.freeOverHint }}</small>
              </label>
              <label class="field">
                <span>{{ t.shipDaysMin }}</span>
                <input
                  class="input"
                  type="number"
                  name="shipDaysMin"
                  min="0"
                  max="120"
                  required
                  [(ngModel)]="d.shipDaysMin"
                />
              </label>
              <label class="field">
                <span>{{ t.shipDaysMax }}</span>
                <input
                  class="input"
                  type="number"
                  name="shipDaysMax"
                  min="0"
                  max="120"
                  required
                  [(ngModel)]="d.shipDaysMax"
                />
              </label>
              <label class="field">
                <span>{{ t.returnDays }}</span>
                <input
                  class="input"
                  type="number"
                  name="returnDays"
                  min="0"
                  max="365"
                  required
                  [(ngModel)]="d.returnDays"
                />
              </label>
              <fieldset class="field wide">
                <legend>{{ t.shipsTo }}</legend>
                <div class="toggles">
                  @if (d.shipsTo.length === 0) {
                    <span class="pill on">{{ t.worldwide }}</span>
                  }
                  @for (c of d.shipsTo; track c) {
                    <button
                      type="button"
                      class="pill on"
                      [attr.aria-label]="a.actions.remove + ': ' + i18n.country(c)"
                      (click)="d.shipsTo = toggle(d.shipsTo, c)"
                    >
                      {{ i18n.country(c) }} <app-icon name="x" [size]="13" />
                    </button>
                  }
                </div>
                <select
                  class="select add-country"
                  name="addCountry"
                  [attr.aria-label]="t.addCountry"
                  (change)="addCountry(d, $event)"
                >
                  <option value="">{{ t.addCountry }}</option>
                  @for (c of countries; track c.code) {
                    @if (!d.shipsTo.includes(c.code)) {
                      <option [value]="c.code">{{ c.name }}</option>
                    }
                  }
                </select>
              </fieldset>
            </div>
          </section>

          @if (error()) {
            <p class="error-text" role="alert">{{ error() }}</p>
          }
          <div class="form-actions">
            <button
              class="btn btn-outline"
              type="button"
              [disabled]="busy()"
              (click)="save('draft')"
            >
              {{ a.actions.saveDraft }}
            </button>
            <button class="btn btn-primary" type="submit" [disabled]="busy()">
              {{ busy() ? a.actions.saving : stand() ? a.actions.publish : t.publish }}
            </button>
          </div>
        </form>
      } @else if (error()) {
        <p class="error-text" role="alert">{{ error() }}</p>
      } @else {
        <div class="skeleton" style="height: 520px"></div>
      }
    </div>
  `,
  styles: `
    .pitch {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 14px 0 0;
      font-weight: 600;
    }
    .add-country {
      max-width: 320px;
      margin-block-start: 10px;
    }
  `,
})
export class StandForm {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly t = this.a.standForm;
  protected readonly kinds = SHOP_KINDS;
  protected readonly languages = LANGUAGE_OPTIONS;
  protected readonly countries = countryOptions(this.i18n);
  protected readonly toggle = toggle;

  protected readonly draft = signal<Draft | null>(null);
  /** The pitch, once the stand is open. */
  protected readonly stand = signal<string | null>(null);
  protected cover: ReadonlyArray<string> = [];
  protected logo: ReadonlyArray<string> = [];
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: this.t.edit, noindex: true });
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const shop = await this.api.run((client) => client.account.shop());
      if (shop) {
        const { slug: _slug, stand, ...input } = shop;
        this.stand.set(stand);
        this.cover = input.cover ? [input.cover] : [];
        this.logo = input.logo ? [input.logo] : [];
        this.draft.set({ ...input });
      } else {
        this.draft.set({
          name: "",
          kind: "saddlery",
          tagline: "",
          about: "",
          language: this.i18n.locale,
          cover: null,
          logo: null,
          country: "",
          city: null,
          languages: [this.i18n.locale],
          shippingFee: 0,
          freeShippingOver: null,
          shipDaysMin: 2,
          shipDaysMax: 5,
          shipsTo: [],
          returnDays: 14,
          status: "draft",
        });
      }
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
  }

  protected addCountry(d: Draft, event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (select.value) d.shipsTo = toggle(d.shipsTo, select.value);
    select.value = "";
  }

  protected async save(status: Status): Promise<void> {
    const d = this.draft();
    if (!d) return;
    if (d.name.trim().length < 2 || !d.country) {
      this.error.set(this.a.errors.invalid);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.api.run((client) =>
        client.account.saveShop({
          payload: {
            ...d,
            shippingFee: d.shippingFee ?? 0,
            shipDaysMin: d.shipDaysMin ?? 0,
            shipDaysMax: d.shipDaysMax ?? 0,
            returnDays: d.returnDays ?? 0,
            cover: this.cover[0] ?? null,
            logo: this.logo[0] ?? null,
            status,
          },
        }),
      );
      await this.router.navigateByUrl(this.i18n.path("account"));
    } catch (error) {
      this.error.set(saveError(this.m, error));
    } finally {
      this.busy.set(false);
    }
  }
}
