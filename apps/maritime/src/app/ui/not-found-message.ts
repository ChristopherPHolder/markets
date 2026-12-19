import { ChangeDetectionStrategy, Component, inject, input, type OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { setResponseStatus } from "../core/response-status";
import { Seo } from "../core/seo";

/**
 * Inline "not found" view for pages whose data does not exist (unknown user or post). Creating
 * it sets the SSR response status to 404 and marks the page `noindex`.
 */
@Component({
  selector: "app-not-found-message",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container not-found">
      <span class="eyebrow">Error 404</span>
      <h1>{{ title() }}</h1>
      <p>{{ message() }}</p>
      <div class="actions">
        <a routerLink="/" class="btn btn-primary">Volver al inicio</a>
        <ng-content />
      </div>
    </section>
  `,
  styles: `
    .not-found {
      max-width: 640px;
      padding-block: 80px;
      text-align: center;
    }
    h1 {
      margin: 14px 0 10px;
      color: var(--navy);
      font-size: clamp(1.6rem, 4vw, 2.4rem);
    }
    p {
      margin: 0 0 28px;
      color: var(--muted);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
    }
  `,
})
export class NotFoundMessage implements OnInit {
  readonly title = input("Página no encontrada");
  readonly message = input("La página que buscas no existe o fue movida.");

  private readonly seo = inject(Seo);

  constructor() {
    setResponseStatus(404);
  }

  ngOnInit(): void {
    this.seo.set({ title: this.title(), noindex: true });
  }
}

/** Whether an API call failed with the contract's `NotFound` error. */
export const isNotFound = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as { _tag?: unknown })._tag === "NotFound";
