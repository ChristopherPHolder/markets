import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { FacetOption, ListingQuery, ListingSort } from "../../../shared/domain";
import { categoryLabel, LISTING_TYPE_LABELS } from "../../../shared/labels";
import { landingPage } from "../../../shared/landing-pages";
import { apiResource } from "../core/api-resource";
import { formatNumber } from "../core/format";
import { injectResponseStatus } from "../core/response-status";
import { paramsFromQuery, queryFromParams, SECTION_FILTERS } from "../core/search-params";
import { lockScrollWhile } from "../core/scroll-lock";
import { Seo } from "../core/seo";
import { Breadcrumbs, type Crumb } from "../ui/breadcrumbs";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { Pagination } from "../ui/pagination";

const SORTS: ReadonlyArray<{ value: ListingSort; label: string }> = [
  { value: "relevant", label: "Lo más relevante" },
  { value: "newest", label: "Lo más reciente" },
  { value: "price-asc", label: "Precio: menor a mayor" },
  { value: "price-desc", label: "Precio: mayor a menor" },
  { value: "year-desc", label: "Año: más nuevo" },
];

const PLURAL: Readonly<Record<string, string>> = {
  lancha: "Lanchas",
  yate: "Yates",
  velero: "Veleros",
  "moto-acuatica": "Motos Acuáticas",
  menores: "Embarcaciones menores",
  motor: "Motores",
  "articulo-marino": "Artículos Marinos",
};

type Draft = Pick<
  ListingQuery,
  | "q"
  | "priceMin"
  | "priceMax"
  | "yearMin"
  | "yearMax"
  | "lengthMin"
  | "lengthMax"
  | "hpMin"
  | "hpMax"
  | "hoursMin"
  | "hoursMax"
>;

@Component({
  selector: "app-search",
  imports: [RouterLink, FormsModule, Breadcrumbs, Icon, ListingCard, Pagination],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "(document:keydown.escape)": "filtersOpen.set(false)" },
  template: `
    <div class="page-band">
      <div class="container">
        <app-breadcrumbs [items]="crumbs()" />
      </div>
    </div>

    <div class="container layout">
      <aside class="filters" [class.open]="filtersOpen()" aria-label="Filtros">
        <div class="filters-head">
          <h2>Filtros</h2>
          <button
            type="button"
            class="close"
            aria-label="Cerrar filtros"
            (click)="filtersOpen.set(false)"
          >
            <app-icon name="x" />
          </button>
        </div>

        <form (ngSubmit)="applyDraft()">
          <div class="field">
            <label for="f-q">Buscar</label>
            <input
              id="f-q"
              class="input"
              name="q"
              placeholder="Marca, modelo, palabra…"
              [(ngModel)]="draft().q"
            />
          </div>

          @if (!fixed().type) {
            <div class="field">
              <label for="f-type">Tipo de Anuncio</label>
              <select
                id="f-type"
                class="select"
                [ngModel]="query().type ?? ''"
                name="type"
                (ngModelChange)="set('type', $event)"
              >
                <option value="">Todos</option>
                @for (o of facets.data()?.types ?? []; track o.value) {
                  <option [value]="o.value">{{ o.label }} ({{ o.count }})</option>
                }
              </select>
            </div>
          }

          @for (f of selectFilters(); track f.key) {
            <div class="field">
              <label [for]="'f-' + f.key">{{ f.label }}</label>
              <select
                [id]="'f-' + f.key"
                class="select"
                [name]="f.key"
                [ngModel]="query()[f.key] ?? ''"
                (ngModelChange)="set(f.key, $event)"
              >
                <option value="">{{ f.label }}</option>
                @for (o of f.options; track o.value) {
                  <option [value]="o.value">{{ o.label }} ({{ o.count }})</option>
                }
              </select>
            </div>
          }

          <fieldset class="field">
            <legend>Condición</legend>
            <div class="segmented">
              @for (c of conditions; track c.value) {
                <button
                  type="button"
                  [class.active]="(query().condition ?? '') === c.value"
                  (click)="set('condition', c.value)"
                >
                  {{ c.label }}
                </button>
              }
            </div>
          </fieldset>

          <fieldset class="field">
            <legend>Tipo de oferta</legend>
            <div class="segmented">
              @for (o of saleStatuses; track o.value) {
                <button
                  type="button"
                  [class.active]="(query().saleStatus ?? '') === o.value"
                  (click)="set('saleStatus', o.value)"
                >
                  {{ o.label }}
                </button>
              }
            </div>
          </fieldset>

          <div class="field">
            <label for="f-currency">Tipo de divisa</label>
            <select
              id="f-currency"
              class="select"
              name="currency"
              [ngModel]="query().currency ?? ''"
              (ngModelChange)="set('currency', $event)"
            >
              <option value="">Cualquiera</option>
              <option value="MXN">MXN</option>
              <option value="USD">USD</option>
            </select>
          </div>

          @for (r of ranges(); track r.label) {
            <fieldset class="field">
              <legend>{{ r.label }}</legend>
              <div class="range">
                <input
                  class="input"
                  type="number"
                  inputmode="numeric"
                  [name]="r.min"
                  placeholder="Desde"
                  [(ngModel)]="draft()[r.min]"
                  [attr.aria-label]="r.label + ' desde'"
                />
                <input
                  class="input"
                  type="number"
                  inputmode="numeric"
                  [name]="r.max"
                  placeholder="Hasta"
                  [(ngModel)]="draft()[r.max]"
                  [attr.aria-label]="r.label + ' hasta'"
                />
              </div>
            </fieldset>
          }

          <button type="submit" class="btn btn-primary btn-block">
            <app-icon name="search" [size]="16" /> Buscar
          </button>
          @if (activeFilters() > 0) {
            <a class="btn btn-outline btn-block" [routerLink]="[]" [queryParams]="{}"
              >Limpiar filtros</a
            >
          }
        </form>
      </aside>

      <section class="results">
        <div class="toolbar">
          <button
            type="button"
            class="btn btn-outline filters-toggle"
            (click)="filtersOpen.set(true)"
          >
            <app-icon name="filter" [size]="16" /> Filtros
            @if (activeFilters() > 0) {
              <span class="badge">{{ activeFilters() }}</span>
            }
          </button>
          <label for="sort">Ver por:</label>
          <select
            id="sort"
            class="select sort"
            [ngModel]="query().sort ?? 'relevant'"
            (ngModelChange)="set('sort', $event === 'relevant' ? '' : $event)"
          >
            @for (s of sorts; track s.value) {
              <option [value]="s.value">{{ s.label }}</option>
            }
          </select>
          <div class="views">
            <a
              class="view"
              [class.active]="view() === 'card'"
              [routerLink]="[]"
              [queryParams]="{ vista: null }"
              queryParamsHandling="merge"
              aria-label="Ver como tarjetas"
            >
              <app-icon name="grid" />
            </a>
            <a
              class="view"
              [class.active]="view() === 'list'"
              [routerLink]="[]"
              [queryParams]="{ vista: 'lista' }"
              queryParamsHandling="merge"
              aria-label="Ver como lista"
            >
              <app-icon name="list" />
            </a>
          </div>
        </div>

        @if (landingPage(); as lp) {
          <header class="landing">
            <span class="eyebrow">{{ lp.eyebrow }}</span>
            <h1>{{ lp.title }} <small>{{ total() }} resultados</small></h1>
            <p>{{ lp.description }}</p>
          </header>
        } @else {
          <h1>{{ total() }} Resultados <small>{{ heading() }}</small></h1>
        }

        @if (results.error()) {
          <p class="empty">No pudimos cargar los resultados. Intenta de nuevo.</p>
        } @else if (results.data(); as page) {
          @if (page.items.length === 0) {
            <div class="empty">
              <app-icon name="search" [size]="40" />
              <p>No encontramos publicaciones con esos filtros.</p>
              <a class="btn btn-primary" [routerLink]="[]" [queryParams]="{}"
                >Iniciar una nueva búsqueda</a
              >
            </div>
          } @else {
            <div class="grid" [class.list]="view() === 'list'">
              @for (l of page.items; track l.id; let i = $index) {
                <app-listing-card
                  [listing]="l"
                  [layout]="view() === 'list' ? 'row' : 'card'"
                  [eager]="i < 3"
                />
              }
            </div>
            <app-pagination [page]="page.page" [pages]="page.pages" />
          }
        } @else {
          <div class="grid">
            @for (i of [0, 1, 2, 3, 4, 5]; track i) {
              <div class="skeleton card-skeleton"></div>
            }
          </div>
        }
      </section>
    </div>
    @if (filtersOpen()) {
      <div class="scrim" (click)="filtersOpen.set(false)"></div>
    }
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: 290px 1fr;
      gap: 32px;
      padding-block: 40px 72px;
      align-items: start;
    }
    .filters {
      position: sticky;
      top: 88px;
      max-height: calc(100vh - 100px);
      overflow-y: auto;
      padding: 22px;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: var(--radius);
    }
    .filters form {
      display: grid;
      gap: 16px;
    }
    .filters-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .filters-head h2 {
      font-size: 1.05rem;
      color: var(--navy);
    }
    .close {
      display: none;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      margin: -12px -12px -12px 0;
      background: none;
      border: 0;
      color: var(--navy);
      cursor: pointer;
    }
    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 6px;
      padding: 0;
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--navy);
    }
    .range {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .segmented {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      overflow: hidden;
    }
    .segmented button {
      min-height: 40px;
      background: #fff;
      border: 0;
      border-left: 1px solid var(--line);
      cursor: pointer;
      font-size: 0.85rem;
    }
    .segmented button:first-child {
      border-left: 0;
    }
    .segmented button.active {
      background: var(--blue);
      color: #fff;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-bottom: 18px;
    }
    .toolbar label {
      font-weight: 500;
      color: var(--navy);
    }
    .sort {
      width: auto;
      min-width: 220px;
    }
    .views {
      display: flex;
      gap: 8px;
    }
    .view {
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      background: #fff;
      color: var(--navy);
    }
    .view.active {
      background: var(--yellow);
      border-color: var(--yellow);
    }
    .filters-toggle {
      display: none;
    }
    .badge {
      display: grid;
      place-items: center;
      min-width: 20px;
      height: 20px;
      border-radius: 10px;
      background: var(--blue);
      color: #fff;
      font-size: 0.75rem;
    }
    h1 {
      margin-bottom: 20px;
      color: var(--navy);
      font-size: 1.4rem;
    }
    .landing {
      margin-bottom: 20px;
    }
    .landing h1 {
      margin: 6px 0 8px;
    }
    .landing p {
      color: var(--muted);
    }
    h1 small {
      margin-left: 8px;
      color: var(--blue);
      font-size: 0.95rem;
      font-weight: 500;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .grid.list {
      grid-template-columns: 1fr;
    }
    .card-skeleton {
      aspect-ratio: 3 / 4;
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 56px 16px;
      background: #fff;
      border: 1px dashed var(--line);
      border-radius: var(--radius);
      color: var(--muted);
      text-align: center;
    }
    .scrim {
      display: none;
    }
    @media (max-width: 1100px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 900px) {
      .layout {
        grid-template-columns: 1fr;
      }
      .filters {
        position: fixed;
        inset: 0 auto 0 0;
        z-index: 60;
        width: min(340px, 90vw);
        max-height: none;
        overscroll-behavior: contain;
        padding-bottom: calc(22px + env(safe-area-inset-bottom));
        border-radius: 0;
        transform: translateX(-100%);
        /* Hidden once slid out, so its fields can't be reached with Tab. */
        visibility: hidden;
        transition:
          transform 0.2s,
          visibility 0s 0.2s;
      }
      .filters.open {
        transform: none;
        visibility: visible;
        transition: transform 0.2s;
      }
      .close,
      .filters-toggle {
        display: inline-flex;
      }
      .scrim {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 55;
        background: rgb(0 0 0 / 40%);
      }
      .sort {
        min-width: 0;
        flex: 1;
      }
    }
    @media (max-width: 560px) {
      .grid {
        grid-template-columns: 1fr;
      }
      .toolbar label {
        display: none;
      }
    }
  `,
})
export class Search {
  /** Section from `/clasificados/:section` (embarcaciones-venta, motores, articulos-marinos). */
  readonly section = input<string>();
  /** Route data on SEO landing pages (`/yates-en-venta`, ...): see `shared/landing-pages.ts`. */
  readonly landing = input<string>();

  private readonly router = inject(Router);
  private readonly seo = inject(Seo);
  private readonly setStatus = injectResponseStatus();
  private readonly params = toSignal(inject(ActivatedRoute).queryParams, { requireSync: true });

  protected readonly sorts = SORTS;
  protected readonly conditions = [
    { value: "", label: "Todas" },
    { value: "nuevo", label: "Nuevo" },
    { value: "usado", label: "Usado" },
  ] as const;
  protected readonly saleStatuses = [
    { value: "", label: "Todas" },
    { value: "en-venta", label: "En venta" },
    { value: "vendido", label: "Vendido" },
  ] as const;
  /** Min/max inputs; like the original, motors get power and hours instead of length. */
  protected readonly ranges = computed(() => {
    const type = this.query().type;
    const price = { label: "Precio", min: "priceMin", max: "priceMax" } as const;
    const year = { label: "Año", min: "yearMin", max: "yearMax" } as const;
    if (type === "articulos-marinos") return [price];
    if (type === "motores") {
      return [
        price,
        year,
        { label: "Potencia (HP)", min: "hpMin", max: "hpMax" } as const,
        { label: "Horas", min: "hoursMin", max: "hoursMax" } as const,
      ];
    }
    return [price, year, { label: "Eslora (ft)", min: "lengthMin", max: "lengthMax" } as const];
  });
  protected readonly filtersOpen = signal(false);

  protected readonly validSection = computed(() => {
    const s = this.section();
    return s === undefined || s in SECTION_FILTERS;
  });

  protected readonly landingPage = computed(() => landingPage(this.landing()));

  /** Filters set by the path (a section or a landing page) rather than the query string. */
  protected readonly fixed = computed<Partial<ListingQuery>>(() => ({
    ...SECTION_FILTERS[this.section() ?? ""],
    ...this.landingPage()?.filters,
  }));

  /** The effective query: URL filters plus the path's fixed filters. */
  protected readonly query = computed<ListingQuery>(() => ({
    ...queryFromParams(this.params()),
    ...this.fixed(),
  }));

  protected readonly view = computed(() => (this.params()["vista"] === "lista" ? "list" : "card"));

  /** Text and number inputs are edited locally and applied on submit. */
  protected readonly draft = linkedSignal<Draft>(() => {
    const q = this.query();
    return {
      q: q.q,
      priceMin: q.priceMin,
      priceMax: q.priceMax,
      yearMin: q.yearMin,
      yearMax: q.yearMax,
      lengthMin: q.lengthMin,
      lengthMax: q.lengthMax,
      hpMin: q.hpMin,
      hpMax: q.hpMax,
      hoursMin: q.hoursMin,
      hoursMax: q.hoursMax,
    };
  });

  protected readonly facets = apiResource({
    params: () => ({}),
    load: (client) => client.listings.facets(),
  });

  protected readonly results = apiResource({
    params: () => (this.validSection() ? this.query() : undefined),
    load: (client, query) => client.listings.search({ query }),
  });

  protected readonly total = computed(() => formatNumber(this.results.data()?.total ?? 0));

  protected readonly selectFilters = computed(() => {
    const f = this.facets.data();
    const type = this.query().type;
    const filters: Array<{
      key: "category" | "brand" | "boatType" | "state" | "motorType" | "articleCategory";
      label: string;
      options: ReadonlyArray<FacetOption>;
    }> = [];
    if (!type || type === "embarcaciones-venta") {
      filters.push({
        key: "category",
        label: "Categoria",
        options: (f?.categories ?? []).filter(
          (o) => !["motor", "articulo-marino"].includes(o.value),
        ),
      });
      filters.push({ key: "brand", label: "Marca Embarcacion", options: f?.brands ?? [] });
      filters.push({ key: "boatType", label: "Tipo de Embarcacion", options: f?.boatTypes ?? [] });
    } else if (type === "motores") {
      filters.push({ key: "motorType", label: "Tipo (Motor)", options: f?.motorTypes ?? [] });
      filters.push({ key: "brand", label: "Marca", options: f?.brands ?? [] });
    } else {
      filters.push({
        key: "articleCategory",
        label: "Categoría (Artículos Marinos)",
        options: f?.articleCategories ?? [],
      });
    }
    filters.push({ key: "state", label: "Ubicación", options: f?.states ?? [] });
    return filters;
  });

  protected readonly activeFilters = computed(() => {
    const { sort: _sort, page: _page, perPage: _perPage, ...rest } = this.query();
    const fixed = this.fixed() as Record<string, unknown>;
    return Object.keys(rest).filter((key) => !(key in fixed)).length;
  });

  protected readonly heading = computed(() => {
    const q = this.query();
    if (q.category) return `${PLURAL[q.category] ?? categoryLabel(q.category)} en venta`;
    if (q.type) return LISTING_TYPE_LABELS[q.type];
    return "Venta Embarcaciones";
  });

  protected readonly crumbs = computed<Crumb[]>(() => {
    const q = this.query();
    const crumbs: Crumb[] = [{ label: "Resultados de Busqueda", path: "/clasificados" }];
    const lp = this.landingPage();
    if (lp) return [...crumbs, { label: lp.title }];
    if (q.type)
      crumbs.push({ label: LISTING_TYPE_LABELS[q.type], path: `/clasificados/${q.type}` });
    if (q.category) crumbs.push({ label: categoryLabel(q.category) });
    return crumbs;
  });

  constructor() {
    lockScrollWhile(this.filtersOpen);
    effect(() => {
      if (!this.validSection()) {
        this.setStatus(404);
        this.seo.set({ title: "Página no encontrada", noindex: true });
        return;
      }
      const q = this.query();
      const filtered = Object.keys(queryFromParams(this.params())).some((k) => k !== "page");
      const lp = this.landingPage();
      if (lp) {
        this.seo.set({
          title: lp.title,
          description: lp.description,
          path: `/${lp.slug}`,
          noindex: filtered,
        });
        return;
      }
      this.seo.set({
        title: this.heading() === "Venta Embarcaciones" ? "Resultados de Busqueda" : this.heading(),
        description: `${this.heading()} en México: ${this.results.data()?.total ?? ""} publicaciones de lanchas, yates, veleros, motores y artículos marinos.`,
        path: this.section() ? `/clasificados/${this.section()}` : "/clasificados",
        // Filter combinations are endless; let search engines index only the base pages.
        noindex: filtered && !(Object.keys(q).length === 1 && q.category),
      });
    });
  }

  protected set(key: keyof ListingQuery, value: string): void {
    this.navigate({ ...this.query(), [key]: value === "" ? undefined : value, page: undefined });
  }

  protected applyDraft(): void {
    this.filtersOpen.set(false);
    this.navigate({ ...this.query(), ...this.draft(), page: undefined });
  }

  private navigate(query: ListingQuery): void {
    const fixed = Object.entries(this.fixed()) as Array<[keyof ListingQuery, unknown]>;
    const keepsPath = fixed.every(([key, value]) => query[key] === value);
    // A path's fixed filters live in the path, not the query string. Changing one of them
    // leaves the section or landing page for the general search.
    const params = paramsFromQuery(
      keepsPath
        ? (Object.fromEntries(
            Object.entries(query).filter(([key]) => !fixed.some(([k]) => k === key)),
          ) as ListingQuery)
        : query,
    );
    if (this.params()["vista"]) params["vista"] = this.params()["vista"];
    void this.router.navigate(keepsPath ? [] : ["/clasificados"], { queryParams: params });
  }
}
