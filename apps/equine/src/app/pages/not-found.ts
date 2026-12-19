import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { setResponseStatus } from "../core/response-status";
import { Seo } from "../core/seo";
import { I18n } from "../i18n/i18n";

@Component({
  selector: "app-not-found",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container">
      <p class="code">404</p>
      <h1>{{ m.notFound.title }}</h1>
      <p>{{ m.notFound.text }}</p>
      <a class="btn btn-dark" [routerLink]="i18n.path()">{{ m.notFound.home }}</a>
    </section>
  `,
  styles: `
    section {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding-block: 96px;
      text-align: center;
    }
    .code {
      margin: 0;
      font-family: var(--font-display);
      font-size: 4rem;
      color: var(--brass);
    }
  `,
})
export class NotFound {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;

  constructor() {
    setResponseStatus(404);
    inject(Seo).set({ title: this.m.notFound.title, noindex: true });
  }
}
