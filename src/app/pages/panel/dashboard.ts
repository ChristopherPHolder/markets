import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { PanelListing, SaleStatus } from "../../../../shared/domain";
import { categoryLabel } from "../../../../shared/labels";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { errorMessage } from "../../core/auth";
import { formatNumber, PricePipe, ShortDatePipe } from "../../core/format";
import { Seo } from "../../core/seo";
import { Icon } from "../../ui/icon";

/** The seller's listings with stats and quick actions. */
@Component({
  selector: "app-panel-dashboard",
  imports: [RouterLink, Icon, PricePipe, ShortDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (saved()) {
      <p class="form-success" role="status">
        ¡Listo! Tu anuncio se guardó.
        @if (savedListing(); as l) {
          @if (l.status === "published") {
            <a [routerLink]="['/clasificado', l.slug]">Ver publicación</a>
          }
        }
      </p>
    }
    @if (error()) {
      <p class="form-error" role="alert">{{ error() }}</p>
    }

    <ul class="stats">
      <li>
        <span class="value">{{ stats().published }}</span><span class="label">Publicados</span>
      </li>
      <li><span class="value">{{ stats().drafts }}</span><span class="label">Borradores</span></li>
      <li><span class="value">{{ stats().sold }}</span><span class="label">Vendidos</span></li>
      <li>
        <span class="value">{{ stats().views }}</span><span class="label">Vistas totales</span>
      </li>
    </ul>

    <section class="card-box">
      <header>
        <h2>Mis anuncios</h2>
      </header>
      @if (listings.isLoading() && !items().length) {
        <div class="skeleton" style="height: 220px"></div>
      } @else if (items().length === 0) {
        <div class="empty">
          <app-icon name="tag" [size]="32" />
          <p>Aún no tienes anuncios. Publica tu primera embarcación, motor o artículo marino.</p>
          <a class="btn btn-primary" routerLink="/panel/create">Publicar anuncio</a>
        </div>
      } @else {
        <ul class="rows">
          @for (l of items(); track l.id) {
            <li class="row">
              <a class="thumb" [routerLink]="['/panel/edit', l.id]" tabindex="-1">
                @if (l.image) {
                  <img [src]="l.image" alt="" width="120" height="80" loading="lazy" />
                } @else {
                  <app-icon name="image" [size]="22" />
                }
              </a>
              <div class="info">
                <h3>
                  <a [routerLink]="['/panel/edit', l.id]">{{ l.title }}</a>
                </h3>
                <p class="meta">
                  <span class="badge" [class.draft]="l.status === 'draft'">
                    {{ l.status === "draft" ? "Borrador" : "Publicado" }}
                  </span>
                  @if (l.saleStatus === "vendido") {
                    <span class="badge sold">Vendido</span>
                  }
                  <span>{{ category(l.category) }}</span>
                  <span
                    >{{ l.price | price
                    }}{{ l.currency && l.price !== null ? " " + l.currency : "" }}</span
                  >
                </p>
                <p class="meta muted">
                  <span><app-icon name="eye" [size]="14" /> {{ l.views }} vistas</span>
                  <span>Actualizado {{ l.updatedAt | shortDate }}</span>
                </p>
              </div>
              <div class="actions">
                @if (l.status === "published") {
                  <a
                    class="icon-btn"
                    [routerLink]="['/clasificado', l.slug]"
                    [attr.aria-label]="'Ver ' + l.title"
                    title="Ver publicación"
                    ><app-icon name="eye" [size]="16"
                  /></a>
                }
                <a
                  class="icon-btn"
                  [routerLink]="['/panel/edit', l.id]"
                  [attr.aria-label]="'Editar ' + l.title"
                  title="Editar"
                  ><app-icon name="edit" [size]="16"
                /></a>
                <button
                  type="button"
                  class="text-btn"
                  [disabled]="busy() === l.id"
                  (click)="toggleSold(l)"
                >
                  {{ l.saleStatus === "vendido" ? "Marcar disponible" : "Marcar vendido" }}
                </button>
                <button
                  type="button"
                  class="icon-btn danger"
                  [disabled]="busy() === l.id"
                  [attr.aria-label]="'Eliminar ' + l.title"
                  title="Eliminar"
                  (click)="remove(l)"
                >
                  <app-icon name="trash" [size]="16" />
                </button>
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    :host {
      display: grid;
      gap: 20px;
    }
    .form-success,
    .form-error {
      margin: 0;
    }
    .form-success a {
      margin-left: 8px;
      font-weight: 600;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .stats li,
    .card-box {
      background: #fff;
      border-radius: var(--radius);
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    .stats li {
      display: grid;
      gap: 2px;
      padding: 18px 20px;
    }
    .value {
      font-family: var(--font-alt);
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--navy);
    }
    .label {
      color: var(--muted);
      font-size: 0.875rem;
    }
    .card-box header {
      padding: 18px 20px;
      border-bottom: 1px solid var(--line);
    }
    .card-box h2 {
      margin: 0;
      font-size: 1.125rem;
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 48px 20px;
      text-align: center;
      color: var(--muted);
    }
    .rows {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: grid;
      grid-template-columns: 120px minmax(0, 1fr) auto;
      gap: 16px;
      align-items: center;
      padding: 16px 20px;
      border-top: 1px solid var(--line);
    }
    .row:first-child {
      border-top: 0;
    }
    .thumb {
      display: grid;
      place-items: center;
      width: 120px;
      height: 80px;
      border-radius: var(--radius-sm);
      background: var(--mist);
      color: var(--muted);
      overflow: hidden;
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    h3 {
      margin: 0 0 6px;
      font-size: 1rem;
    }
    h3 a {
      color: var(--navy);
      text-decoration: none;
    }
    h3 a:hover {
      color: var(--blue);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 12px;
      margin: 0 0 4px;
      font-size: 0.875rem;
      color: var(--ink);
    }
    .meta span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .muted {
      color: var(--muted);
      font-size: 0.8125rem;
    }
    .badge {
      padding: 2px 8px;
      border-radius: 3px;
      background: #e3f6ea;
      color: #157a3c;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .badge.draft {
      background: var(--mist);
      color: var(--muted);
    }
    .badge.sold {
      background: #fde7e7;
      color: #b42318;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .icon-btn {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border: 1px solid var(--line);
      border-radius: 50%;
      background: #fff;
      color: var(--navy);
      cursor: pointer;
    }
    .icon-btn:hover {
      border-color: var(--blue);
      color: var(--blue);
    }
    .icon-btn.danger:hover {
      border-color: #b42318;
      color: #b42318;
    }
    .text-btn {
      padding: 8px 12px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      background: #fff;
      color: var(--navy);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
    }
    .text-btn:hover {
      border-color: var(--blue);
      color: var(--blue);
    }
    @media (max-width: 1080px) {
      .stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 640px) {
      .row {
        grid-template-columns: 88px minmax(0, 1fr);
        padding: 14px 16px;
      }
      .thumb {
        width: 88px;
        height: 64px;
      }
      .actions {
        grid-column: 1 / -1;
        justify-content: flex-end;
      }
    }
  `,
})
export class PanelDashboard {
  /** Slug of the listing just saved (`?guardado=` from the form). */
  readonly guardado = input<string | undefined>();

  private readonly api = inject(Api);
  private readonly seo = inject(Seo);

  protected readonly listings = apiResource({
    params: () => ({}),
    load: (client) => client.panel.listings(),
  });
  protected readonly items = computed(() => this.listings.data() ?? []);
  protected readonly saved = computed(() => Boolean(this.guardado()));
  protected readonly savedListing = computed(() =>
    this.items().find((l) => l.slug === this.guardado()),
  );
  protected readonly stats = computed(() => {
    const items = this.items();
    return {
      published: items.filter((l) => l.status === "published").length,
      drafts: items.filter((l) => l.status === "draft").length,
      sold: items.filter((l) => l.saleStatus === "vendido").length,
      views: formatNumber(items.reduce((sum, l) => sum + l.views, 0)),
    };
  });
  protected readonly busy = signal<number | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly category = categoryLabel;

  constructor() {
    this.seo.set({ title: "Mis anuncios", noindex: true });
  }

  protected async toggleSold(listing: PanelListing): Promise<void> {
    const saleStatus: SaleStatus = listing.saleStatus === "vendido" ? "en-venta" : "vendido";
    await this.act(listing.id, () =>
      this.api.run((client) =>
        client.panel.saleStatus({ params: { id: listing.id }, payload: { saleStatus } }),
      ),
    );
  }

  protected async remove(listing: PanelListing): Promise<void> {
    if (!confirm(`¿Eliminar "${listing.title}"? Esta acción no se puede deshacer.`)) return;
    await this.act(listing.id, () =>
      this.api.run((client) => client.panel.remove({ params: { id: listing.id } })),
    );
  }

  private async act(id: number, action: () => Promise<unknown>): Promise<void> {
    this.busy.set(id);
    this.error.set(null);
    try {
      await action();
      this.listings.reload();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(null);
    }
  }
}
