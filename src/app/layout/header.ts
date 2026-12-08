import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from "@angular/core";
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { filter } from "rxjs";
import { Auth } from "../core/auth";
import { lockScrollWhile } from "../core/scroll-lock";
import { MAIN_LINKS, SEARCH_LINKS, SITE } from "../core/site";
import { Icon } from "../ui/icon";
import { FavoritesLink } from "./favorites-link";

@Component({
  selector: "app-header",
  imports: [RouterLink, RouterLinkActive, Icon, FavoritesLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "(document:keydown.escape)": "closeAll()" },
  template: `
    <header class="bar">
      <div class="inner">
        <a routerLink="/" class="logo" aria-label="Mexico Marino, inicio">
          <img src="/images/logo.svg" alt="Mexico Marino" width="140" height="50" />
        </a>

        <nav class="nav" aria-label="Principal">
          <div class="dropdown" [class.open]="searchOpen()" (mouseleave)="searchOpen.set(false)">
            <button
              type="button"
              class="nav-link"
              aria-haspopup="true"
              [attr.aria-expanded]="searchOpen()"
              (click)="searchOpen.set(!searchOpen())"
              (mouseenter)="searchOpen.set(true)"
            >
              Buscar <app-icon name="chevron-down" [size]="14" />
            </button>
            <ul class="menu">
              @for (link of searchLinks; track link.label) {
                <li>
                  <a [routerLink]="link.path" [queryParams]="link.query">{{ link.label }}</a>
                </li>
              }
            </ul>
          </div>
          @for (link of mainLinks; track link.path) {
            <a class="nav-link" [routerLink]="link.path" routerLinkActive="active">{{
              link.label
            }}</a>
          }
        </nav>

        <div class="actions">
          @if (auth.user(); as user) {
            <div
              class="dropdown account"
              [class.open]="accountOpen()"
              (mouseleave)="accountOpen.set(false)"
            >
              <button
                type="button"
                class="login"
                aria-haspopup="true"
                [attr.aria-expanded]="accountOpen()"
                (click)="accountOpen.set(!accountOpen())"
              >
                <span class="avatar">
                  @if (user.avatar) {
                    <img [src]="user.avatar" alt="" width="40" height="40" />
                  } @else {
                    <app-icon name="user" />
                  }
                </span>
                <span class="name">{{ user.name }}</span>
                <app-icon name="chevron-down" [size]="14" />
              </button>
              <ul class="menu">
                <li><a routerLink="/panel">Mi panel</a></li>
                <li><a routerLink="/panel/create">Publicar anuncio</a></li>
                <li><a [routerLink]="['/user', user.slug]">Mi perfil público</a></li>
                <li><button type="button" (click)="logout()">Cerrar sesión</button></li>
              </ul>
            </div>
          } @else {
            <a routerLink="/login-and-register" [queryParams]="{ tab: 'login' }" class="login">
              <span class="avatar"><app-icon name="user" /></span>
              <span>Iniciar sesión</span>
            </a>
            <span class="divider" aria-hidden="true"></span>
            <a
              routerLink="/login-and-register"
              [queryParams]="{ tab: 'register' }"
              class="register"
            >
              Regístrate
            </a>
          }
          <a routerLink="/panel/create" class="btn btn-primary cta">
            ¡Anunciate! <app-icon name="plus" [size]="16" />
          </a>
          <a
            class="social"
            [href]="site.facebook"
            target="_blank"
            rel="noopener"
            aria-label="Facebook"
          >
            <app-icon name="facebook" [size]="16" />
          </a>
          <a
            class="social"
            [href]="site.instagram"
            target="_blank"
            rel="noopener"
            aria-label="Instagram"
          >
            <app-icon name="instagram" [size]="16" />
          </a>
        </div>

        <app-favorites-link class="favorites" />

        <button
          type="button"
          class="burger"
          [attr.aria-expanded]="drawerOpen()"
          aria-controls="mobile-menu"
          aria-label="Menú"
          (click)="drawerOpen.set(!drawerOpen())"
        >
          <app-icon [name]="drawerOpen() ? 'x' : 'menu'" [size]="26" />
        </button>
      </div>
    </header>

    @if (drawerOpen()) {
      <div class="drawer-scrim" (click)="drawerOpen.set(false)" aria-hidden="true"></div>
      <div class="drawer" id="mobile-menu">
        <a routerLink="/panel/create" class="btn btn-primary btn-block">
          ¡Anunciate! <app-icon name="plus" [size]="16" />
        </a>
        <p class="drawer-title">Buscar</p>
        @for (link of searchLinks; track link.label) {
          <a class="drawer-link" [routerLink]="link.path" [queryParams]="link.query">{{
            link.label
          }}</a>
        }
        <hr />
        @for (link of mainLinks; track link.path) {
          <a class="drawer-link" [routerLink]="link.path">{{ link.label }}</a>
        }
        <hr />
        @if (auth.user(); as user) {
          <a class="drawer-link" routerLink="/panel">Mi panel ({{ user.name }})</a>
          <button type="button" class="drawer-link" (click)="logout()">Cerrar sesión</button>
        } @else {
          <a class="drawer-link" routerLink="/login-and-register" [queryParams]="{ tab: 'login' }"
            >Iniciar sesión</a
          >
          <a
            class="drawer-link"
            routerLink="/login-and-register"
            [queryParams]="{ tab: 'register' }"
            >Regístrate</a
          >
        }
        <div class="drawer-social">
          <a
            class="social"
            [href]="site.facebook"
            target="_blank"
            rel="noopener"
            aria-label="Facebook"
          >
            <app-icon name="facebook" [size]="16" />
          </a>
          <a
            class="social"
            [href]="site.instagram"
            target="_blank"
            rel="noopener"
            aria-label="Instagram"
          >
            <app-icon name="instagram" [size]="16" />
          </a>
        </div>
      </div>
    }
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 50;
      display: block;
    }
    .bar {
      background: var(--blue);
      color: #fff;
    }
    .inner {
      display: flex;
      align-items: center;
      gap: 28px;
      max-width: 1440px;
      margin-inline: auto;
      padding: 12px 16px;
      min-height: 68px;
    }
    .logo img {
      width: 116px;
      height: auto;
    }
    .nav {
      display: flex;
      align-items: center;
      gap: 26px;
      flex: 1;
    }
    .nav-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 0;
      background: none;
      border: 0;
      color: #fff;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
    }
    .nav-link:hover,
    .nav-link.active {
      color: var(--yellow);
    }
    .dropdown {
      position: relative;
    }
    .menu {
      position: absolute;
      top: 100%;
      left: -16px;
      min-width: 240px;
      margin: 0;
      padding: 10px 0;
      list-style: none;
      background: #fff;
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      opacity: 0;
      visibility: hidden;
      transform: translateY(6px);
      transition: 0.15s;
    }
    .dropdown.open .menu {
      opacity: 1;
      visibility: visible;
      transform: none;
    }
    .menu a {
      display: block;
      padding: 9px 20px;
      color: var(--navy);
      font-weight: 500;
    }
    .menu button {
      display: block;
      width: 100%;
      padding: 9px 20px;
      border: 0;
      background: none;
      color: var(--navy);
      font: inherit;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
    }
    .menu button:hover,
    .menu a:hover {
      background: var(--mist);
      color: var(--blue);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 18px;
    }
    .login,
    .register {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      font-weight: 500;
      white-space: nowrap;
    }
    .login:hover,
    .register:hover {
      color: var(--yellow);
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 1px solid rgb(255 255 255 / 70%);
      border-radius: 50%;
    }
    .account .login {
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }
    .account .name {
      max-width: 140px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .account .avatar {
      overflow: hidden;
    }
    .account .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .account .menu {
      left: auto;
      right: 0;
      min-width: 220px;
    }
    .divider {
      width: 1px;
      height: 24px;
      background: rgb(255 255 255 / 50%);
    }
    .cta {
      min-width: 150px;
      justify-content: space-between;
    }
    .social {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 1px solid rgb(255 255 255 / 70%);
      border-radius: 50%;
      color: #fff;
      transition: 0.15s;
    }
    .social:hover {
      background: var(--yellow);
      border-color: var(--yellow);
      color: var(--navy);
    }
    .favorites {
      margin-left: -12px;
    }
    .burger {
      display: none;
      padding: 6px;
      background: none;
      border: 0;
      color: #fff;
      cursor: pointer;
    }
    /* Over the page, below the 68px bar. dvh, not vh: on phones 100vh is the height with the
       browser toolbar hidden, which put the end of the menu behind the toolbar. */
    .drawer {
      position: fixed;
      top: 68px;
      right: 0;
      left: 0;
      display: grid;
      align-content: start;
      gap: 4px;
      max-height: calc(100vh - 68px);
      max-height: calc(100dvh - 68px);
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 16px 16px calc(24px + env(safe-area-inset-bottom));
      background: #fff;
      box-shadow: var(--shadow);
    }
    .drawer-scrim {
      position: fixed;
      inset: 68px 0 0;
      background: rgb(0 0 0 / 40%);
    }
    .drawer-title {
      margin: 14px 0 4px;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--muted);
      text-transform: uppercase;
    }
    .drawer-link {
      padding: 10px 4px;
      font-weight: 500;
      color: var(--navy);
    }
    button.drawer-link {
      border: 0;
      background: none;
      font: inherit;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
    }
    .drawer hr {
      width: 100%;
      border: 0;
      border-top: 1px solid var(--line);
    }
    .drawer-social {
      display: flex;
      gap: 10px;
      padding-top: 8px;
    }
    .drawer-social .social {
      color: var(--blue);
      border-color: var(--blue);
    }
    @media (max-width: 1180px) {
      .register,
      .divider,
      .actions .social {
        display: none;
      }
    }
    @media (max-width: 1000px) {
      .nav,
      .actions {
        display: none;
      }
      .favorites {
        margin-left: auto;
      }
      .burger {
        display: block;
      }
    }
  `,
})
export class Header {
  protected readonly site = SITE;
  protected readonly searchLinks = SEARCH_LINKS;
  protected readonly mainLinks = MAIN_LINKS;
  protected readonly searchOpen = signal(false);
  protected readonly drawerOpen = signal(false);
  protected readonly accountOpen = signal(false);
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);

  constructor() {
    lockScrollWhile(this.drawerOpen);
    const sub = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.closeAll());
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  protected closeAll(): void {
    this.searchOpen.set(false);
    this.drawerOpen.set(false);
    this.accountOpen.set(false);
  }

  protected async logout(): Promise<void> {
    this.closeAll();
    await this.auth.logout();
    await this.router.navigateByUrl("/");
  }
}
