import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { Compare, Favorites } from "../core/saved-listings";
import { Icon } from "./icon";

/** "Comparar" and "Favorito" round toggle buttons for a listing. */
@Component({
  selector: "app-listing-toggles",
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class.md]": "size() === 'md'" },
  template: `
    <button
      type="button"
      class="round"
      [class.on]="comparing()"
      [attr.aria-pressed]="comparing()"
      [attr.aria-label]="comparing() ? 'Quitar de comparar' : 'Agregar a comparar'"
      [attr.title]="comparing() ? 'Quitar de comparar' : 'Comparar'"
      (click)="compare.toggle(slug())"
    >
      <app-icon name="compare" [size]="iconSize()" />
    </button>
    <button
      type="button"
      class="round heart"
      [class.on]="saved()"
      [attr.aria-pressed]="saved()"
      [attr.aria-label]="saved() ? 'Quitar de favoritos' : 'Agregar a favoritos'"
      [attr.title]="saved() ? 'Quitar de favoritos' : 'Favorito'"
      (click)="favorites.toggle(slug())"
    >
      <app-icon name="heart" [size]="iconSize()" />
    </button>
  `,
  styles: `
    :host {
      display: contents;
    }
    .round {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--blue);
      border-radius: 50%;
      background: #fff;
      color: var(--blue);
      cursor: pointer;
      transition:
        background-color 0.15s,
        color 0.15s;
    }
    :host(.md) .round {
      width: 38px;
      height: 38px;
      border-color: var(--line);
      color: var(--navy);
    }
    .round:hover,
    :host(.md) .round:hover {
      border-color: var(--blue);
      background: var(--blue);
      color: #fff;
    }
    .round.on,
    :host(.md) .round.on {
      border-color: var(--blue);
      background: var(--blue);
      color: #fff;
    }
    .heart.on,
    :host(.md) .heart.on {
      border-color: var(--danger);
      background: var(--danger);
      color: #fff;
    }
    /* The icon's <svg> sets fill="none" itself, so reach it directly to fill the heart. */
    .heart.on ::ng-deep svg {
      fill: currentColor;
    }
  `,
})
export class ListingToggles {
  readonly slug = input.required<string>();
  readonly size = input<"sm" | "md">("sm");

  protected readonly compare = inject(Compare);
  protected readonly favorites = inject(Favorites);

  protected readonly comparing = computed(() => this.compare.slugs().includes(this.slug()));
  protected readonly saved = computed(() => this.favorites.slugs().includes(this.slug()));
  protected readonly iconSize = computed(() => (this.size() === "md" ? 16 : 15));
}
