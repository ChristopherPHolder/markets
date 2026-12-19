import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import type { ProductInput, Status } from "../../../../shared/account";
import { DEPARTMENTS, OPTION_NAMES, type OptionName } from "../../../../shared/village";
import { Api } from "../../core/api";
import { errorTag } from "../../core/auth";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { PhotoPicker } from "../../ui/photo-picker";
import { LANGUAGE_OPTIONS, saveError } from "./shared";

/** Options as the seller types them: a name and its values, separated by commas. */
interface OptionDraft {
  name: OptionName;
  values: string;
}

type Draft = Omit<{ -readonly [K in keyof ProductInput]: ProductInput[K] }, "options">;

/** Add a product to the seller's stand, or edit one (`/account/products/:id`). */
@Component({
  selector: "app-product-form",
  imports: [FormsModule, RouterLink, Icon, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ productId() === null ? t.new : t.edit }}</h1>
        <p class="lead">{{ a.standForm.lead }}</p>
      </header>

      @if (draft(); as d) {
        <form class="form-stack" (ngSubmit)="save('published')">
          <section class="form-card">
            <div class="form-grid">
              <label class="field wide">
                <span>{{ t.name }}</span>
                <input class="input" name="name" required maxlength="120" [(ngModel)]="d.name" />
              </label>
              <label class="field">
                <span>{{ t.department }}</span>
                <select class="select" name="department" [(ngModel)]="d.department">
                  @for (x of departments; track x) {
                    <option [ngValue]="x">{{ m.departments[x] }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ t.price }}</span>
                <input
                  class="input"
                  type="number"
                  name="price"
                  min="0"
                  step="0.01"
                  required
                  [(ngModel)]="d.price"
                />
              </label>
              <label class="field">
                <span>{{ t.wasPrice }}</span>
                <input
                  class="input"
                  type="number"
                  name="wasPrice"
                  min="0"
                  step="0.01"
                  [(ngModel)]="d.wasPrice"
                />
                <small class="hint">{{ t.wasPriceHint }}</small>
              </label>
            </div>
          </section>

          <section class="form-card">
            <h2>{{ a.stable.look }}</h2>
            <app-photo-picker [(photos)]="d.images" />
            <div class="form-grid">
              <label class="field wide">
                <span>{{ a.sell.description }}</span>
                <textarea
                  class="input"
                  name="description"
                  rows="6"
                  maxlength="8000"
                  [(ngModel)]="d.description"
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
            <h2>{{ t.availability }}</h2>
            <div class="form-grid">
              <fieldset class="field">
                <legend class="sr-only">{{ t.availability }}</legend>
                <label class="check">
                  <input
                    type="radio"
                    name="availability"
                    [checked]="!madeToOrder()"
                    (change)="madeToOrder.set(false)"
                  />
                  {{ t.inStock }}
                </label>
                <label class="check">
                  <input
                    type="radio"
                    name="availability"
                    [checked]="madeToOrder()"
                    (change)="madeToOrder.set(true)"
                  />
                  {{ t.madeToOrder }}
                </label>
              </fieldset>
              @if (madeToOrder()) {
                <label class="field">
                  <span>{{ t.makeDays }}</span>
                  <input
                    class="input"
                    type="number"
                    name="makeDays"
                    min="0"
                    max="365"
                    [(ngModel)]="d.makeDays"
                  />
                </label>
              } @else {
                <label class="field">
                  <span>{{ t.stock }}</span>
                  <input class="input" type="number" name="stock" min="0" [(ngModel)]="d.stock" />
                </label>
              }
              <div class="field">
                <label class="check">
                  <input
                    type="checkbox"
                    name="monogram"
                    [checked]="monogram()"
                    (change)="monogram.set(!monogram())"
                  />
                  {{ t.monogram }}
                </label>
                @if (monogram()) {
                  <label class="field">
                    <span>{{ t.monogramFee }}</span>
                    <input
                      class="input"
                      type="number"
                      name="monogramFee"
                      min="0"
                      step="0.01"
                      [(ngModel)]="d.monogramFee"
                    />
                  </label>
                }
              </div>
            </div>
          </section>

          <section class="form-card">
            <header>
              <h2>{{ t.options }}</h2>
              <p>{{ t.optionsHint }}</p>
            </header>
            @for (o of options; track $index; let i = $index) {
              <div class="option">
                <label class="field">
                  <span>{{ t.options }}</span>
                  <select
                    class="select"
                    [name]="'option' + i"
                    [attr.name]="'option' + i"
                    [(ngModel)]="o.name"
                  >
                    @for (n of optionNames; track n) {
                      <option [ngValue]="n">{{ m.options[n] }}</option>
                    }
                  </select>
                </label>
                <label class="field">
                  <span>{{ t.values }}</span>
                  <input
                    class="input"
                    [name]="'values' + i"
                    [attr.name]="'values' + i"
                    placeholder="S, M, L"
                    [(ngModel)]="o.values"
                  />
                </label>
                <button
                  type="button"
                  class="btn btn-sm btn-light remove"
                  [attr.aria-label]="a.actions.remove"
                  (click)="options.splice(i, 1)"
                >
                  <app-icon name="trash" [size]="15" />
                </button>
              </div>
            }
            @if (options.length < optionNames.length) {
              <div>
                <button class="btn btn-sm btn-outline" type="button" (click)="addOption()">
                  <app-icon name="plus" [size]="15" /> {{ t.addOption }}
                </button>
              </div>
            }
          </section>

          @if (error()) {
            <p class="error-text" role="alert">
              {{ error() }}
              @if (needStand()) {
                <a class="link" [routerLink]="i18n.path('account', 'stand')">{{
                  a.dashboard.openStand
                }}</a>
              }
            </p>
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
              {{ busy() ? a.actions.saving : t.publish }}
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
    .option {
      display: grid;
      grid-template-columns: minmax(0, 200px) minmax(0, 1fr) auto;
      align-items: end;
      gap: 12px;
    }
    @media (max-width: 560px) {
      .option {
        grid-template-columns: minmax(0, 1fr) auto;
      }
      .option .field:first-child {
        grid-column: 1 / -1;
      }
    }
    .remove {
      color: var(--sold);
    }
    fieldset.field {
      display: grid;
      gap: 8px;
      align-content: center;
    }
  `,
})
export class ProductForm {
  readonly id = input<string>();

  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly t = this.a.productForm;
  protected readonly departments = DEPARTMENTS;
  protected readonly optionNames = OPTION_NAMES;
  protected readonly languages = LANGUAGE_OPTIONS;

  protected readonly draft = signal<Draft | null>(null);
  protected options: Array<OptionDraft> = [];
  protected readonly madeToOrder = signal(false);
  protected readonly monogram = signal(false);
  protected readonly busy = signal(false);
  protected readonly needStand = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly productId = computed(() => {
    const id = Number(this.id());
    return this.id() !== "new" && Number.isInteger(id) ? id : null;
  });

  constructor() {
    const seo = inject(Seo);
    effect(() =>
      seo.set({ title: this.productId() === null ? this.t.new : this.t.edit, noindex: true }),
    );
    effect(() => {
      const id = this.productId();
      if (id === null) {
        this.options = [];
        this.madeToOrder.set(false);
        this.monogram.set(false);
        this.draft.set({
          name: "",
          description: "",
          language: this.i18n.locale,
          department: "saddles",
          price: 0,
          wasPrice: null,
          images: [],
          monogramFee: null,
          stock: 1,
          makeDays: null,
          status: "draft",
        });
      } else {
        void this.load(id);
      }
    });
  }

  private async load(id: number): Promise<void> {
    try {
      const product = await this.api.run((client) => client.account.product({ params: { id } }));
      const { id: _id, slug: _slug, options, ...input } = product;
      this.options = options.map((o) => ({ name: o.name, values: o.values.join(", ") }));
      this.madeToOrder.set(input.stock === null);
      this.monogram.set(input.monogramFee !== null);
      this.draft.set({ ...input });
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
  }

  protected addOption(): void {
    const used = new Set(this.options.map((o) => o.name));
    const name = this.optionNames.find((n) => !used.has(n)) ?? "size";
    this.options.push({ name, values: "" });
  }

  protected async save(status: Status): Promise<void> {
    const d = this.draft();
    if (!d) return;
    if (!d.name.trim() || d.price === null) {
      this.error.set(this.a.errors.invalid);
      return;
    }
    const payload: ProductInput = {
      ...d,
      stock: this.madeToOrder() ? null : (d.stock ?? 0),
      makeDays: this.madeToOrder() ? (d.makeDays ?? 0) : null,
      monogramFee: this.monogram() ? (d.monogramFee ?? 0) : null,
      options: this.options
        .map((o) => ({
          name: o.name,
          values: o.values
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean),
        }))
        .filter((o) => o.values.length > 0),
      status,
    };
    this.busy.set(true);
    this.needStand.set(false);
    this.error.set(null);
    const id = this.productId();
    try {
      await this.api.run((client) =>
        id === null
          ? client.account.createProduct({ payload })
          : client.account.updateProduct({ params: { id }, payload }),
      );
      await this.router.navigateByUrl(this.i18n.path("account"));
    } catch (error) {
      if (id === null && errorTag(error) === "NotFound") {
        this.needStand.set(true);
        this.error.set(this.t.needStand);
      } else {
        this.error.set(saveError(this.m, error));
      }
    } finally {
      this.busy.set(false);
    }
  }
}
