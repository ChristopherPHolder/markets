import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { UserProfile } from "../../../shared/domain";
import { Icon } from "./icon";

/** A broker / distributor tile: square logo with the name underneath. */
@Component({
  selector: "app-user-card",
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let u = user();
    <a class="tile" [routerLink]="['/user', u.slug]">
      <span class="logo">
        @if (u.avatar) {
          <img [src]="u.avatar" [alt]="u.name" width="400" height="400" loading="lazy" />
        } @else {
          <span class="initials">{{ initials(u.name) }}</span>
        }
      </span>
      <span class="name">{{ u.name }}</span>
      @if (showCount()) {
        <span class="count"
          ><app-icon name="tag" [size]="12" /> {{ u.listingCount }} publicaciones</span
        >
      }
    </a>
  `,
  styles: `
    .tile {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      transition: box-shadow 0.2s;
    }
    .tile:hover {
      box-shadow: var(--shadow);
    }
    .logo {
      display: block;
      aspect-ratio: 1;
      background: #fff;
    }
    .logo img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .initials {
      display: grid;
      place-items: center;
      height: 100%;
      background: var(--navy);
      color: var(--yellow);
      font-size: 2.2rem;
      font-weight: 700;
    }
    .name {
      padding: 14px 12px 4px;
      color: var(--navy);
      font-size: 1.05rem;
      font-weight: 700;
      text-align: center;
      letter-spacing: -0.03em;
    }
    .count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding-bottom: 14px;
      color: var(--muted);
      font-size: 0.8rem;
    }
    .name:last-child {
      padding-bottom: 16px;
    }
  `,
})
export class UserCard {
  readonly user = input.required<UserProfile>();
  readonly showCount = input(false);

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("");
  }
}
