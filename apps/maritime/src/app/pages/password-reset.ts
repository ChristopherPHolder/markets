import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { Auth, errorMessage } from "../core/auth";
import { Seo } from "../core/seo";
import { Icon } from "../ui/icon";

/** Same rule as the `Email` schema in `shared/domain.ts`. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "¿Olvidaste la contraseña?". Without a token it asks for the account's email and sends a
 * reset link; the link comes back here with `?token=` to choose a new password.
 */
@Component({
  selector: "app-password-reset",
  imports: [FormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <div class="card">
        @if (token()) {
          <form (ngSubmit)="reset()" novalidate>
            <h1>Elige una nueva contraseña</h1>
            <p class="lead">
              Usa al menos 8 caracteres. Se cerrará la sesión en tus otros equipos.
            </p>
            <label class="field-icon">
              <span class="ico"><app-icon name="lock" [size]="16" /></span>
              <span class="sr-only">Nueva contraseña</span>
              <input
                type="password"
                name="password"
                placeholder="Nueva contraseña*"
                autocomplete="new-password"
                minlength="8"
                required
                [(ngModel)]="password"
              />
            </label>
            <label class="field-icon">
              <span class="ico"><app-icon name="lock" [size]="16" /></span>
              <span class="sr-only">Repite la contraseña</span>
              <input
                type="password"
                name="confirm"
                placeholder="Repite la contraseña*"
                autocomplete="new-password"
                required
                [(ngModel)]="confirm"
              />
            </label>
            @if (error()) {
              <p class="form-error" role="alert">{{ error() }}</p>
              @if (expired()) {
                <a routerLink="/recuperar-contrasena" class="link">Pedir un enlace nuevo</a>
              }
            }
            <button class="btn btn-primary btn-block" [disabled]="busy()">
              {{ busy() ? "Guardando…" : "Guardar contraseña" }}
            </button>
          </form>
        } @else if (sent()) {
          <div class="done" role="status">
            <span class="check"><app-icon name="check" [size]="28" /></span>
            <h1>Revisa tu correo</h1>
            <p class="lead">
              Si hay una cuenta con <strong>{{ email() }}</strong>, te enviamos un enlace para
              restablecer tu contraseña. Vence en una hora.
            </p>
            <p class="hint">
              ¿No llegó? Revisa la carpeta de spam o inténtalo de nuevo en unos minutos.
            </p>
            <a
              routerLink="/login-and-register"
              [queryParams]="{ tab: 'login' }"
              class="btn btn-outline btn-block"
              >Volver a iniciar sesión</a
            >
          </div>
        } @else {
          <form (ngSubmit)="request()" novalidate>
            <h1>¿Olvidaste la contraseña?</h1>
            <p class="lead">
              Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una nueva.
            </p>
            <label class="field-icon">
              <span class="ico"><app-icon name="mail" [size]="16" /></span>
              <span class="sr-only">Correo electrónico</span>
              <input
                type="email"
                name="email"
                placeholder="E-mail*"
                autocomplete="email"
                required
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
              />
            </label>
            @if (error()) {
              <p class="form-error" role="alert">{{ error() }}</p>
            }
            <button class="btn btn-primary btn-block" [disabled]="busy()">
              {{ busy() ? "Enviando…" : "Enviar enlace" }}
            </button>
            <a routerLink="/login-and-register" [queryParams]="{ tab: 'login' }" class="link"
              >Volver a iniciar sesión</a
            >
          </form>
        }
      </div>
    </section>
  `,
  styles: `
    .hero {
      display: grid;
      justify-items: center;
      padding: 48px 16px 64px;
      background:
        linear-gradient(rgb(18 37 98 / 0.55), rgb(18 37 98 / 0.55)),
        url("/images/contacto-velero.webp") center / cover;
      min-height: 560px;
    }
    .card {
      width: min(100%, 420px);
      align-self: start;
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 20px 50px rgb(0 0 0 / 0.25);
    }
    form,
    .done {
      display: grid;
      gap: 14px;
      padding: 32px 40px 40px;
    }
    h1 {
      margin: 0;
      font-size: 1.5rem;
      color: var(--navy);
    }
    .lead,
    .hint {
      margin: 0;
      color: var(--muted);
      font-size: 0.9375rem;
    }
    .hint {
      font-size: 0.875rem;
    }
    .field-icon {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 48px;
      padding: 0 12px;
      border: 1px solid var(--line);
      border-radius: 4px;
      background: #fff;
    }
    .field-icon:focus-within {
      border-color: var(--blue);
      box-shadow: 0 0 0 3px rgb(0 62 170 / 0.12);
    }
    .ico {
      flex: none;
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border-radius: 4px;
      background: var(--yellow);
      color: var(--navy);
    }
    .field-icon input {
      flex: 1;
      min-width: 0;
      height: 46px;
      border: 0;
      outline: none;
      background: transparent;
      font: inherit;
      font-size: 0.9375rem;
      color: var(--navy);
    }
    .link {
      justify-self: center;
      font-size: 0.875rem;
      color: var(--blue);
    }
    .check {
      justify-self: start;
      display: grid;
      place-items: center;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: var(--yellow);
      color: var(--navy);
    }
    @media (max-width: 480px) {
      form,
      .done {
        padding: 28px 20px 32px;
      }
    }
  `,
})
export class PasswordReset {
  /** From the emailed link: `/recuperar-contrasena?token=…`. */
  readonly token = input<string>();

  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly seo = inject(Seo);

  protected readonly email = signal("");
  protected password = "";
  protected confirm = "";

  protected readonly sent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly expired = computed(() => this.error()?.includes("venció") ?? false);

  constructor() {
    effect(() => {
      this.seo.set({
        title: this.token() ? "Elige una nueva contraseña" : "¿Olvidaste la contraseña?",
        description: "Restablece la contraseña de tu cuenta en Mexico Marino.",
        path: "/recuperar-contrasena",
        noindex: true,
      });
    });
  }

  protected async request(): Promise<void> {
    const email = this.email().trim();
    if (!EMAIL.test(email)) return this.error.set("Escribe un correo electrónico válido.");
    await this.run(async () => {
      await this.auth.forgotPassword(email);
      this.email.set(email);
      this.sent.set(true);
    });
  }

  protected async reset(): Promise<void> {
    const token = this.token();
    if (!token) return;
    if (this.password.length < 8) {
      return this.error.set("La contraseña debe tener al menos 8 caracteres.");
    }
    if (this.password !== this.confirm) return this.error.set("Las contraseñas no coinciden.");
    await this.run(async () => {
      await this.auth.resetPassword({ token, password: this.password });
      await this.router.navigateByUrl("/panel");
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await action();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
