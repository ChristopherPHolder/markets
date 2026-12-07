import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { CompareBar } from "./layout/compare-bar";
import { Footer } from "./layout/footer";
import { Header } from "./layout/header";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, Header, Footer, CompareBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip" href="#main">Saltar al contenido</a>
    <app-header />
    <main id="main">
      <router-outlet />
    </main>
    <app-footer />
    <app-compare-bar />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }
    main {
      flex: 1;
    }
    .skip {
      position: absolute;
      left: -9999px;
      top: 8px;
      z-index: 100;
      padding: 8px 14px;
      background: var(--yellow);
      color: var(--navy);
      border-radius: var(--radius-sm);
    }
    .skip:focus {
      left: 8px;
    }
  `,
})
export class App {}
