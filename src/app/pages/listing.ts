import { isPlatformBrowser } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  PLATFORM_ID,
  signal,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import type { Listing, ListingQuery } from "../../../shared/domain";
import {
  ACCOUNT_TYPE_LABELS,
  categoryLabel,
  EXTRA_LABELS,
  LISTING_TYPE_LABELS,
} from "../../../shared/labels";
import { Api, API_ORIGIN } from "../core/api";
import { apiResource } from "../core/api-resource";
import { formatNumber, PricePipe, TimeAgoPipe } from "../core/format";
import { injectResponseStatus } from "../core/response-status";
import { paramsFromQuery } from "../core/search-params";
import { Seo } from "../core/seo";
import { Breadcrumbs, type Crumb } from "../ui/breadcrumbs";
import { ContactSeller } from "../ui/contact-seller";
import { Gallery } from "../ui/gallery";
import { Icon, type IconName } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";
import { ListingToggles } from "../ui/listing-toggles";

interface Spec {
  readonly icon?: IconName;
  readonly text: string;
}

const isNotFound = (error: unknown) =>
  typeof error === "object" && error !== null && "_tag" in error && error._tag === "NotFound";

const crumb = (label: string, query: ListingQuery): Crumb => ({
  label,
  path: "/clasificados",
  query: paramsFromQuery(query),
});

@Component({
  selector: "app-listing",
  imports: [
    RouterLink,
    Breadcrumbs,
    Gallery,
    Icon,
    ListingCard,
    ContactSeller,
    ListingToggles,
    PricePipe,
    TimeAgoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-band">
      <div class="container">
        <app-breadcrumbs [items]="crumbs()" />
      </div>
    </div>

    @if (missing()) {
      <section class="container missing">
        <h1>Publicación no encontrada</h1>
        <p>Es posible que el anuncio haya sido vendido o eliminado.</p>
        <a class="btn btn-primary" routerLink="/clasificados">Ver todas las publicaciones</a>
      </section>
    } @else if (data(); as l) {
      <div class="container layout">
        <article class="main">
          <app-gallery [images]="l.images" [alt]="l.title" />

          <header class="title-band">
            <h1>{{ l.title }}</h1>
            @if (l.saleStatus === "vendido") {
              <span class="sold">Vendido</span>
            }
          </header>
          <div class="meta">
            <span><app-icon name="user" [size]="16" /> {{ accountType() }}</span>
            <span><app-icon name="eye" [size]="16" /> {{ views() }} Vistas</span>
          </div>

          <div class="price-box">
            <p class="price" [class.ask]="l.price === null">{{ l.price | price }}</p>
            <ul class="tags">
              @if (l.currency) {
                <li class="tag outline">Tipo de divisa: ({{ l.currency }})</li>
              }
              <li class="tag">{{ category() }}</li>
              @if (l.state) {
                <li class="tag">{{ l.state }}</li>
              }
              @if (l.city) {
                <li class="tag">Ubicación detallada: {{ l.city }}</li>
              }
            </ul>
          </div>

          @if (specs().length) {
            <section class="block">
              <h2>Características</h2>
              <ul class="specs">
                @for (spec of specs(); track spec.text) {
                  <li>
                    @if (spec.icon) {
                      <app-icon [name]="spec.icon" [size]="14" />
                    }
                    {{ spec.text }}
                  </li>
                }
              </ul>
            </section>
          }

          @if (l.description) {
            <section class="block">
              <h2>Descripción</h2>
              <div class="description">{{ l.description }}</div>
            </section>
          }

          @if (l.equipment.length) {
            <section class="block">
              <h2>Equipamiento</h2>
              <ul class="equipment">
                @for (item of l.equipment; track item) {
                  <li>
                    <span class="tick"><app-icon name="check" [size]="12" /></span>{{ item }}
                  </li>
                }
              </ul>
            </section>
          }

          @if (attachments().length) {
            <section class="block">
              <h2>Ficha técnica</h2>
              <ul class="attachments">
                @for (file of attachments(); track file.url) {
                  <li>
                    <a [href]="file.url" target="_blank" rel="noopener noreferrer">
                      <app-icon name="file" [size]="20" />
                      <span class="file-name">{{ file.name }}</span>
                      <span class="file-type">{{ file.type }}</span>
                    </a>
                  </li>
                }
              </ul>
            </section>
          }
        </article>

        <aside class="side">
          <section class="seller-card">
            <div class="seller">
              <a class="avatar" [routerLink]="['/user', l.seller.slug]" tabindex="-1">
                @if (l.seller.avatar) {
                  <img [src]="l.seller.avatar" alt="" width="56" height="56" loading="lazy" />
                } @else {
                  <app-icon name="user" [size]="28" />
                }
              </a>
              <div>
                <h2>
                  <a [routerLink]="['/user', l.seller.slug]">{{ l.seller.name }}</a>
                </h2>
                <p>Miembro {{ l.seller.createdAt | timeAgo }}</p>
                <p>Tipo de cuenta: {{ sellerType() }}</p>
                <a class="see-all" [routerLink]="['/user', l.seller.slug]">Ver todos</a>
              </div>
            </div>
            <div class="contact">
              <button type="button" class="btn btn-primary" (click)="contact()">
                <app-icon name="message" [size]="16" /> Contactar
              </button>
              <button type="button" class="btn btn-primary" (click)="contact()">
                <app-icon name="mail" [size]="16" /> E-mail
              </button>
            </div>
            @if (l.seller.whatsapp) {
              <button type="button" class="whatsapp" (click)="openWhatsApp(l.slug)">
                <span class="wa-icon"><app-icon name="whatsapp" [size]="20" /></span>
                Contactar por WhatsApp
              </button>
            }
            @if (whatsappError()) {
              <p class="form-error" role="alert">{{ whatsappError() }}</p>
            }
          </section>

          <section class="actions" aria-label="Compartir y guardar">
            <a
              class="round"
              [href]="share().facebook"
              target="_blank"
              rel="noopener"
              aria-label="Compartir en Facebook"
              ><app-icon name="facebook" [size]="16"
            /></a>
            <a
              class="round"
              [href]="share().twitter"
              target="_blank"
              rel="noopener"
              aria-label="Compartir en X"
              ><app-icon name="twitter" [size]="16"
            /></a>
            <a
              class="round"
              [href]="share().whatsapp"
              target="_blank"
              rel="noopener"
              aria-label="Compartir por WhatsApp"
              ><app-icon name="whatsapp" [size]="16"
            /></a>
            <button type="button" class="round" aria-label="Copiar enlace" (click)="copyLink()">
              <app-icon [name]="copied() ? 'check' : 'share'" [size]="16" />
            </button>
            <button type="button" class="round" aria-label="Imprimir" (click)="print()">
              <app-icon name="print" [size]="16" />
            </button>
            <app-listing-toggles [slug]="l.slug" size="md" />
          </section>

          @if (featured().length) {
            <section class="featured">
              <h2>Destacados</h2>
              @let f = featured()[featuredIndex()];
              <app-listing-card [listing]="f" variant="compact" />
              <div class="slider">
                <span>{{ featuredIndex() + 1 }} / {{ featured().length }}</span>
                <span class="slider-buttons">
                  <button
                    type="button"
                    class="square"
                    aria-label="Destacado anterior"
                    [disabled]="featuredIndex() === 0"
                    (click)="featuredIndex.set(featuredIndex() - 1)"
                  >
                    <app-icon name="chevron-left" [size]="16" />
                  </button>
                  <button
                    type="button"
                    class="square"
                    aria-label="Destacado siguiente"
                    [disabled]="featuredIndex() === featured().length - 1"
                    (click)="featuredIndex.set(featuredIndex() + 1)"
                  >
                    <app-icon name="chevron-right" [size]="16" />
                  </button>
                </span>
              </div>
            </section>
          }
        </aside>
      </div>

      @if (sellerListings().length) {
        <section class="container section">
          <div class="section-head">
            <h2>Publicaciones del usuario</h2>
            <a class="btn btn-primary" [routerLink]="['/user', l.seller.slug]">
              Ver todo de {{ l.seller.name }}
            </a>
          </div>
          <div class="grid">
            @for (item of sellerListings(); track item.id) {
              <app-listing-card [listing]="item" variant="compact" />
            }
          </div>
        </section>
      }

      @if (relatedItems().length) {
        <section class="container section">
          <div class="section-head">
            <h2>También te puede interesar…</h2>
            <a class="btn btn-primary" routerLink="/clasificados">Iniciar una nueva búsqueda</a>
          </div>
          <div class="grid">
            @for (item of relatedItems(); track item.id) {
              <app-listing-card [listing]="item" variant="compact" />
            }
          </div>
        </section>
      }

      <app-contact-seller [slug]="l.slug" [listingTitle]="l.title" [sellerName]="l.seller.name" />
    } @else if (listing.isLoading()) {
      <div class="container layout" aria-busy="true">
        <div class="main">
          <div class="skeleton" style="aspect-ratio: 3 / 2"></div>
          <div class="skeleton" style="height: 64px; margin-top: 16px"></div>
        </div>
        <div class="side"><div class="skeleton" style="height: 320px"></div></div>
      </div>
    } @else if (listing.error()) {
      <section class="container missing">
        <h1>No pudimos cargar la publicación</h1>
        <button type="button" class="btn btn-primary" (click)="listing.reload()">Reintentar</button>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
      background: var(--section);
      padding-bottom: 40px;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 368px;
      gap: 24px;
      align-items: start;
      padding-top: 24px;
    }
    .main {
      background: #fff;
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    .title-band {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 24px;
      background: var(--blue);
      color: #fff;
    }
    .title-band h1 {
      margin: 0;
      font-size: clamp(1.35rem, 2.6vw, 1.75rem);
      color: #fff;
    }
    .sold {
      padding: 4px 10px;
      border-radius: 4px;
      background: #d33;
      font-size: 0.8125rem;
      font-weight: 600;
    }
    .meta {
      display: flex;
      justify-content: space-between;
      padding: 14px 24px;
      color: var(--muted);
      font-size: 0.875rem;
    }
    .meta span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .meta app-icon {
      color: var(--blue);
    }
    .price-box {
      padding: 20px 24px;
      background: var(--mist);
    }
    .price {
      margin: 0 0 14px;
      font-family: var(--font-alt);
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--navy);
    }
    .price.ask {
      font-size: 1.375rem;
    }
    .tags,
    .specs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tag {
      padding: 4px 8px;
      border-radius: 3px;
      background: var(--navy);
      color: #fff;
      font-size: 0.875rem;
      font-weight: 500;
    }
    .tag.outline {
      background: #fff;
      color: var(--navy);
      box-shadow: inset 0 0 0 1px var(--blue);
    }
    .block {
      padding: 24px;
      border-top: 1px solid var(--line);
    }
    .block h2 {
      margin: 0 0 18px;
      font-size: 1.25rem;
    }
    .specs li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 9px;
      border: 1px solid var(--line);
      border-radius: 3px;
      font-size: 0.8125rem;
      color: var(--navy);
    }
    .description {
      white-space: pre-line;
      overflow-wrap: anywhere;
      line-height: 1.75;
      font-size: 0.9375rem;
    }
    .equipment {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px 24px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .equipment li {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 500;
      color: var(--navy);
      font-size: 0.9375rem;
    }
    .attachments {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .attachments a {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      color: var(--navy);
      font-weight: 500;
      font-size: 0.9375rem;
      text-decoration: none;
      transition:
        border-color 0.15s,
        background-color 0.15s;
    }
    .attachments a:hover {
      border-color: var(--blue);
      background: var(--section);
    }
    .file-name {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .file-type {
      flex: none;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--muted);
    }
    .tick {
      flex: none;
      display: grid;
      place-items: center;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--yellow);
      color: var(--navy);
    }

    .side {
      display: grid;
      gap: 24px;
      position: sticky;
      top: 96px;
    }
    .seller-card,
    .actions,
    .featured {
      background: #fff;
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    .seller {
      display: flex;
      gap: 16px;
      padding: 24px;
    }
    .avatar {
      flex: none;
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--mist);
      color: var(--muted);
      overflow: hidden;
    }
    .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .seller h2 {
      margin: 0 0 4px;
      font-size: 1rem;
    }
    .seller h2 a {
      color: var(--navy);
      text-decoration: none;
    }
    .seller p {
      margin: 0 0 2px;
      font-size: 0.8125rem;
      color: var(--muted);
    }
    .see-all {
      display: inline-block;
      margin-top: 8px;
      padding-bottom: 2px;
      border-bottom: 2px solid var(--blue);
      color: var(--blue);
      font-weight: 600;
      font-size: 0.9375rem;
      text-decoration: none;
    }
    .contact {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding: 0 24px 24px;
    }
    .whatsapp {
      display: flex;
      align-items: center;
      gap: 14px;
      width: 100%;
      padding: 16px 24px;
      border: 0;
      background: #25d366;
      color: #fff;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .whatsapp:hover {
      background: #1fb957;
    }
    .wa-icon {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border: 1px solid rgb(255 255 255 / 0.6);
      border-radius: 50%;
    }
    .seller-card .form-error {
      margin: 0;
      padding: 12px 24px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      padding: 20px;
    }
    .round {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border: 1px solid var(--line);
      border-radius: 50%;
      background: #fff;
      color: var(--navy);
      cursor: pointer;
    }
    .round:hover {
      border-color: var(--blue);
      color: var(--blue);
    }
    .featured {
      padding: 0 24px 20px;
    }
    .featured h2 {
      margin: 0 -24px 20px;
      padding: 18px 24px;
      border-bottom: 1px solid var(--line);
      font-size: 0.9375rem;
    }
    .slider {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 16px;
      color: var(--muted);
      font-size: 0.875rem;
    }
    .slider-buttons {
      display: flex;
      gap: 8px;
    }
    .square {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border: 0;
      border-radius: 3px;
      background: var(--navy);
      color: var(--yellow);
      cursor: pointer;
    }
    .square:disabled {
      background: var(--ice);
      color: #fff;
      cursor: default;
    }

    .section {
      padding-top: 56px;
      padding-bottom: 0;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 24px;
    }
    .missing {
      padding: 80px 16px;
      text-align: center;
    }

    @media (max-width: 1080px) {
      .layout {
        grid-template-columns: minmax(0, 1fr) 320px;
      }
      .grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 860px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
      .side {
        position: static;
      }
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 560px) {
      .layout {
        padding-top: 0;
        padding-inline: 0;
      }
      .title-band,
      .meta,
      .price-box,
      .block {
        padding-inline: 16px;
      }
      .equipment {
        grid-template-columns: minmax(0, 1fr);
      }
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media print {
      .side .actions,
      .side .featured,
      .section,
      .contact,
      .whatsapp {
        display: none;
      }
      .layout {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class ListingPage {
  readonly slug = input.required<string>();

  private readonly api = inject(Api);
  private readonly seo = inject(Seo);
  private readonly origin = inject(API_ORIGIN);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly setStatus = injectResponseStatus();
  private readonly contactDialog = viewChild(ContactSeller);

  protected readonly listing = apiResource({
    params: () => this.slug(),
    load: (client, slug) => client.listings.get({ params: { slug } }),
  });
  protected readonly related = apiResource({
    params: () => this.slug(),
    load: (client, slug) => client.listings.related({ params: { slug } }),
  });
  private readonly bySeller = apiResource({
    params: () => this.data()?.seller.slug,
    load: (client, seller) => client.listings.search({ query: { seller, perPage: 5 } }),
  });
  private readonly featuredPage = apiResource({
    params: () => ({}),
    load: (client) => client.listings.search({ query: { featured: "true", perPage: 6 } }),
  });

  protected readonly data = this.listing.data;
  protected readonly relatedItems = computed(() => this.related.data() ?? []);
  protected readonly missing = computed(() => isNotFound(this.listing.error()));
  protected readonly sellerListings = computed(() =>
    (this.bySeller.data()?.items ?? []).filter((l) => l.slug !== this.slug()).slice(0, 4),
  );
  protected readonly featured = computed(() => this.featuredPage.data()?.items ?? []);
  protected readonly featuredIndex = signal(0);
  protected readonly copied = signal(false);
  protected readonly whatsappError = signal<string | null>(null);

  protected readonly accountType = computed(
    () => ACCOUNT_TYPE_LABELS[this.data()?.seller.accountType ?? ""] ?? "",
  );
  /** Spec sheets, named after their file (`Ficha-Tecnica-IM22.pdf` → "Ficha Tecnica IM22"). */
  protected readonly attachments = computed(() =>
    (this.data()?.attachments ?? []).map((url) => {
      const raw = url.split("/").pop() ?? "";
      let file = raw;
      try {
        file = decodeURIComponent(raw);
      } catch {
        // Keep the raw segment if it isn't valid percent-encoding.
      }
      const dot = file.lastIndexOf(".");
      return {
        url,
        name: (dot > 0 ? file.slice(0, dot) : file).replace(/[-_]+/g, " ").trim() || "Archivo",
        type: dot > 0 ? file.slice(dot + 1).toUpperCase() : "",
      };
    }),
  );
  protected readonly sellerType = computed(() => this.data()?.seller.accountType ?? "");
  protected readonly category = computed(() => categoryLabel(this.data()?.category ?? ""));
  protected readonly views = computed(() => formatNumber(this.data()?.views ?? 0));
  private readonly url = computed(() => new URL(`/clasificado/${this.slug()}`, this.origin).href);

  protected readonly crumbs = computed<ReadonlyArray<Crumb>>(() => {
    const l = this.data();
    const items: Crumb[] = [{ label: "Resultados de Busqueda", path: "/clasificados" }];
    if (!l) return items;
    items.push({
      label: LISTING_TYPE_LABELS[l.listingType],
      path: `/clasificados/${l.listingType}`,
    });
    items.push(crumb(categoryLabel(l.category), { category: l.category }));
    if (l.brand) items.push(crumb(l.brand, { brand: l.brand }));
    if (l.boatType) items.push(crumb(l.boatType, { boatType: l.boatType }));
    if (l.condition) {
      items.push(crumb(l.condition === "nuevo" ? "Nuevo" : "Usado", { condition: l.condition }));
    }
    if (l.state) items.push(crumb(l.state, { state: l.state }));
    items.push({ label: l.title });
    return items;
  });

  protected readonly specs = computed<ReadonlyArray<Spec>>(() => {
    const l = this.data();
    return l ? specsOf(l) : [];
  });

  protected readonly share = computed(() => {
    const url = encodeURIComponent(this.url());
    const text = encodeURIComponent(this.data()?.title ?? "");
    return {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      whatsapp: `https://wa.me/?text=${text}%20${url}`,
    };
  });

  constructor() {
    effect(() => {
      this.slug();
      this.featuredIndex.set(0);
      this.whatsappError.set(null);
    });
    effect(() => {
      if (this.missing()) {
        this.setStatus(404);
        this.seo.set({ title: "Publicación no encontrada", noindex: true });
        return;
      }
      const l = this.data();
      if (!l) return;
      this.seo.set({
        title: l.title,
        description: `${l.title}${l.price !== null ? ` – ${l.price.toLocaleString("es-MX")} ${l.currency ?? ""}` : ""}${l.state ? ` en ${l.state}` : ""}. ${l.description}`,
        image: l.image,
        path: `/clasificado/${l.slug}`,
        type: "product",
        jsonLd: productJsonLd(l, this.url()),
      });
    });
  }

  protected contact(): void {
    this.contactDialog()?.show();
  }

  protected async openWhatsApp(slug: string): Promise<void> {
    // Open the tab synchronously so popup blockers allow it, then point it at the seller.
    const tab = window.open("", "_blank");
    this.whatsappError.set(null);
    try {
      const { url } = await this.api.run((client) =>
        client.listings.whatsapp({ params: { slug } }),
      );
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else window.location.href = url;
    } catch {
      tab?.close();
      this.whatsappError.set("No pudimos abrir WhatsApp. Usa el botón Contactar.");
    }
  }

  protected async copyLink(): Promise<void> {
    if (!this.isBrowser) return;
    try {
      await navigator.clipboard.writeText(this.url());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      window.prompt("Copia el enlace:", this.url());
    }
  }

  protected print(): void {
    window.print();
  }
}

function specsOf(l: Listing): Spec[] {
  const specs: Spec[] = [];
  if (l.year) specs.push({ icon: "calendar", text: String(l.year) });
  if (l.condition)
    specs.push({ text: `Condición: ${l.condition === "nuevo" ? "Nuevo" : "Usado"}` });
  specs.push({ icon: "tag", text: categoryLabel(l.category) });
  if (l.brand) specs.push({ text: `Marca: ${l.brand}` });
  if (l.model) specs.push({ text: `Modelo: ${l.model}` });
  if (l.lengthFt) specs.push({ icon: "ruler", text: `${l.lengthFt}ft` });
  if (l.fuel) specs.push({ icon: "fuel", text: l.fuel });
  if (l.engineBrand) specs.push({ text: `Marca de motor: ${l.engineBrand}` });
  if (l.engineHours !== null)
    specs.push({ icon: "clock", text: `Horas: ${formatNumber(l.engineHours)}` });
  if (l.horsepower) specs.push({ icon: "gauge", text: `Caballos de fuerza: ${l.horsepower}` });
  if (l.boatType) specs.push({ text: l.boatType });
  for (const [key, value] of Object.entries(l.extra)) {
    if (value && EXTRA_LABELS[key]) specs.push({ text: `${EXTRA_LABELS[key]}: ${value}` });
  }
  return specs;
}

function productJsonLd(l: Listing, url: string): object {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: l.title,
    description: l.description.slice(0, 500),
    image: l.images.slice(0, 5),
    url,
    ...(l.brand ? { brand: { "@type": "Brand", name: l.brand } } : {}),
    ...(l.model ? { model: l.model } : {}),
    ...(l.condition
      ? {
          itemCondition:
            l.condition === "nuevo"
              ? "https://schema.org/NewCondition"
              : "https://schema.org/UsedCondition",
        }
      : {}),
    ...(l.price !== null
      ? {
          offers: {
            "@type": "Offer",
            price: l.price,
            priceCurrency: l.currency ?? "MXN",
            availability:
              l.saleStatus === "vendido"
                ? "https://schema.org/SoldOut"
                : "https://schema.org/InStock",
            url,
            seller: { "@type": "Organization", name: l.seller.name },
          },
        }
      : {}),
  };
}
