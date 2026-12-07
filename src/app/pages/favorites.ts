import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Favorites, savedListingsResource } from "../core/saved-listings";
import { Seo } from "../core/seo";
import { Breadcrumbs } from "../ui/breadcrumbs";
import { Icon } from "../ui/icon";
import { ListingCard } from "../ui/listing-card";

@Component({
  selector: "app-favorites",
  imports: [RouterLink, Breadcrumbs, Icon, ListingCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-band">
      <div class="container">
        <app-breadcrumbs [items]="[{ label: 'Favoritos' }]" />
        <h1>Mis favoritos</h1>
      </div>
    </div>

    <section class="container content" aria-live="polite">
      @if (saved.loading()) {
        <div class="grid" aria-busy="true">
          @for (i of placeholders; track i) {
            <div class="skeleton card-skeleton"></div>
          }
        </div>
      } @else if (saved.failed()) {
        <div class="empty">
          <p>No pudimos cargar tus favoritos.</p>
          <button type="button" class="btn btn-blue" (click)="saved.reload()">Reintentar</button>
        </div>
      } @else if (saved.items().length) {
        <div class="toolbar">
          <p>
            {{ saved.items().length }}
            {{ saved.items().length === 1 ? "publicación guardada" : "publicaciones guardadas" }}
          </p>
          <button type="button" class="btn btn-outline" (click)="favorites.clear()">
            <app-icon name="trash" [size]="16" /> Quitar todos
          </button>
        </div>
        <div class="grid">
          @for (l of saved.items(); track l.slug; let i = $index) {
            <app-listing-card [listing]="l" [eager]="i < 4">
              <button
                actions
                type="button"
                class="remove"
                [attr.aria-label]="'Quitar ' + l.title + ' de favoritos'"
                (click)="favorites.remove(l.slug)"
              >
                <app-icon name="x" [size]="14" /> Quitar
              </button>
            </app-listing-card>
          }
        </div>
      } @else {
        <div class="empty">
          <span class="empty-icon"><app-icon name="heart" [size]="32" /></span>
          <h2>Aún no tienes favoritos</h2>
          <p>
            Toca el corazón en cualquier publicación para guardarla aquí. Se guardan en este
            navegador, sin necesidad de cuenta.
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
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
    }
    .card-skeleton {
      aspect-ratio: 3 / 4;
    }
    .remove {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-left: auto;
      padding: 6px 10px;
      border: 0;
      border-radius: var(--radius-sm);
      background: none;
      color: var(--danger);
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
    }
    .remove:hover {
      background: #fdecec;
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
      color: var(--danger);
    }
    @media (max-width: 1100px) {
      .grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (max-width: 760px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 480px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class FavoritesPage {
  protected readonly favorites = inject(Favorites);
  protected readonly saved = savedListingsResource(this.favorites);
  protected readonly placeholders = [1, 2, 3, 4];

  constructor() {
    inject(Seo).set({ title: "Mis favoritos", path: "/favoritos", noindex: true });
  }
}
