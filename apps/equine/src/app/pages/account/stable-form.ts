import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import type { StoreInput } from "../../../../shared/account";
import { SELLER_TYPES } from "../../../../shared/vocabulary";
import { Api } from "../../core/api";
import { Auth } from "../../core/auth";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { PhotoPicker } from "../../ui/photo-picker";
import { countryOptions, LANGUAGE_OPTIONS, saveError, toggle } from "./shared";

type Draft = { -readonly [K in keyof StoreInput]: StoreInput[K] };

/** The seller's store: its name and text, cover and logo, where it is and its languages. */
@Component({
  selector: "app-stable-form",
  imports: [FormsModule, RouterLink, Icon, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ t.title }}</h1>
        <p class="lead">{{ t.lead }}</p>
      </header>

      @if (draft(); as d) {
        <form class="form-stack" (ngSubmit)="save()">
          <section class="form-card">
            <h2>{{ t.store }}</h2>
            <div class="form-grid">
              <label class="field wide">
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
              <label class="field wide">
                <span>{{ t.tagline }}</span>
                <input class="input" name="tagline" maxlength="140" [(ngModel)]="d.tagline" />
                <small class="hint">{{ t.taglineHint }}</small>
              </label>
              <label class="field wide">
                <span>{{ t.about }}</span>
                <textarea
                  class="input"
                  name="bio"
                  rows="8"
                  maxlength="6000"
                  [(ngModel)]="d.bio"
                ></textarea>
                <small class="hint">{{ t.aboutHint }}</small>
              </label>
              <label class="field">
                <span>{{ a.sell.language }}</span>
                <select class="select" name="bioLanguage" [(ngModel)]="d.bioLanguage">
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
                <span>{{ t.type }}</span>
                <select class="select" name="sellerType" [(ngModel)]="d.sellerType">
                  @for (x of sellerTypes; track x) {
                    <option [ngValue]="x">{{ m.sellerTypes[x] }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ a.sell.country }}</span>
                <select class="select" name="country" [(ngModel)]="d.country">
                  <option [ngValue]="null">{{ a.sell.chooseCountry }}</option>
                  @for (c of countries; track c.code) {
                    <option [ngValue]="c.code">{{ c.name }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ a.sell.region }}</span>
                <input class="input" name="region" maxlength="80" [(ngModel)]="d.region" />
              </label>
              <label class="field">
                <span>{{ a.sell.city }}</span>
                <input class="input" name="city" maxlength="80" [(ngModel)]="d.city" />
              </label>
              <label class="field">
                <span>{{ t.founded }}</span>
                <input
                  class="input"
                  type="number"
                  name="founded"
                  min="1500"
                  [max]="year"
                  [(ngModel)]="d.founded"
                />
              </label>
              <label class="field">
                <span>{{ t.website }}</span>
                <input
                  class="input"
                  type="url"
                  name="website"
                  maxlength="200"
                  placeholder="https://"
                  [(ngModel)]="d.website"
                />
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

          @if (error()) {
            <p class="error-text" role="alert">{{ error() }}</p>
          }
          @if (saved()) {
            <p class="ok-text" role="status">{{ t.saved }}</p>
          }
          <div class="form-actions">
            <a class="btn btn-light" [routerLink]="i18n.path('stables', slug())">
              <app-icon name="stable" [size]="16" /> {{ a.dashboard.viewStore }}
            </a>
            <button class="btn btn-primary" type="submit" [disabled]="busy()">
              {{ busy() ? a.actions.saving : a.actions.save }}
            </button>
          </div>
        </form>
      } @else {
        <div class="skeleton" style="height: 520px"></div>
      }
    </div>
  `,
})
export class StableForm {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly t = this.a.stable;
  protected readonly sellerTypes = SELLER_TYPES;
  protected readonly languages = LANGUAGE_OPTIONS;
  protected readonly countries = countryOptions(this.i18n);
  protected readonly year = new Date().getFullYear();
  protected readonly toggle = toggle;

  protected readonly draft = signal<Draft | null>(null);
  protected cover: ReadonlyArray<string> = [];
  protected logo: ReadonlyArray<string> = [];
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly slug = () => this.auth.user()?.slug ?? "";

  constructor() {
    inject(Seo).set({ title: this.t.title, noindex: true });
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const store = await this.api.run((client) => client.account.store());
      this.cover = store.cover ? [store.cover] : [];
      this.logo = store.avatar ? [store.avatar] : [];
      this.draft.set({ ...store });
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
  }

  protected async save(): Promise<void> {
    const d = this.draft();
    if (!d) return;
    this.busy.set(true);
    this.saved.set(false);
    this.error.set(null);
    try {
      const store = await this.api.run((client) =>
        client.account.updateStore({
          payload: {
            ...d,
            website: d.website?.trim() || null,
            cover: this.cover[0] ?? null,
            avatar: this.logo[0] ?? null,
          },
        }),
      );
      this.draft.set({ ...store });
      this.saved.set(true);
      this.auth.reload();
    } catch (error) {
      this.error.set(saveError(this.m, error));
    } finally {
      this.busy.set(false);
    }
  }
}
