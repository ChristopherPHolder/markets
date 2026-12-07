import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { setResponseStatus } from "../core/response-status";

@Component({
  selector: "app-not-found",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main>
      <h1>Página no encontrada</h1>
      <p>La página que buscas no existe o fue movida.</p>
      <a routerLink="/">Volver al inicio</a>
    </main>
  `,
  styles: `
    main {
      max-width: 40rem;
      margin: 4rem auto;
      padding: 0 1rem;
      text-align: center;
    }
  `,
})
export class NotFound {
  constructor() {
    setResponseStatus(404);
  }
}
