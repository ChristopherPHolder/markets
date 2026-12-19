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
import type { HorseInput, ResultInput, Status } from "../../../../shared/account";
import { CURRENCIES } from "../../../../shared/currency";
import {
  BREEDS,
  COLORS,
  HORSE_ROLES,
  JUMP_HEIGHTS,
  SEMEN,
  SEXES,
} from "../../../../shared/vocabulary";
import { Api } from "../../core/api";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { PhotoPicker } from "../../ui/photo-picker";
import { countryOptions, LANGUAGE_OPTIONS, saveError, toggle } from "./shared";

type Result = { -readonly [K in keyof ResultInput]: ResultInput[K] };
type Draft = Omit<{ -readonly [K in keyof HorseInput]: HorseInput[K] }, "results"> & {
  results: Array<Result>;
};

/** Add a horse to the seller's stable, or edit one (`/account/horses/:id`), with its results. */
@Component({
  selector: "app-horse-form",
  imports: [FormsModule, RouterLink, Icon, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ horseId() === null ? t.new : t.edit }}</h1>
        <p class="lead">{{ t.lead }}</p>
      </header>

      @if (draft(); as d) {
        <form class="form-stack" (ngSubmit)="save('published')">
          <section class="form-card">
            <h2>{{ t.about }}</h2>
            <div class="form-grid">
              <label class="field">
                <span>{{ s.horseName }}</span>
                <input class="input" name="name" required maxlength="80" [(ngModel)]="d.name" />
              </label>
              <label class="field">
                <span>{{ t.role }}</span>
                <select class="select" name="role" [(ngModel)]="d.role">
                  @for (r of roles; track r) {
                    <option [ngValue]="r">{{ m.roles[r] }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ s.breed }}</span>
                <select class="select" name="breed" [(ngModel)]="d.breed">
                  <option [ngValue]="null">{{ s.chooseBreed }}</option>
                  @for (b of breeds; track b.slug) {
                    <option [ngValue]="b.slug">{{ b.name }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ s.studbook }}</span>
                <input
                  class="input"
                  name="studbook"
                  maxlength="80"
                  [placeholder]="s.studbookHint"
                  [(ngModel)]="d.studbook"
                />
              </label>
              <label class="field">
                <span>{{ m.listing.sex }}</span>
                <select class="select" name="sex" [(ngModel)]="d.sex">
                  <option [ngValue]="null">{{ m.common.any }}</option>
                  @for (x of sexes; track x) {
                    <option [ngValue]="x">{{ m.sexes[x] }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ s.birthYear }}</span>
                <input
                  class="input"
                  type="number"
                  name="birthYear"
                  min="1980"
                  [max]="year"
                  [(ngModel)]="d.birthYear"
                />
              </label>
              <label class="field">
                <span>{{ s.height }}</span>
                <input
                  class="input"
                  type="number"
                  name="heightCm"
                  min="80"
                  max="210"
                  [(ngModel)]="d.heightCm"
                />
              </label>
              <label class="field">
                <span>{{ m.listing.color }}</span>
                <select class="select" name="color" [(ngModel)]="d.color">
                  <option [ngValue]="null">{{ m.common.any }}</option>
                  @for (c of colors; track c) {
                    <option [ngValue]="c">{{ m.colors[c] }}</option>
                  }
                </select>
              </label>
              <label class="field">
                <span>{{ t.level }}</span>
                <select class="select" name="levelCm" [(ngModel)]="d.levelCm">
                  <option [ngValue]="null">{{ s.notShown }}</option>
                  @for (h of heights; track h) {
                    <option [ngValue]="h">{{ i18n.jump(h) }}</option>
                  }
                </select>
              </label>
            </div>
          </section>

          @if (d.role === "stallion") {
            <section class="form-card">
              <h2>{{ t.stud }}</h2>
              <div class="form-grid">
                <label class="field">
                  <span>{{ t.studFee }}</span>
                  <input
                    class="input"
                    type="number"
                    name="studFee"
                    min="0"
                    [(ngModel)]="d.studFee"
                  />
                  <small class="hint">{{ t.studFeeHint }}</small>
                </label>
                <label class="field">
                  <span>{{ s.currency }}</span>
                  <select class="select" name="studCurrency" [(ngModel)]="d.studCurrency">
                    @for (c of currencies; track c) {
                      <option [ngValue]="c">{{ c }}</option>
                    }
                  </select>
                </label>
                <fieldset class="field">
                  <legend>{{ t.semen }}</legend>
                  <div class="toggles">
                    @for (x of semen; track x) {
                      <button
                        type="button"
                        class="pill"
                        [class.on]="d.semen.includes(x)"
                        [attr.aria-pressed]="d.semen.includes(x)"
                        (click)="d.semen = toggle(d.semen, x)"
                      >
                        {{ m.semen[x] }}
                      </button>
                    }
                  </div>
                </fieldset>
              </div>
            </section>
          }

          <section class="form-card">
            <h2>{{ m.listing.pedigree }}</h2>
            <div class="form-grid">
              @for (f of pedigree; track f.key) {
                <label class="field">
                  <span>{{ f.label }}</span>
                  <input
                    class="input"
                    [name]="f.key"
                    [attr.name]="f.key"
                    maxlength="80"
                    [(ngModel)]="d[f.key]"
                  />
                </label>
              }
            </div>
          </section>

          <section class="form-card">
            <h2>{{ a.stable.look }}</h2>
            <app-photo-picker [(photos)]="d.images" />
            <div class="form-grid">
              <label class="field wide">
                <span>{{ s.description }}</span>
                <textarea
                  class="input"
                  name="description"
                  rows="7"
                  maxlength="8000"
                  [(ngModel)]="d.description"
                ></textarea>
              </label>
              <label class="field">
                <span>{{ s.language }}</span>
                <select class="select" name="language" [(ngModel)]="d.language">
                  @for (l of languages; track l.code) {
                    <option [ngValue]="l.code">{{ l.name }}</option>
                  }
                </select>
              </label>
            </div>
          </section>

          <section class="form-card">
            <header>
              <h2>{{ t.results }}</h2>
              <p>{{ t.resultsLead }}</p>
            </header>
            @for (r of d.results; track $index; let i = $index) {
              <fieldset class="result">
                <legend class="sr-only">{{ t.results }} {{ i + 1 }}</legend>
                <label class="field">
                  <span>{{ t.date }}</span>
                  <input
                    class="input"
                    type="date"
                    [name]="'date' + i"
                    [attr.name]="'date' + i"
                    required
                    [(ngModel)]="r.date"
                  />
                </label>
                <label class="field show">
                  <span>{{ t.event }}</span>
                  <input
                    class="input"
                    [name]="'event' + i"
                    [attr.name]="'event' + i"
                    required
                    maxlength="120"
                    [(ngModel)]="r.event"
                  />
                </label>
                <label class="field">
                  <span>{{ s.country }}</span>
                  <select
                    class="select"
                    [name]="'country' + i"
                    [attr.name]="'country' + i"
                    [(ngModel)]="r.country"
                  >
                    <option [ngValue]="null">–</option>
                    @for (c of countries; track c.code) {
                      <option [ngValue]="c.code">{{ c.name }}</option>
                    }
                  </select>
                </label>
                <label class="field">
                  <span>{{ t.className }}</span>
                  <input
                    class="input"
                    [name]="'class' + i"
                    [attr.name]="'class' + i"
                    maxlength="60"
                    placeholder="1.40 m"
                    [(ngModel)]="r.className"
                  />
                </label>
                <label class="field">
                  <span>{{ t.placing }}</span>
                  <input
                    class="input"
                    type="number"
                    [name]="'placing' + i"
                    [attr.name]="'placing' + i"
                    min="1"
                    [(ngModel)]="r.placing"
                  />
                </label>
                <label class="field">
                  <span>{{ t.score }}</span>
                  <input
                    class="input"
                    [name]="'score' + i"
                    [attr.name]="'score' + i"
                    maxlength="60"
                    placeholder="0 / 38.21 s"
                    [(ngModel)]="r.score"
                  />
                </label>
                <button
                  type="button"
                  class="btn btn-sm btn-light remove"
                  [attr.aria-label]="a.actions.remove"
                  (click)="d.results.splice(i, 1)"
                >
                  <app-icon name="trash" [size]="15" />
                </button>
              </fieldset>
            }
            <div>
              <button class="btn btn-sm btn-outline" type="button" (click)="addResult(d)">
                <app-icon name="plus" [size]="15" /> {{ t.addResult }}
              </button>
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
    .result {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)) auto;
      align-items: end;
      gap: 12px;
      margin: 0;
      padding: 0 0 16px;
      border: 0;
      border-block-end: 1px solid var(--line);
    }
    .result .show {
      grid-column: span 2;
    }
    @media (max-width: 640px) {
      .result {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      }
      .result .show {
        grid-column: 1 / -1;
      }
    }
    .remove {
      color: var(--sold);
    }
  `,
})
export class HorseForm {
  /** The horse to edit, or "new" (from the route). */
  readonly id = input<string>();

  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly s = this.a.sell;
  protected readonly t = this.a.horseForm;
  protected readonly roles = HORSE_ROLES;
  protected readonly breeds = BREEDS;
  protected readonly sexes = SEXES;
  protected readonly colors = COLORS;
  protected readonly heights = JUMP_HEIGHTS;
  protected readonly semen = SEMEN;
  protected readonly currencies = CURRENCIES;
  protected readonly languages = LANGUAGE_OPTIONS;
  protected readonly countries = countryOptions(this.i18n);
  protected readonly year = new Date().getFullYear();
  protected readonly toggle = toggle;
  protected readonly pedigree = [
    { key: "sire", label: this.m.listing.sire },
    { key: "dam", label: this.m.listing.dam },
    { key: "sireSire", label: this.m.listing.sireSire },
    { key: "damSire", label: this.m.listing.damSire },
    { key: "sireDam", label: this.m.listing.sireDam },
    { key: "damDam", label: this.m.listing.damDam },
    { key: "damLine", label: this.m.listing.damLine },
  ] as const;

  protected readonly draft = signal<Draft | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly horseId = computed(() => {
    const id = Number(this.id());
    return this.id() !== "new" && Number.isInteger(id) ? id : null;
  });

  constructor() {
    const seo = inject(Seo);
    effect(() =>
      seo.set({ title: this.horseId() === null ? this.t.new : this.t.edit, noindex: true }),
    );
    effect(() => {
      const id = this.horseId();
      if (id === null) this.draft.set(this.blank());
      else void this.load(id);
    });
  }

  private blank(): Draft {
    return {
      name: "",
      role: "sport",
      breed: null,
      studbook: null,
      sex: null,
      birthYear: null,
      heightCm: null,
      color: null,
      levelCm: null,
      sire: null,
      dam: null,
      damSire: null,
      sireSire: null,
      sireDam: null,
      damDam: null,
      damLine: null,
      studFee: null,
      studCurrency: this.i18n.preferences().currency,
      semen: [],
      description: "",
      language: this.i18n.locale,
      images: [],
      results: [],
      status: "draft",
    };
  }

  private async load(id: number): Promise<void> {
    try {
      const horse = await this.api.run((client) => client.account.horse({ params: { id } }));
      const { id: _id, slug: _slug, ...input } = horse;
      this.draft.set({
        ...input,
        studCurrency: input.studCurrency ?? this.i18n.preferences().currency,
        results: input.results.map((r) => ({ ...r })),
      });
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
  }

  protected addResult(d: Draft): void {
    d.results.push({
      date: new Date().toISOString().slice(0, 10),
      event: "",
      country: null,
      className: null,
      placing: null,
      score: null,
    });
  }

  protected async save(status: Status): Promise<void> {
    const d = this.draft();
    if (!d) return;
    if (!d.name.trim()) {
      this.error.set(this.m.account.errors.invalid);
      return;
    }
    const payload: HorseInput = {
      ...d,
      // Rows left empty are dropped.
      results: d.results.filter((r) => r.event.trim() && r.date),
      status,
    };
    this.busy.set(true);
    this.error.set(null);
    try {
      const id = this.horseId();
      await this.api.run((client) =>
        id === null
          ? client.account.createHorse({ payload })
          : client.account.updateHorse({ params: { id }, payload }),
      );
      await this.router.navigateByUrl(this.i18n.path("account"));
    } catch (error) {
      this.error.set(saveError(this.m, error));
    } finally {
      this.busy.set(false);
    }
  }
}
