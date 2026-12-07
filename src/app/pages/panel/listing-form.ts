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
import type {
  Condition,
  Currency,
  EditableListing,
  ListingInput,
  ListingStatus,
  ListingType,
  SaleStatus,
} from "../../../../shared/domain";
import {
  CATEGORIES_BY_TYPE,
  categoryLabel,
  COMMON_EQUIPMENT,
  FUELS,
  MEXICAN_STATES,
} from "../../../../shared/labels";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { errorMessage } from "../../core/auth";
import { cardThumbnail, resizeImage } from "../../core/images";
import { Seo } from "../../core/seo";
import { Icon } from "../../ui/icon";

const MAX_PHOTOS = 30;

const TYPES: ReadonlyArray<{ value: ListingType; label: string; hint: string }> = [
  { value: "embarcaciones-venta", label: "Embarcación", hint: "Lanchas, yates, veleros…" },
  { value: "motores", label: "Motor", hint: "Fuera de borda, centrales…" },
  {
    value: "articulos-marinos",
    label: "Artículo marino",
    hint: "Equipo, electrónica, refacciones…",
  },
];

/** Form state. Numbers are kept as strings while typing and parsed on save. */
interface Draft {
  listingType: ListingType;
  category: string;
  title: string;
  askPrice: boolean;
  price: string;
  currency: Currency;
  condition: Condition | "";
  year: string;
  state: string;
  city: string;
  brand: string;
  model: string;
  boatType: string;
  lengthFt: string;
  fuel: string;
  engineBrand: string;
  engineHours: string;
  horsepower: string;
  description: string;
  equipment: string[];
  saleStatus: SaleStatus | "";
}

const emptyDraft = (): Draft => ({
  listingType: "embarcaciones-venta",
  category: "lancha",
  title: "",
  askPrice: false,
  price: "",
  currency: "MXN",
  condition: "usado",
  year: "",
  state: "",
  city: "",
  brand: "",
  model: "",
  boatType: "",
  lengthFt: "",
  fuel: "",
  engineBrand: "",
  engineHours: "",
  horsepower: "",
  description: "",
  equipment: [],
  saleStatus: "en-venta",
});

const fromListing = (l: EditableListing): Draft => ({
  listingType: l.listingType,
  category: l.category,
  title: l.title,
  askPrice: l.price === null,
  price: l.price === null ? "" : String(l.price),
  currency: l.currency ?? "MXN",
  condition: l.condition ?? "",
  year: l.year === null ? "" : String(l.year),
  state: l.state ?? "",
  city: l.city ?? "",
  brand: l.brand ?? "",
  model: l.model ?? "",
  boatType: l.boatType ?? "",
  lengthFt: l.lengthFt === null ? "" : String(l.lengthFt),
  fuel: l.fuel ?? "",
  engineBrand: l.engineBrand ?? "",
  engineHours: l.engineHours === null ? "" : String(l.engineHours),
  horsepower: l.horsepower ?? "",
  description: l.description,
  equipment: [...l.equipment],
  saleStatus: l.saleStatus ?? "",
});

const num = (value: string): number | null => {
  const n = Number(value.replace(/[,\s$]/g, ""));
  return value.trim() && Number.isFinite(n) ? n : null;
};

/** A photo in the form: already stored (`url`) and, if added in this session, its file. */
interface Photo {
  readonly id: string;
  readonly url: string | null;
  readonly file: File | null;
  readonly preview: string;
}

@Component({
  selector: "app-listing-form",
  imports: [FormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (id() && existing.error()) {
      <section class="box">
        <h1>Anuncio no encontrado</h1>
        <p>No existe o no es tuyo.</p>
        <a class="btn btn-primary" routerLink="/panel">Volver al panel</a>
      </section>
    } @else if (id() && !loaded()) {
      <div class="skeleton" style="height: 480px"></div>
    } @else {
      <form #form="ngForm" (ngSubmit)="save(form.valid, 'published')" novalidate>
        <section class="box">
          <h1>{{ id() ? "Editar anuncio" : "Publicar anuncio" }}</h1>
          <fieldset>
            <legend>¿Qué vas a anunciar?</legend>
            <div class="types">
              @for (t of types; track t.value) {
                <label class="type" [class.selected]="draft.listingType === t.value">
                  <input
                    type="radio"
                    name="listingType"
                    [value]="t.value"
                    [(ngModel)]="draft.listingType"
                    (ngModelChange)="typeChanged()"
                  />
                  <strong>{{ t.label }}</strong>
                  <span>{{ t.hint }}</span>
                </label>
              }
            </div>
          </fieldset>
          <div class="grid">
            <div class="field">
              <label for="lf-category">Categoría*</label>
              <select
                id="lf-category"
                class="select"
                name="category"
                required
                [(ngModel)]="draft.category"
              >
                @for (c of categories(); track c) {
                  <option [value]="c">{{ label(c) }}</option>
                }
              </select>
            </div>
            <div class="field span-2">
              <label for="lf-title">Título*</label>
              <input
                id="lf-title"
                class="input"
                name="title"
                required
                minlength="3"
                maxlength="140"
                placeholder="Ej. 2015 Sea Fox 23 Commander"
                [(ngModel)]="draft.title"
              />
            </div>
          </div>
        </section>

        <section class="box">
          <h2>Precio y ubicación</h2>
          <div class="grid">
            <div class="field">
              <label for="lf-price">Precio</label>
              <input
                id="lf-price"
                class="input"
                name="price"
                inputmode="decimal"
                placeholder="450000"
                [disabled]="draft.askPrice"
                [(ngModel)]="draft.price"
              />
            </div>
            <div class="field">
              <label for="lf-currency">Divisa</label>
              <select
                id="lf-currency"
                class="select"
                name="currency"
                [disabled]="draft.askPrice"
                [(ngModel)]="draft.currency"
              >
                <option value="MXN">MXN</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <label class="check self-end">
              <input type="checkbox" name="askPrice" [(ngModel)]="draft.askPrice" />
              Solicitar precio (no mostrarlo)
            </label>
            <div class="field">
              <label for="lf-condition">Condición</label>
              <select
                id="lf-condition"
                class="select"
                name="condition"
                [(ngModel)]="draft.condition"
              >
                <option value="usado">Usado</option>
                <option value="nuevo">Nuevo</option>
                <option value="">Sin especificar</option>
              </select>
            </div>
            <div class="field">
              <label for="lf-state">Estado</label>
              <select id="lf-state" class="select" name="state" [(ngModel)]="draft.state">
                <option value="">Selecciona…</option>
                @for (s of states; track s) {
                  <option [value]="s">{{ s }}</option>
                }
              </select>
            </div>
            <div class="field">
              <label for="lf-city">Ciudad</label>
              <input
                id="lf-city"
                class="input"
                name="city"
                maxlength="80"
                placeholder="Progreso"
                [(ngModel)]="draft.city"
              />
            </div>
          </div>
        </section>

        @if (draft.listingType !== "articulos-marinos") {
          <section class="box">
            <h2>Características</h2>
            <div class="grid">
              <div class="field">
                <label for="lf-year">Año</label>
                <input
                  id="lf-year"
                  class="input"
                  name="year"
                  inputmode="numeric"
                  placeholder="2015"
                  [(ngModel)]="draft.year"
                />
              </div>
              <div class="field">
                <label for="lf-brand">Marca</label>
                <input
                  id="lf-brand"
                  class="input"
                  name="brand"
                  maxlength="80"
                  list="lf-brands"
                  [(ngModel)]="draft.brand"
                />
                <datalist id="lf-brands">
                  @for (b of brands(); track b) {
                    <option [value]="b"></option>
                  }
                </datalist>
              </div>
              <div class="field">
                <label for="lf-model">Modelo</label>
                <input
                  id="lf-model"
                  class="input"
                  name="model"
                  maxlength="80"
                  [(ngModel)]="draft.model"
                />
              </div>
              @if (draft.listingType === "embarcaciones-venta") {
                <div class="field">
                  <label for="lf-boat-type">Tipo de embarcación</label>
                  <input
                    id="lf-boat-type"
                    class="input"
                    name="boatType"
                    maxlength="80"
                    list="lf-boat-types"
                    placeholder="Pesca deportiva"
                    [(ngModel)]="draft.boatType"
                  />
                  <datalist id="lf-boat-types">
                    @for (b of boatTypes(); track b) {
                      <option [value]="b"></option>
                    }
                  </datalist>
                </div>
                <div class="field">
                  <label for="lf-length">Eslora (pies)</label>
                  <input
                    id="lf-length"
                    class="input"
                    name="lengthFt"
                    inputmode="decimal"
                    placeholder="23"
                    [(ngModel)]="draft.lengthFt"
                  />
                </div>
              }
              <div class="field">
                <label for="lf-fuel">Combustible</label>
                <select id="lf-fuel" class="select" name="fuel" [(ngModel)]="draft.fuel">
                  <option value="">Sin especificar</option>
                  @for (f of fuels; track f) {
                    <option [value]="f">{{ f }}</option>
                  }
                </select>
              </div>
              <div class="field">
                <label for="lf-engine">Marca de motor</label>
                <input
                  id="lf-engine"
                  class="input"
                  name="engineBrand"
                  maxlength="80"
                  placeholder="Yamaha"
                  [(ngModel)]="draft.engineBrand"
                />
              </div>
              <div class="field">
                <label for="lf-hours">Horas de motor</label>
                <input
                  id="lf-hours"
                  class="input"
                  name="engineHours"
                  inputmode="numeric"
                  [(ngModel)]="draft.engineHours"
                />
              </div>
              <div class="field">
                <label for="lf-hp">Caballos de fuerza</label>
                <input
                  id="lf-hp"
                  class="input"
                  name="horsepower"
                  maxlength="80"
                  placeholder="200"
                  [(ngModel)]="draft.horsepower"
                />
              </div>
            </div>
          </section>
        }

        <section class="box">
          <h2>Descripción</h2>
          <div class="field">
            <label for="lf-description" class="sr-only">Descripción</label>
            <textarea
              id="lf-description"
              class="textarea"
              name="description"
              rows="8"
              maxlength="10000"
              placeholder="Cuenta el estado, el mantenimiento, lo que incluye…"
              [(ngModel)]="draft.description"
            ></textarea>
          </div>
        </section>

        @if (draft.listingType === "embarcaciones-venta") {
          <section class="box">
            <h2>Equipamiento</h2>
            <div class="equipment">
              @for (item of equipmentOptions(); track item) {
                <label class="check">
                  <input
                    type="checkbox"
                    [checked]="draft.equipment.includes(item)"
                    (change)="toggleEquipment(item)"
                  />
                  {{ item }}
                </label>
              }
            </div>
            <div class="add-equipment">
              <label for="lf-extra" class="sr-only">Otro equipo</label>
              <input
                id="lf-extra"
                class="input"
                name="extraEquipment"
                maxlength="80"
                placeholder="Agregar otro (ej. Radar)"
                [(ngModel)]="extraEquipment"
                (keydown.enter)="addEquipment(); $event.preventDefault()"
              />
              <button type="button" class="btn btn-outline" (click)="addEquipment()">
                Agregar
              </button>
            </div>
          </section>
        }

        <section class="box">
          <h2>Fotos</h2>
          <p class="hint">
            La primera foto es la portada. Hasta {{ maxPhotos }} fotos; las reducimos
            automáticamente antes de subirlas.
          </p>
          <label
            class="drop"
            [class.over]="dragOver()"
            (dragover)="$event.preventDefault(); dragOver.set(true)"
            (dragleave)="dragOver.set(false)"
            (drop)="onDrop($event)"
          >
            <app-icon name="upload" [size]="28" />
            <span><strong>Elige fotos</strong> o arrástralas aquí</span>
            <input
              type="file"
              accept="image/*"
              multiple
              class="sr-only"
              (change)="onFiles($event)"
            />
          </label>
          @if (photos().length) {
            <ul class="photos">
              @for (
                photo of photos();
                track photo.id;
                let i = $index, first = $first, last = $last
              ) {
                <li>
                  <img [src]="photo.preview" alt="" />
                  @if (first) {
                    <span class="cover">Portada</span>
                  }
                  <div class="photo-actions">
                    <button
                      type="button"
                      [disabled]="first"
                      aria-label="Mover a la izquierda"
                      (click)="move(i, -1)"
                    >
                      <app-icon name="chevron-left" [size]="14" />
                    </button>
                    <button
                      type="button"
                      [disabled]="last"
                      aria-label="Mover a la derecha"
                      (click)="move(i, 1)"
                    >
                      <app-icon name="chevron-right" [size]="14" />
                    </button>
                    <button type="button" aria-label="Quitar foto" (click)="removePhoto(i)">
                      <app-icon name="trash" [size]="14" />
                    </button>
                  </div>
                </li>
              }
            </ul>
          }
        </section>

        <section class="box">
          <h2>Estatus</h2>
          <div class="grid">
            <div class="field">
              <label for="lf-sale">Etiqueta</label>
              <select id="lf-sale" class="select" name="saleStatus" [(ngModel)]="draft.saleStatus">
                <option value="en-venta">En venta</option>
                <option value="vendido">Vendido</option>
                <option value="">Ninguna</option>
              </select>
            </div>
          </div>
          @if (error()) {
            <p class="form-error" role="alert">{{ error() }}</p>
          }
          @if (progress()) {
            <p class="progress" role="status">{{ progress() }}</p>
          }
          <div class="submit">
            <button class="btn btn-primary" [disabled]="busy()">
              {{ busy() ? "Guardando…" : id() ? "Guardar y publicar" : "Publicar anuncio" }}
            </button>
            <button
              type="button"
              class="btn btn-outline"
              [disabled]="busy()"
              (click)="save(form.valid, 'draft')"
            >
              Guardar como borrador
            </button>
            <a class="btn btn-ghost" routerLink="/panel">Cancelar</a>
          </div>
        </section>
      </form>
    }
  `,
  styles: `
    form,
    :host {
      display: grid;
      gap: 20px;
    }
    .box {
      padding: 24px;
      background: #fff;
      border-radius: var(--radius);
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    h1 {
      margin: 0 0 18px;
      font-size: 1.5rem;
    }
    h2 {
      margin: 0 0 16px;
      font-size: 1.125rem;
    }
    fieldset {
      margin: 0 0 18px;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 10px;
      font-weight: 600;
      color: var(--navy);
    }
    .types {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .type {
      position: relative;
      display: grid;
      gap: 2px;
      padding: 14px 16px;
      border: 2px solid var(--line);
      border-radius: var(--radius-sm);
      cursor: pointer;
    }
    .type input {
      position: absolute;
      opacity: 0;
    }
    .type:focus-within {
      outline: 2px solid var(--blue);
      outline-offset: 2px;
    }
    .type.selected {
      border-color: var(--blue);
      background: #f1f6ff;
    }
    .type strong {
      color: var(--navy);
    }
    .type span {
      font-size: 0.8125rem;
      color: var(--muted);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0 16px;
    }
    .span-2 {
      grid-column: span 2;
    }
    .self-end {
      align-self: center;
      margin-top: 12px;
    }
    .equipment {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px 16px;
    }
    .add-equipment {
      display: flex;
      gap: 12px;
      margin-top: 16px;
      max-width: 480px;
    }
    .hint {
      margin: -8px 0 14px;
      color: var(--muted);
      font-size: 0.875rem;
    }
    .drop {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 28px;
      border: 2px dashed var(--line);
      border-radius: var(--radius);
      color: var(--muted);
      text-align: center;
      cursor: pointer;
    }
    .drop strong {
      color: var(--blue);
    }
    .drop.over,
    .drop:hover,
    .drop:focus-within {
      border-color: var(--blue);
      background: #f6f9ff;
    }
    .photos {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }
    .photos li {
      position: relative;
      aspect-ratio: 3 / 2;
      border-radius: var(--radius-sm);
      overflow: hidden;
      background: var(--mist);
    }
    .photos img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .cover {
      position: absolute;
      top: 8px;
      left: 8px;
      padding: 2px 8px;
      border-radius: 3px;
      background: var(--yellow);
      color: var(--navy);
      font-size: 0.75rem;
      font-weight: 600;
    }
    .photo-actions {
      position: absolute;
      right: 6px;
      bottom: 6px;
      display: flex;
      gap: 4px;
    }
    .photo-actions button {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 50%;
      background: rgb(255 255 255 / 0.92);
      color: var(--navy);
      cursor: pointer;
    }
    .photo-actions button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .progress {
      color: var(--blue);
      font-weight: 500;
    }
    .submit {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 8px;
    }
    @media (max-width: 760px) {
      .types,
      .grid,
      .equipment {
        grid-template-columns: minmax(0, 1fr);
      }
      .span-2 {
        grid-column: auto;
      }
      .box {
        padding: 18px;
      }
    }
  `,
})
export class ListingForm {
  /** Listing id when editing (`/panel/edit/:id`). */
  readonly id = input<string | undefined>();

  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly seo = inject(Seo);

  protected readonly types = TYPES;
  protected readonly states = MEXICAN_STATES;
  protected readonly fuels = FUELS;
  protected readonly maxPhotos = MAX_PHOTOS;
  protected readonly label = categoryLabel;

  protected readonly existing = apiResource({
    params: () => (this.id() ? Number(this.id()) : undefined),
    load: (client, id) => client.panel.listing({ params: { id } }),
  });
  private readonly facets = apiResource({
    params: () => ({}),
    load: (client) => client.listings.facets(),
  });
  protected readonly brands = computed(() => this.facets.data()?.brands.map((o) => o.value) ?? []);
  protected readonly boatTypes = computed(
    () => this.facets.data()?.boatTypes.map((o) => o.value) ?? [],
  );

  protected draft: Draft = emptyDraft();
  protected extraEquipment = "";
  protected readonly loaded = signal(false);
  private readonly typeVersion = signal(0);
  protected readonly categories = computed(() => {
    this.typeVersion();
    return CATEGORIES_BY_TYPE[this.draft.listingType];
  });
  private readonly equipmentVersion = signal(0);
  protected readonly equipmentOptions = computed(() => {
    this.equipmentVersion();
    return [...new Set([...COMMON_EQUIPMENT, ...this.draft.equipment])];
  });

  protected readonly photos = signal<ReadonlyArray<Photo>>([]);
  private originalThumbnail: { cover: string; url: string } | null = null;
  protected readonly dragOver = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly progress = signal<string | null>(null);

  constructor() {
    effect(() => {
      const listing = this.existing.data();
      if (!listing) return;
      this.draft = fromListing(listing);
      this.photos.set(
        listing.images.map((url) => ({ id: crypto.randomUUID(), url, file: null, preview: url })),
      );
      this.originalThumbnail =
        listing.thumbnail && listing.images[0]
          ? { cover: listing.images[0], url: listing.thumbnail }
          : null;
      this.typeVersion.update((v) => v + 1);
      this.equipmentVersion.update((v) => v + 1);
      this.loaded.set(true);
    });
    effect(() => {
      this.seo.set({ title: this.id() ? "Editar anuncio" : "Publicar anuncio", noindex: true });
    });
  }

  protected typeChanged(): void {
    const options = CATEGORIES_BY_TYPE[this.draft.listingType];
    if (!options.includes(this.draft.category)) this.draft.category = options[0]!;
    this.typeVersion.update((v) => v + 1);
  }

  protected toggleEquipment(item: string): void {
    const list = this.draft.equipment;
    this.draft.equipment = list.includes(item) ? list.filter((e) => e !== item) : [...list, item];
  }

  protected addEquipment(): void {
    const item = this.extraEquipment.trim();
    if (item && !this.draft.equipment.includes(item)) {
      this.draft.equipment = [...this.draft.equipment, item];
      this.equipmentVersion.update((v) => v + 1);
    }
    this.extraEquipment = "";
  }

  protected onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles(input.files);
    input.value = "";
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    this.addFiles(event.dataTransfer?.files ?? null);
  }

  private addFiles(files: FileList | null): void {
    const images = [...(files ?? [])].filter((f) => f.type.startsWith("image/"));
    const room = MAX_PHOTOS - this.photos().length;
    if (images.length > room) this.error.set(`Puedes subir hasta ${MAX_PHOTOS} fotos.`);
    const added = images.slice(0, Math.max(0, room)).map((file) => ({
      id: crypto.randomUUID(),
      url: null,
      file,
      preview: URL.createObjectURL(file),
    }));
    this.photos.update((list) => [...list, ...added]);
  }

  protected move(index: number, delta: number): void {
    this.photos.update((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item!);
      return next;
    });
  }

  protected removePhoto(index: number): void {
    this.photos.update((list) => list.filter((_, i) => i !== index));
  }

  protected async save(valid: boolean | null, status: ListingStatus): Promise<void> {
    if (!valid || this.draft.title.trim().length < 3) {
      this.error.set("Escribe un título de al menos 3 caracteres y elige una categoría.");
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const images = await this.uploadPhotos();
      const thumbnail = await this.thumbnailFor(images);
      const payload = this.payload(images, thumbnail, status);
      const id = this.id();
      const saved = await this.api.run((client) =>
        id
          ? client.panel.update({ params: { id: Number(id) }, payload })
          : client.panel.create({ payload }),
      );
      await this.router.navigate(["/panel"], { queryParams: { guardado: saved.slug } });
    } catch (error) {
      this.error.set(
        errorMessage(
          error,
          "No pudimos guardar el anuncio. Revisa los datos e inténtalo de nuevo.",
        ),
      );
    } finally {
      this.busy.set(false);
      this.progress.set(null);
    }
  }

  /** Uploads new photos (resized) and returns every photo's URL in order. */
  private async uploadPhotos(): Promise<string[]> {
    const list = this.photos();
    const pending = list.filter((p) => !p.url).length;
    let done = 0;
    const urls: string[] = [];
    const updated: Photo[] = [];
    for (const photo of list) {
      if (photo.url) {
        urls.push(photo.url);
        updated.push(photo);
        continue;
      }
      this.progress.set(`Subiendo fotos… ${++done} de ${pending}`);
      const bytes = await resizeImage(photo.file!);
      const { url } = await this.api.run((client) => client.panel.upload({ payload: bytes }));
      urls.push(url);
      updated.push({ ...photo, url });
    }
    // Remember the uploads so a failed save doesn't upload them again.
    this.photos.set(updated);
    return urls;
  }

  /** Card thumbnail: kept if the cover didn't change, made from the file if it's new. */
  private async thumbnailFor(images: string[]): Promise<string | null> {
    const cover = this.photos()[0];
    if (!cover || !images[0]) return null;
    if (this.originalThumbnail?.cover === images[0]) return this.originalThumbnail.url;
    // New photos use the file; stored uploads are fetched back (same origin, so no CORS issue).
    const source =
      cover.file ??
      (images[0].startsWith("/media/") ? await fetch(images[0]).then((r) => r.blob()) : null);
    if (!source) return null;
    this.progress.set("Preparando portada…");
    const bytes = await cardThumbnail(source);
    const { url } = await this.api.run((client) => client.panel.upload({ payload: bytes }));
    this.originalThumbnail = { cover: images[0], url };
    return url;
  }

  private payload(images: string[], thumbnail: string | null, status: ListingStatus): ListingInput {
    const d = this.draft;
    const boat = d.listingType === "embarcaciones-venta";
    const specs = d.listingType !== "articulos-marinos";
    const year = num(d.year);
    return {
      title: d.title.trim(),
      description: d.description,
      listingType: d.listingType,
      category: d.category,
      price: d.askPrice ? null : num(d.price),
      currency: d.askPrice ? null : d.currency,
      condition: d.condition || null,
      brand: specs ? d.brand || null : null,
      model: specs ? d.model || null : null,
      boatType: boat ? d.boatType || null : null,
      state: d.state || null,
      city: d.city || null,
      year: specs && year !== null ? Math.round(year) : null,
      lengthFt: boat ? num(d.lengthFt) : null,
      fuel: specs ? d.fuel || null : null,
      engineBrand: specs ? d.engineBrand || null : null,
      engineHours: specs ? num(d.engineHours) : null,
      horsepower: specs ? d.horsepower || null : null,
      equipment: boat ? d.equipment : [],
      images,
      thumbnail,
      status,
      saleStatus: d.saleStatus || null,
    };
  }
}
