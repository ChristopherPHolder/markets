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
import type { ListingInput, Status } from "../../../../shared/account";
import { CURRENCIES } from "../../../../shared/currency";
import type { Locale } from "../../../../shared/locales";
import {
  BREEDS,
  breedName,
  COLORS,
  CONDITIONS,
  JUMP_HEIGHTS,
  LICENCES,
  LIVING,
  SEXES,
  SUITABILITIES,
  TRAITS,
  VEHICLE_FEATURES,
  VEHICLE_TYPES,
} from "../../../../shared/vocabulary";
import { Api } from "../../core/api";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { PhotoPicker } from "../../ui/photo-picker";
import { countryOptions, LANGUAGE_OPTIONS, saveError, toggle } from "./shared";

type Draft = { -readonly [K in keyof ListingInput]: ListingInput[K] };
type Step =
  | "horse"
  | "level"
  | "pedigree"
  | "health"
  | "vehicle"
  | "capacity"
  | "price"
  | "photos"
  | "review";

const HORSE_STEPS: ReadonlyArray<Step> = [
  "horse",
  "level",
  "pedigree",
  "health",
  "price",
  "photos",
  "review",
];
const VEHICLE_STEPS: ReadonlyArray<Step> = ["vehicle", "capacity", "price", "photos", "review"];

const blank = (category: Draft["category"], language: Locale, currency: Draft["currency"]) =>
  ({
    category,
    title: "",
    description: "",
    language,
    price: null,
    currency,
    plusVat: false,
    country: "",
    region: null,
    city: null,
    horseName: null,
    breed: null,
    studbook: null,
    sex: null,
    birthYear: null,
    heightCm: null,
    color: null,
    levelCompetedCm: null,
    levelSchooledCm: null,
    sire: null,
    dam: null,
    damSire: null,
    sireSire: null,
    sireDam: null,
    damDam: null,
    damLine: null,
    breeder: null,
    traits: [],
    suitability: [],
    trial: null,
    xrays: null,
    vetCheck: null,
    vehicleType: category === "transport" ? "trailer" : null,
    make: null,
    builder: null,
    vehicleYear: null,
    mileageKm: null,
    horseCapacity: null,
    gvwKg: null,
    payloadKg: null,
    living: null,
    berths: null,
    features: [],
    condition: category === "transport" ? "used" : null,
    images: [],
    status: "draft",
  }) satisfies Draft;

/**
 * Sell a jumper or a vehicle, a step at a time, or edit a listing (`/account/listings/:id`).
 * The seller can save a draft at any step; only they see it until they publish.
 */
@Component({
  selector: "app-listing-form",
  imports: [FormsModule, RouterLink, Icon, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ heading() }}</h1>
        <p class="lead">{{ s.seller }}</p>
      </header>

      @if (notFound()) {
        <p class="error-text" role="alert">{{ s.notFound }}</p>
      } @else if (draft(); as d) {
        <ol class="steps" [attr.aria-label]="s.step(index() + 1, steps().length)">
          @for (key of steps(); track key; let i = $index) {
            <li>
              <button
                type="button"
                [attr.aria-current]="key === step() ? 'step' : null"
                (click)="go(i)"
              >
                <span class="n">{{ i + 1 }}</span> {{ s.steps[key] }}
              </button>
            </li>
          }
        </ol>

        <form class="form-card" (ngSubmit)="next()">
          <header>
            <p class="eyebrow">{{ s.step(index() + 1, steps().length) }}</p>
            <h2>{{ s.steps[step()] }}</h2>
          </header>

          @switch (step()) {
            @case ("horse") {
              <div class="form-grid">
                <label class="field wide">
                  <span>{{ s.horseName }}</span>
                  <input class="input" name="horseName" maxlength="80" [(ngModel)]="d.horseName" />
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
                  @if (d.heightCm) {
                    <small class="hint">{{ s.heightHint(i18n.height(d.heightCm)) }}</small>
                  }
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
              </div>
            }
            @case ("level") {
              <div class="form-grid">
                <label class="field">
                  <span>{{ s.levelCompeted }}</span>
                  <select class="select" name="levelCompeted" [(ngModel)]="d.levelCompetedCm">
                    <option [ngValue]="null">{{ s.notShown }}</option>
                    @for (h of heights; track h) {
                      <option [ngValue]="h">{{ i18n.jump(h) }}</option>
                    }
                  </select>
                </label>
                <label class="field">
                  <span>{{ s.levelSchooled }}</span>
                  <select class="select" name="levelSchooled" [(ngModel)]="d.levelSchooledCm">
                    <option [ngValue]="null">{{ m.common.any }}</option>
                    @for (h of heights; track h) {
                      <option [ngValue]="h">{{ i18n.jump(h) }}</option>
                    }
                  </select>
                </label>
                <fieldset class="field wide">
                  <legend>{{ s.traits }}</legend>
                  <div class="toggles">
                    @for (t of traits; track t) {
                      <button
                        type="button"
                        class="pill"
                        [class.on]="d.traits.includes(t)"
                        [attr.aria-pressed]="d.traits.includes(t)"
                        (click)="d.traits = toggle(d.traits, t)"
                      >
                        {{ m.traits[t] }}
                      </button>
                    }
                  </div>
                </fieldset>
                <fieldset class="field wide">
                  <legend>{{ s.suitability }}</legend>
                  <div class="toggles">
                    @for (x of suitabilities; track x) {
                      <button
                        type="button"
                        class="pill"
                        [class.on]="d.suitability.includes(x)"
                        [attr.aria-pressed]="d.suitability.includes(x)"
                        (click)="d.suitability = toggle(d.suitability, x)"
                      >
                        {{ m.suitabilities[x] }}
                      </button>
                    }
                  </div>
                </fieldset>
              </div>
            }
            @case ("pedigree") {
              <div class="form-grid">
                <label class="field">
                  <span>{{ m.listing.sire }}</span>
                  <input class="input" name="sire" maxlength="80" [(ngModel)]="d.sire" />
                </label>
                <label class="field">
                  <span>{{ m.listing.dam }}</span>
                  <input class="input" name="dam" maxlength="80" [(ngModel)]="d.dam" />
                </label>
                <label class="field">
                  <span>{{ m.listing.sireSire }}</span>
                  <input class="input" name="sireSire" maxlength="80" [(ngModel)]="d.sireSire" />
                </label>
                <label class="field">
                  <span>{{ m.listing.damSire }}</span>
                  <input class="input" name="damSire" maxlength="80" [(ngModel)]="d.damSire" />
                </label>
                <label class="field">
                  <span>{{ m.listing.sireDam }}</span>
                  <input class="input" name="sireDam" maxlength="80" [(ngModel)]="d.sireDam" />
                </label>
                <label class="field">
                  <span>{{ m.listing.damDam }}</span>
                  <input class="input" name="damDam" maxlength="80" [(ngModel)]="d.damDam" />
                </label>
                <label class="field">
                  <span>{{ m.listing.damLine }}</span>
                  <input
                    class="input"
                    name="damLine"
                    maxlength="80"
                    [placeholder]="s.damLineHint"
                    [(ngModel)]="d.damLine"
                  />
                </label>
                <label class="field">
                  <span>{{ m.listing.breeder }}</span>
                  <input class="input" name="breeder" maxlength="120" [(ngModel)]="d.breeder" />
                </label>
              </div>
            }
            @case ("health") {
              <div class="form-grid">
                @for (q of health; track q.key) {
                  <label class="field">
                    <span>{{ q.label }}</span>
                    <select
                      class="select"
                      [name]="q.key"
                      [attr.name]="q.key"
                      [(ngModel)]="d[q.key]"
                    >
                      <option [ngValue]="null">{{ s.notStated }}</option>
                      <option [ngValue]="true">{{ m.common.yes }}</option>
                      <option [ngValue]="false">{{ m.common.no }}</option>
                    </select>
                  </label>
                }
              </div>
            }
            @case ("vehicle") {
              <div class="choices" role="group" [attr.aria-label]="m.listing.vehicleType">
                @for (t of vehicleTypes; track t) {
                  <button
                    type="button"
                    class="choice"
                    [attr.aria-pressed]="d.vehicleType === t"
                    (click)="d.vehicleType = t"
                  >
                    <strong>{{ m.vehicleType[t] }}</strong>
                    <span>{{ s.licence(licences[t]) }}</span>
                  </button>
                }
              </div>
              <div class="form-grid">
                <label class="field">
                  <span>{{ m.listing.make }}</span>
                  <input class="input" name="make" maxlength="80" [(ngModel)]="d.make" />
                </label>
                <label class="field">
                  <span>{{ m.listing.builder }}</span>
                  <input class="input" name="builder" maxlength="80" [(ngModel)]="d.builder" />
                </label>
                <label class="field">
                  <span>{{ s.year }}</span>
                  <input
                    class="input"
                    type="number"
                    name="vehicleYear"
                    min="1950"
                    [max]="year + 1"
                    [(ngModel)]="d.vehicleYear"
                  />
                </label>
                <label class="field">
                  <span>{{ s.mileage }}</span>
                  <input
                    class="input"
                    type="number"
                    name="mileageKm"
                    min="0"
                    [(ngModel)]="d.mileageKm"
                  />
                </label>
                <label class="field">
                  <span>{{ m.listing.condition }}</span>
                  <select class="select" name="condition" [(ngModel)]="d.condition">
                    @for (c of conditions; track c) {
                      <option [ngValue]="c">{{ m.conditions[c] }}</option>
                    }
                  </select>
                </label>
              </div>
            }
            @case ("capacity") {
              <div class="form-grid">
                <label class="field">
                  <span>{{ m.listing.capacity }}</span>
                  <input
                    class="input"
                    type="number"
                    name="horseCapacity"
                    min="1"
                    max="30"
                    [(ngModel)]="d.horseCapacity"
                  />
                </label>
                <label class="field">
                  <span>{{ s.gvw }}</span>
                  <input class="input" type="number" name="gvwKg" min="0" [(ngModel)]="d.gvwKg" />
                </label>
                <label class="field">
                  <span>{{ s.payload }}</span>
                  <input
                    class="input"
                    type="number"
                    name="payloadKg"
                    min="0"
                    [(ngModel)]="d.payloadKg"
                  />
                </label>
                <label class="field">
                  <span>{{ m.listing.living }}</span>
                  <select class="select" name="living" [(ngModel)]="d.living">
                    <option [ngValue]="null">{{ s.notStated }}</option>
                    @for (l of living; track l) {
                      <option [ngValue]="l">{{ m.living[l] }}</option>
                    }
                  </select>
                </label>
                <label class="field">
                  <span>{{ m.listing.berths }}</span>
                  <input
                    class="input"
                    type="number"
                    name="berths"
                    min="0"
                    max="20"
                    [(ngModel)]="d.berths"
                  />
                </label>
                <p class="field licence">
                  <span>{{ m.listing.licence }}</span>
                  <strong>{{ d.vehicleType ? licences[d.vehicleType] : "–" }}</strong>
                </p>
                <fieldset class="field wide">
                  <legend>{{ m.listing.features }}</legend>
                  <div class="toggles">
                    @for (f of features; track f) {
                      <button
                        type="button"
                        class="pill"
                        [class.on]="d.features.includes(f)"
                        [attr.aria-pressed]="d.features.includes(f)"
                        (click)="d.features = toggle(d.features, f)"
                      >
                        {{ m.features[f] }}
                      </button>
                    }
                  </div>
                </fieldset>
              </div>
            }
            @case ("price") {
              <div class="form-grid">
                <label class="field">
                  <span>{{ s.price }}</span>
                  <input
                    class="input"
                    type="number"
                    name="price"
                    min="0"
                    [disabled]="onRequest()"
                    [(ngModel)]="d.price"
                  />
                </label>
                <label class="field">
                  <span>{{ s.currency }}</span>
                  <select class="select" name="currency" [(ngModel)]="d.currency">
                    @for (c of currencies; track c) {
                      <option [ngValue]="c">{{ c }}</option>
                    }
                  </select>
                </label>
                <div class="field wide checks">
                  <label class="check">
                    <input
                      type="checkbox"
                      name="onRequest"
                      [checked]="onRequest()"
                      (change)="onRequest.set(!onRequest())"
                    />
                    {{ s.onRequest }}
                  </label>
                  <label class="check">
                    <input type="checkbox" name="plusVat" [(ngModel)]="d.plusVat" />
                    {{ s.plusVat }}
                  </label>
                  <small class="hint">{{ s.plusVatHint }}</small>
                </div>
                <label class="field">
                  <span>{{ s.country }}</span>
                  <select class="select" name="country" required [(ngModel)]="d.country">
                    <option value="" disabled>{{ s.chooseCountry }}</option>
                    @for (c of countries; track c.code) {
                      <option [value]="c.code">{{ c.name }}</option>
                    }
                  </select>
                </label>
                <label class="field">
                  <span>{{ s.region }}</span>
                  <input class="input" name="region" maxlength="80" [(ngModel)]="d.region" />
                </label>
                <label class="field">
                  <span>{{ s.city }}</span>
                  <input class="input" name="city" maxlength="80" [(ngModel)]="d.city" />
                </label>
              </div>
            }
            @case ("photos") {
              <div class="form-grid">
                <label class="field wide">
                  <span>{{ s.listingTitle }}</span>
                  <input
                    class="input"
                    name="title"
                    required
                    maxlength="120"
                    [(ngModel)]="d.title"
                  />
                  <small class="hint">{{ s.titleHint }}</small>
                </label>
                <div class="field wide">
                  <span>{{ a.stable.look }}</span>
                  <app-photo-picker [(photos)]="d.images" />
                </div>
                <label class="field wide">
                  <span>{{ s.description }}</span>
                  <textarea
                    class="input"
                    name="description"
                    rows="8"
                    maxlength="8000"
                    [(ngModel)]="d.description"
                  ></textarea>
                  <small class="hint">{{ s.descriptionHint }}</small>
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
            }
            @case ("review") {
              <p class="hint">{{ s.reviewLead }}</p>
              <dl class="review">
                @for (row of review(); track row.label) {
                  <div>
                    <dt>{{ row.label }}</dt>
                    <dd>{{ row.value }}</dd>
                  </div>
                }
              </dl>
            }
          }

          @if (error()) {
            <p class="error-text" role="alert">{{ error() }}</p>
          }

          <div class="form-actions">
            <div>
              @if (index() > 0) {
                <button class="btn btn-light" type="button" (click)="go(index() - 1)">
                  <app-icon name="arrow-left" [size]="16" /> {{ a.actions.back }}
                </button>
              }
              <button
                class="btn btn-outline"
                type="button"
                [disabled]="busy()"
                (click)="save('draft')"
              >
                {{ busy() ? a.actions.saving : a.actions.saveDraft }}
              </button>
            </div>
            @if (step() === "review") {
              <button
                class="btn btn-primary"
                type="button"
                [disabled]="busy()"
                (click)="save('published')"
              >
                {{ busy() ? a.actions.saving : s.publish }}
              </button>
            } @else {
              <button class="btn btn-dark" type="submit">
                {{ a.actions.next }} <app-icon name="arrow-right" [size]="16" />
              </button>
            }
          </div>
        </form>
      } @else {
        <div class="skeleton" style="height: 420px"></div>
      }
    </div>
  `,
  styles: `
    .review {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
      gap: 14px 24px;
      margin: 0;
    }
    .review div {
      display: grid;
      gap: 2px;
      padding-block-end: 10px;
      border-block-end: 1px solid var(--line);
    }
    dt {
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .checks {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 22px;
    }
    .checks .hint {
      flex-basis: 100%;
    }
    .licence {
      margin: 0;
      align-content: start;
    }
    .licence strong {
      min-height: 46px;
      display: flex;
      align-items: center;
      font-size: var(--text-lg);
    }
  `,
})
export class ListingForm {
  /** `horse` or `vehicle` for a new listing (from the route). */
  readonly kind = input<string>();
  /** The listing to edit (from the route). */
  readonly id = input<string>();

  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly s = this.a.sell;

  protected readonly breeds = BREEDS;
  protected readonly sexes = SEXES;
  protected readonly colors = COLORS;
  protected readonly heights = JUMP_HEIGHTS;
  protected readonly traits = TRAITS;
  protected readonly suitabilities = SUITABILITIES;
  protected readonly vehicleTypes = VEHICLE_TYPES;
  protected readonly licences = LICENCES;
  protected readonly living = LIVING;
  protected readonly features = VEHICLE_FEATURES;
  protected readonly conditions = CONDITIONS;
  protected readonly currencies = CURRENCIES;
  protected readonly languages = LANGUAGE_OPTIONS;
  protected readonly countries = countryOptions(this.i18n);
  protected readonly year = new Date().getFullYear();
  protected readonly toggle = toggle;
  protected readonly health = [
    { key: "trial", label: this.s.trial },
    { key: "xrays", label: this.s.xrays },
    { key: "vetCheck", label: this.s.vetCheck },
  ] as const;

  protected readonly draft = signal<Draft | null>(null);
  protected readonly onRequest = signal(false);
  protected readonly notFound = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly listingId = signal<number | null>(null);
  protected readonly category = computed(() => this.draft()?.category ?? "horses");
  protected readonly steps = computed(() =>
    this.category() === "transport" ? VEHICLE_STEPS : HORSE_STEPS,
  );
  protected readonly index = signal(0);
  protected readonly step = computed(() => this.steps()[this.index()] ?? "review");

  protected readonly heading = computed(() =>
    this.listingId() !== null
      ? this.s.editListing
      : this.category() === "transport"
        ? this.s.newVehicle
        : this.s.newJumper,
  );

  constructor() {
    const seo = inject(Seo);
    effect(() => seo.set({ title: this.heading(), noindex: true }));
    effect(() => {
      const id = Number(this.id());
      if (this.id() !== undefined && Number.isInteger(id)) {
        void this.load(id);
      } else {
        const category = this.kind() === "vehicle" ? "transport" : "horses";
        this.draft.set(blank(category, this.i18n.locale, this.i18n.preferences().currency));
        this.onRequest.set(false);
        this.listingId.set(null);
        this.index.set(0);
      }
    });
  }

  private async load(id: number): Promise<void> {
    try {
      const listing = await this.api.run((client) => client.account.listing({ params: { id } }));
      const { id: _id, slug: _slug, saleStatus: _sale, ...input } = listing;
      this.draft.set({ ...input, traits: [...input.traits] } as Draft);
      this.onRequest.set(listing.price === null);
      this.listingId.set(id);
      this.index.set(0);
    } catch {
      this.notFound.set(true);
    }
  }

  protected go(index: number): void {
    const d = this.draft();
    // On to the photos: suggest a title from what the seller has told us.
    if (d && !d.title.trim() && this.steps()[index] === "photos") {
      d.title =
        d.category === "transport"
          ? [d.make, d.vehicleType ? this.m.vehicleType[d.vehicleType] : null]
              .filter(Boolean)
              .join(", ")
          : d.horseName
            ? this.s.titleSuggestion(d.horseName.trim(), d.sire?.trim() ?? "")
            : "";
    }
    this.error.set(null);
    this.index.set(Math.max(0, Math.min(index, this.steps().length - 1)));
    globalThis.scrollTo?.({ top: 0 });
  }

  protected next(): void {
    this.go(this.index() + 1);
  }

  /** What the seller is about to publish, in a few lines. */
  protected review(): ReadonlyArray<{ label: string; value: string }> {
    const d = this.draft();
    if (!d) return [];
    const price =
      this.onRequest() || d.price === null
        ? this.m.common.priceOnRequest
        : `${this.i18n.price(d.price, d.currency)}${d.plusVat ? ` ${this.m.common.plusVat}` : ""}`;
    const rows: Array<{ label: string; value: string | null | undefined | false | 0 }> = [
      { label: this.s.listingTitle, value: d.title },
      ...(d.category === "horses"
        ? [
            { label: this.s.horseName, value: d.horseName },
            { label: this.s.breed, value: d.breed && breedName(d.breed) },
            { label: this.m.listing.sex, value: d.sex && this.m.sexes[d.sex] },
            { label: this.s.birthYear, value: d.birthYear && String(d.birthYear) },
            { label: this.m.listing.height, value: d.heightCm && this.i18n.height(d.heightCm) },
            {
              label: this.m.listing.competed,
              value: d.levelCompetedCm && this.i18n.jump(d.levelCompetedCm),
            },
            {
              label: this.m.listing.pedigree,
              value: [d.sire, d.damSire].filter(Boolean).join(" × "),
            },
          ]
        : [
            {
              label: this.m.listing.vehicleType,
              value: d.vehicleType && this.m.vehicleType[d.vehicleType],
            },
            { label: this.m.listing.make, value: d.make },
            { label: this.s.year, value: d.vehicleYear && String(d.vehicleYear) },
            { label: this.m.listing.capacity, value: d.horseCapacity && String(d.horseCapacity) },
          ]),
      { label: this.s.price, value: price },
      { label: this.s.country, value: d.country && this.i18n.country(d.country) },
      { label: this.a.stable.look, value: this.m.common.photos(d.images.length) },
    ];
    return rows.filter((r): r is { label: string; value: string } => Boolean(r.value));
  }

  protected async save(status: Status): Promise<void> {
    const d = this.draft();
    if (!d) return;
    if (!d.title.trim() || !d.country) {
      this.error.set(this.s.missing);
      if (!d.country) this.index.set(this.steps().indexOf("price"));
      else this.index.set(this.steps().indexOf("photos"));
      return;
    }
    const payload: ListingInput = {
      ...d,
      title: d.title.trim(),
      price: this.onRequest() ? null : d.price,
      status,
    };
    this.busy.set(true);
    this.error.set(null);
    try {
      const id = this.listingId();
      await this.api.run((client) =>
        id === null
          ? client.account.createListing({ payload })
          : client.account.updateListing({ params: { id }, payload }),
      );
      await this.router.navigateByUrl(this.i18n.path("account"));
    } catch (error) {
      this.error.set(saveError(this.m, error));
    } finally {
      this.busy.set(false);
    }
  }
}
