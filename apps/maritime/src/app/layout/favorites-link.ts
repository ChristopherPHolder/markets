import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Favorites } from "../core/saved-listings";
import { Icon } from "../ui/icon";

/** Heart with the number of saved listings, in the header. Links to `/favoritos`. */
@Component({
  selector: "app-favorites-link",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/favoritos" [attr.aria-label]="label()" [attr.title]="label()">
      <app-icon name="heart" [size]="20" />
      @if (favorites.count()) {
        <span class="count" aria-hidden="true">{{ favorites.count() }}</span>
      }
    </a>
  `,
  styles: `
    :host {
      display: block;
    }
    a {
      position: relative;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      color: #fff;
    }
    a:hover {
      color: var(--yellow);
    }
    .count {
      position: absolute;
      top: 0;
      right: -2px;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 9px;
      background: var(--yellow);
      color: var(--navy);
      font-size: 0.7rem;
      font-weight: 700;
      line-height: 18px;
      text-align: center;
    }
  `,
})
export class FavoritesLink {
  protected readonly favorites = inject(Favorites);
  protected readonly label = computed(() => {
    const n = this.favorites.count();
    return n ? `Favoritos (${n})` : "Favoritos";
  });
}
