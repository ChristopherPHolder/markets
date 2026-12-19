import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Api } from "../core/api";
import { Icon } from "./icon";

/** "Contactar al vendedor" dialog: sends a message to the seller's inbox. */
@Component({
  selector: "app-contact-seller",
  imports: [FormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog aria-labelledby="contact-title" (close)="closed.emit()">
      <form method="dialog" class="head">
        <h2 id="contact-title">Contactar a {{ sellerName() }}</h2>
        <button class="close" aria-label="Cerrar"><app-icon name="x" /></button>
      </form>
      @if (sent()) {
        <p class="form-success" role="status">
          ¡Mensaje enviado! {{ sellerName() }} recibirá tu mensaje y te responderá por correo.
        </p>
        <form method="dialog"><button class="btn btn-blue">Cerrar</button></form>
      } @else {
        <p class="about">Sobre: <strong>{{ listingTitle() }}</strong></p>
        <form #form="ngForm" (ngSubmit)="send(form.valid)" novalidate>
          <div class="field">
            <label for="cs-name">Nombre</label>
            <input
              id="cs-name"
              class="input"
              name="name"
              autocomplete="name"
              required
              minlength="2"
              maxlength="120"
              [(ngModel)]="name"
            />
          </div>
          <div class="row">
            <div class="field">
              <label for="cs-email">Correo electrónico</label>
              <input
                id="cs-email"
                class="input"
                type="email"
                name="email"
                autocomplete="email"
                required
                email
                [(ngModel)]="email"
              />
            </div>
            <div class="field">
              <label for="cs-phone">Teléfono <span class="optional">(opcional)</span></label>
              <input
                id="cs-phone"
                class="input"
                type="tel"
                name="phone"
                autocomplete="tel"
                [(ngModel)]="phone"
              />
            </div>
          </div>
          <div class="field">
            <label for="cs-message">Mensaje</label>
            <textarea
              id="cs-message"
              class="textarea"
              name="message"
              rows="5"
              required
              minlength="5"
              maxlength="5000"
              [(ngModel)]="message"
            ></textarea>
          </div>
          @if (error()) {
            <p class="form-error" role="alert">{{ error() }}</p>
          }
          <button class="btn btn-primary" [disabled]="sending()">
            <app-icon name="message" [size]="16" />
            {{ sending() ? "Enviando…" : "Enviar mensaje" }}
          </button>
          <p class="note">Tu correo se comparte solo con el vendedor para que pueda responderte.</p>
        </form>
      }
    </dialog>
  `,
  styles: `
    dialog {
      width: min(560px, calc(100vw - 32px));
      max-height: calc(100dvh - 32px);
      padding: 28px;
      border: 0;
      border-radius: 8px;
      box-shadow: 0 20px 60px rgb(0 0 0 / 0.3);
      color: var(--ink);
    }
    dialog::backdrop {
      background: rgb(8 16 40 / 0.6);
    }
    .head {
      display: flex;
      align-items: start;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 8px;
    }
    h2 {
      margin: 0;
      font-size: 1.375rem;
      color: var(--navy);
    }
    .close {
      border: 0;
      background: none;
      color: var(--navy);
      cursor: pointer;
      padding: 4px;
    }
    .about {
      margin: 0 0 20px;
      color: var(--muted);
      font-size: 0.9375rem;
    }
    .about strong {
      color: var(--navy);
    }
    .row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .optional {
      color: var(--muted);
      font-weight: 400;
    }
    .btn {
      width: 100%;
      justify-content: center;
    }
    .note {
      margin: 12px 0 0;
      font-size: 0.8125rem;
      color: var(--muted);
      text-align: center;
    }
    @media (max-width: 560px) {
      dialog {
        padding: 20px;
      }
      .row {
        grid-template-columns: 1fr;
        gap: 0;
      }
    }
  `,
})
export class ContactSeller {
  readonly slug = input.required<string>();
  readonly listingTitle = input.required<string>();
  readonly sellerName = input.required<string>();
  readonly closed = output<void>();

  private readonly api = inject(Api);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

  protected name = "";
  protected email = "";
  protected phone = "";
  protected readonly message = linkedSignal(
    () => `Hola, me interesa tu publicación "${this.listingTitle()}". ¿Sigue disponible?`,
  );
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);

  show(): void {
    this.error.set(null);
    this.sent.set(false);
    this.dialog().nativeElement.showModal();
  }

  protected async send(valid: boolean | null): Promise<void> {
    if (!valid) {
      this.error.set("Revisa tu nombre, correo y mensaje (mínimo 5 caracteres).");
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    try {
      await this.api.run((client) =>
        client.listings.message({
          params: { slug: this.slug() },
          payload: {
            name: this.name,
            email: this.email,
            phone: this.phone.trim() || null,
            message: this.message(),
          },
        }),
      );
      this.sent.set(true);
    } catch {
      this.error.set("No pudimos enviar tu mensaje. Inténtalo de nuevo.");
    } finally {
      this.sending.set(false);
    }
  }
}
