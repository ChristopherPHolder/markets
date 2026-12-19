import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { ListingSpecs } from "../../../shared/domain";
import { categoryLabel } from "../../../shared/labels";
import { formatNumber, formatPrice } from "../core/format";
import { Compare, savedListingsResource } from "../core/saved-listings";
import { Seo } from "../core/seo";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { Icon } from "../ui/icon";

interface Row {
  readonly label: string;
  readonly value: (l: ListingSpecs) => string | null;
}

const ROWS: ReadonlyArray<Row> = [
  { label: "Precio", value: (l) => formatPrice(l.price) },
  { label: "Divisa", value: (l) => (l.price !== null ? l.currency : null) },
  { label: "Año", value: (l) => (l.year ? String(l.year) : null) },
  {
    label: "Condición",
    value: (l) => (l.condition === "nuevo" ? "Nuevo" : l.condition === "usado" ? "Usado" : null),
  },
  { label: "Categoría", value: (l) => categoryLabel(l.category) },
  { label: "Marca", value: (l) => l.brand },
  { label: "Modelo", value: (l) => l.model },
  { label: "Eslora", value: (l) => (l.lengthFt ? `${l.lengthFt} ft` : null) },
  { label: "Combustible", value: (l) => l.fuel },
  { label: "Marca de motor", value: (l) => l.engineBrand },
  {
    label: "Horas de motor",
    value: (l) => (l.engineHours !== null ? formatNumber(l.engineHours) : null),
  },
  { label: "Potencia (HP)", value: (l) => l.horsepower },
  { label: "Estado", value: (l) => l.state },
];

@Component({
  selector: "app-compare",
  imports: [RouterLink, Breadcrumbs, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-band">
      <div class="container">
        <app-breadcrumbs [items]="[{ label: 'Comparar' }]" />
        <h1>Comparar publicaciones</h1>
      </div>
    </div>

    <section class="container content" aria-live="polite">
      @if (saved.loading()) {
        <div class="skeleton table-skeleton" aria-busy="true"></div>
      } @else if (saved.failed()) {
        <div class="empty">
          <p>No pudimos cargar las publicaciones.</p>
          <button type="button" class="btn btn-blue" (click)="saved.reload()">Reintentar</button>
        </div>
      } @else if (saved.items().length) {
        <div class="toolbar">
          <p>
            Comparando {{ saved.items().length }} de {{ compare.max }} publicaciones.
            @if (saved.items().length < compare.max) {
              <a routerLink="/clasificados">Agregar más</a>
            }
          </p>
          <button type="button" class="btn btn-outline" (click)="compare.clear()">
            <app-icon name="trash" [size]="16" /> Quitar todas
          </button>
        </div>
        <div class="scroller" role="region" aria-label="Tabla comparativa" tabindex="0">
          <table [style.--cols]="saved.items().length">
            <thead>
              <tr>
                <td class="corner"></td>
                @for (l of saved.items(); track l.slug) {
                  <th scope="col">
                    <div class="head">
                      <button
                        type="button"
                        class="remove"
                        [attr.aria-label]="'Quitar ' + l.title + ' de la comparación'"
                        (click)="compare.remove(l.slug)"
                      >
                        <app-icon name="x" [size]="14" />
                      </button>
                      <a class="photo" [routerLink]="['/clasificado', l.slug]" tabindex="-1">
                        @if (l.image) {
                          <img
                            [src]="l.image"
                            [alt]="l.title"
                            width="360"
                            height="240"
                            loading="eager"
                          />
                        } @else {
                          <span class="placeholder"><app-icon name="image" [size]="28" /></span>
                        }
                      </a>
                      <a class="title" [routerLink]="['/clasificado', l.slug]">{{ l.title }}</a>
                    </div>
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of rows; track row.label) {
                <tr>
                  <th scope="row">{{ row.label }}</th>
                  @for (l of saved.items(); track l.slug) {
                    <td>{{ row.value(l) ?? "—" }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="empty">
          <span class="empty-icon"><app-icon name="compare" [size]="32" /></span>
          <h2>No hay publicaciones para comparar</h2>
          <p>
            Usa el botón de comparar en las publicaciones para verlas lado a lado (hasta
            {{ compare.max }}).
          </p>
          <a class="btn btn-primary" routerLink="/clasificados">Explorar clasificados</a>
        </div>
      }
    </section>
  `,
  styles: `
    .content {
      padding-block: 32px 64px;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 20px;
    }
    .toolbar p {
      margin: 0;
      color: var(--muted);
    }
    .toolbar a {
      margin-left: 6px;
      color: var(--blue);
      font-weight: 500;
    }
    .table-skeleton {
      height: 520px;
    }
    .scroller {
      overflow-x: auto;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: #fff;
      -webkit-overflow-scrolling: touch;
    }
    table {
      width: 100%;
      min-width: calc(140px + var(--cols) * 220px);
      border-collapse: collapse;
      table-layout: fixed;
    }
    th,
    td {
      padding: 12px 16px;
      border-bottom: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
      font-size: 0.9rem;
    }
    tbody tr:last-child > * {
      border-bottom: 0;
    }
    tbody tr:nth-child(even) > * {
      background: var(--section);
    }
    th[scope="row"],
    .corner {
      position: sticky;
      left: 0;
      z-index: 1;
      width: 140px;
      background: #fff;
      color: var(--navy);
      font-weight: 600;
      box-shadow: inset -1px 0 0 var(--line);
    }
    thead th {
      font-weight: 400;
    }
    .head {
      position: relative;
      display: grid;
      gap: 10px;
    }
    .photo {
      display: block;
      aspect-ratio: 3 / 2;
      overflow: hidden;
      border-radius: var(--radius-sm);
      background: var(--mist);
    }
    .photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .placeholder {
      display: grid;
      place-items: center;
      height: 100%;
      color: #c3cfdd;
    }
    .title {
      color: var(--ink);
      font-weight: 700;
      line-height: 1.3;
    }
    .title:hover {
      color: var(--blue);
    }
    .remove {
      position: absolute;
      top: 6px;
      right: 6px;
      z-index: 1;
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 50%;
      background: rgb(255 255 255 / 92%);
      color: var(--danger);
      box-shadow: 0 1px 4px rgb(0 0 0 / 20%);
      cursor: pointer;
    }
    .remove:hover {
      background: var(--danger);
      color: #fff;
    }
    tbody tr:first-child td {
      color: var(--navy);
      font-size: 1.05rem;
      font-weight: 700;
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      max-width: 520px;
      margin: 32px auto;
      padding: 40px 24px;
      border-radius: var(--radius);
      background: #fff;
      text-align: center;
    }
    .empty h2 {
      font-size: 1.35rem;
    }
    .empty p {
      margin: 0 0 8px;
      color: var(--muted);
    }
    .empty-icon {
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: var(--mist);
      color: var(--blue);
    }
    @media (max-width: 640px) {
      table {
        min-width: calc(110px + var(--cols) * 180px);
      }
      th[scope="row"],
      .corner {
        width: 110px;
      }
      th,
      td {
        padding: 10px 12px;
      }
    }
  `,
})
export class ComparePage {
  protected readonly compare = inject(Compare);
  protected readonly saved = savedListingsResource(this.compare);
  protected readonly rows = ROWS;

  constructor() {
    inject(Seo).set({ title: "Comparar publicaciones", path: "/comparar", noindex: true });
  }
}
