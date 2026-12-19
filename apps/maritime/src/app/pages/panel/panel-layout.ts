import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { Auth } from "../../core/auth";
import { Icon, type IconName } from "../../ui/icon";

interface PanelLink {
  readonly path: string;
  readonly label: string;
  readonly icon: IconName;
  readonly exact?: boolean;
}

const LINKS: ReadonlyArray<PanelLink> = [
  { path: "/panel", label: "Mis anuncios", icon: "dashboard", exact: true },
  { path: "/panel/create", label: "Publicar anuncio", icon: "plus" },
  { path: "/panel/mensajes", label: "Mensajes", icon: "message" },
  { path: "/panel/perfil", label: "Mi perfil", icon: "edit" },
];

/** The signed-in seller's area: navigation on the left, the current section on the right. */
@Component({
  selector: "app-panel-layout",
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-band">
      <div class="container band">
        <div>
          <p class="hello">Panel de control</p>
          <h1>Hola, {{ auth.user()?.name }}</h1>
        </div>
        <a class="btn btn-primary" routerLink="/panel/create">
          <app-icon name="plus" [size]="16" /> Publicar anuncio
        </a>
      </div>
    </div>
    <div class="container layout">
      <nav class="side" aria-label="Panel">
        @for (link of links; track link.path) {
          <a
            [routerLink]="link.path"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: !!link.exact }"
            ariaCurrentWhenActive="page"
          >
            <app-icon [name]="link.icon" [size]="18" /> {{ link.label }}
          </a>
        }
        @if (auth.user(); as user) {
          <a [routerLink]="['/user', user.slug]">
            <app-icon name="user" [size]="18" /> Mi perfil público
          </a>
        }
        <button type="button" (click)="logout()">
          <app-icon name="logout" [size]="18" /> Cerrar sesión
        </button>
      </nav>
      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    :host {
      display: block;
      background: var(--section);
      padding-bottom: 64px;
    }
    .band {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-block: 8px 4px;
    }
    .hello {
      margin: 0;
      color: var(--yellow);
      font-size: 0.875rem;
      font-weight: 500;
    }
    h1 {
      margin: 2px 0 0;
      color: #fff;
      font-size: clamp(1.4rem, 3vw, 1.9rem);
    }
    .layout {
      display: grid;
      grid-template-columns: 240px minmax(0, 1fr);
      gap: 24px;
      align-items: start;
      padding-top: 28px;
    }
    .side {
      position: sticky;
      top: 96px;
      display: grid;
      gap: 4px;
      padding: 12px;
      background: #fff;
      border-radius: var(--radius);
      box-shadow: 0 1px 3px rgb(18 37 98 / 0.06);
    }
    .side a,
    .side button {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 14px;
      border: 0;
      border-radius: var(--radius-sm);
      background: none;
      color: var(--navy);
      font: inherit;
      font-weight: 500;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
    }
    .side a:hover,
    .side button:hover {
      background: var(--mist);
    }
    .side a.active {
      background: var(--blue);
      color: #fff;
    }
    @media (max-width: 860px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
        padding-top: 16px;
      }
      .side {
        position: static;
        display: flex;
        overflow-x: auto;
        padding: 8px;
      }
      .side a,
      .side button {
        flex: none;
        white-space: nowrap;
        padding: 9px 12px;
      }
    }
  `,
})
export class PanelLayout {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly links = LINKS;

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl("/");
  }
}
