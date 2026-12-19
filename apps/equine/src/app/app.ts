import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { I18n } from "./i18n/i18n";
import { Footer } from "./layout/footer";
import { Header } from "./layout/header";
import { CompareTray } from "./ui/compare-tray";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, Header, Footer, CompareTray],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip" href="#main">{{ m.nav.skip }}</a>
    <app-header />
    <main id="main">
      <router-outlet />
    </main>
    <app-footer />
    <app-compare-tray />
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
      background: var(--brass);
      color: var(--forest);
      border-radius: var(--radius-sm);
    }
    .skip:focus {
      left: 8px;
    }
  `,
})
export class App {
  protected readonly m = inject(I18n).m;
}
