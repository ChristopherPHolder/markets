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
import type { AccountType } from "../../../shared/domain";
import { Auth, errorMessage, safeRedirect } from "../core/auth";
import { Seo } from "../core/seo";
import { Icon } from "../ui/icon";

const COUNTRY_CODES = [
  { code: "+52", label: "🇲🇽 +52" },
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+34", label: "🇪🇸 +34" },
  { code: "+502", label: "🇬🇹 +502" },
  { code: "+501", label: "🇧🇿 +501" },
  { code: "+57", label: "🇨🇴 +57" },
  { code: "+54", label: "🇦🇷 +54" },
  { code: "+56", label: "🇨🇱 +56" },
] as const;

const ACCOUNT_TYPES: ReadonlyArray<{ value: AccountType; label: string }> = [
  { value: "particular", label: "Particular" },
  { value: "empresarial", label: "Empresarial" },
  { value: "broker", label: "Broker" },
  { value: "distribuidor", label: "Distribuidor" },
];

@Component({
  selector: "app-login",
  imports: [FormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <div class="card">
        @if (auth.user(); as user) {
          <div class="signed-in">
            <h1>Hola, {{ user.name }}</h1>
            <p>Ya iniciaste sesión con {{ user.email }}.</p>
            <a class="btn btn-primary btn-block" [routerLink]="next()">Continuar</a>
            <button type="button" class="btn btn-outline btn-block" (click)="logout()">
              Cerrar sesión
            </button>
          </div>
        } @else {
          <div class="tabs" role="tablist" aria-label="Acceso">
            <a
              role="tab"
              id="tab-login"
              [attr.aria-selected]="mode() === 'login'"
              aria-controls="panel-login"
              [class.active]="mode() === 'login'"
              routerLink="."
              [queryParams]="{ tab: 'login' }"
              queryParamsHandling="merge"
              >Login</a
            >
            <a
              role="tab"
              id="tab-register"
              [attr.aria-selected]="mode() === 'register'"
              aria-controls="panel-register"
              [class.active]="mode() === 'register'"
              routerLink="."
              [queryParams]="{ tab: 'register' }"
              queryParamsHandling="merge"
              >Regístrate</a
            >
          </div>

          @if (mode() === "login") {
            <form
              id="panel-login"
              role="tabpanel"
              aria-labelledby="tab-login"
              #loginForm="ngForm"
              (ngSubmit)="login(loginForm.valid)"
              novalidate
            >
              <h1 class="sr-only">Iniciar sesión</h1>
              <label class="field-icon">
                <span class="ico"><app-icon name="mail" [size]="16" /></span>
                <span class="sr-only">Correo electrónico</span>
                <input
                  type="email"
                  name="email"
                  placeholder="E-mail*"
                  autocomplete="email"
                  required
                  [(ngModel)]="email"
                />
              </label>
              <label class="field-icon">
                <span class="ico"><app-icon name="lock" [size]="16" /></span>
                <span class="sr-only">Contraseña</span>
                <input
                  type="password"
                  name="password"
                  placeholder="Contraseña*"
                  autocomplete="current-password"
                  required
                  [(ngModel)]="password"
                />
              </label>
              <a class="forgot" routerLink="/recuperar-contrasena">¿Olvidaste la contraseña?</a>
              @if (error()) {
                <p class="form-error" role="alert">{{ error() }}</p>
              }
              <button class="btn btn-primary btn-block" [disabled]="busy()">
                {{ busy() ? "Entrando…" : "Iniciar sesión" }}
              </button>
              <p class="switch">
                ¿No tienes cuenta?
                <a routerLink="." [queryParams]="{ tab: 'register' }" queryParamsHandling="merge"
                  >Regístrate</a
                >
              </p>
            </form>
          } @else {
            <form
              id="panel-register"
              role="tabpanel"
              aria-labelledby="tab-register"
              #registerForm="ngForm"
              (ngSubmit)="register(registerForm.valid)"
              novalidate
            >
              <h1 class="sr-only">Crear una cuenta</h1>
              <label class="field-icon">
                <span class="ico"><app-icon name="user" [size]="16" /></span>
                <span class="sr-only">Nombre</span>
                <input
                  name="name"
                  placeholder="Nombre de usuario*"
                  autocomplete="name"
                  required
                  minlength="2"
                  maxlength="120"
                  [(ngModel)]="name"
                />
              </label>
              <label class="field-icon">
                <span class="ico"><app-icon name="mail" [size]="16" /></span>
                <span class="sr-only">Correo electrónico</span>
                <input
                  type="email"
                  name="email"
                  placeholder="E-mail*"
                  autocomplete="email"
                  required
                  email
                  [(ngModel)]="email"
                />
              </label>
              <div class="field-icon">
                <span class="ico"><app-icon name="phone" [size]="16" /></span>
                <label class="sr-only" for="reg-country">Código de país</label>
                <select id="reg-country" name="country" class="country" [(ngModel)]="country">
                  @for (c of countryCodes; track c.code) {
                    <option [value]="c.code">{{ c.label }}</option>
                  }
                </select>
                <label class="sr-only" for="reg-phone">Teléfono</label>
                <input
                  id="reg-phone"
                  type="tel"
                  name="phone"
                  placeholder="Teléfono*"
                  autocomplete="tel-national"
                  inputmode="tel"
                  required
                  pattern="[0-9 ()-]{7,20}"
                  [(ngModel)]="phone"
                />
              </div>
              <label class="check">
                <input type="checkbox" name="whatsapp" [(ngModel)]="whatsapp" />
                Habilitar contacto vía WhatsApp
              </label>
              <label class="field-icon">
                <span class="ico"><app-icon name="lock" [size]="16" /></span>
                <span class="sr-only">Contraseña</span>
                <input
                  type="password"
                  name="password"
                  placeholder="Contraseña* (mínimo 8 caracteres)"
                  autocomplete="new-password"
                  required
                  minlength="8"
                  [(ngModel)]="password"
                />
              </label>
              <div class="field-icon">
                <span class="ico"><app-icon name="id" [size]="16" /></span>
                <label class="sr-only" for="reg-type">Tipo de cuenta</label>
                <select id="reg-type" name="accountType" [(ngModel)]="accountType">
                  @for (t of accountTypes; track t.value) {
                    <option [value]="t.value">{{ t.label }}</option>
                  }
                </select>
              </div>
              <label class="check">
                <input type="checkbox" name="terms" required [(ngModel)]="acceptTerms" />
                <span
                  >Acepto todas las
                  <a routerLink="/terminos-aviso" target="_blank">Políticas de privacidad</a></span
                >
              </label>
              <label class="check">
                <input type="checkbox" name="marketing" [(ngModel)]="marketing" />
                Estoy de acuerdo en recibir información promocional y relevante al sitio a mi correo
                electrónico.
              </label>
              @if (error()) {
                <p class="form-error" role="alert">{{ error() }}</p>
              }
              <button class="btn btn-primary btn-block" [disabled]="busy()">
                {{ busy() ? "Creando cuenta…" : "Regístrate" }}
              </button>
            </form>
          }
        }
      </div>
    </section>
  `,
  styles: `
    .hero {
      display: grid;
      /* An explicit column: an auto one grows to the form's content and pushes the card
         off narrow screens. */
      grid-template-columns: minmax(0, 384px);
      justify-content: center;
      padding: 48px 16px 64px;
      background:
        linear-gradient(rgb(18 37 98 / 0.55), rgb(18 37 98 / 0.55)),
        url("/images/contacto-velero.webp") center / cover;
      min-height: 640px;
    }
    .card {
      width: 100%;
      align-self: start;
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 20px 50px rgb(0 0 0 / 0.25);
    }
    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      margin-top: -1px;
    }
    .tabs a {
      padding: 16px;
      text-align: center;
      background: var(--mist);
      color: var(--navy);
      font-weight: 500;
      text-decoration: none;
      border-radius: 8px 8px 0 0;
    }
    .tabs a.active {
      background: #fff;
      font-weight: 600;
    }
    form,
    .signed-in {
      display: grid;
      gap: 14px;
      padding: 32px 40px 40px;
    }
    .signed-in h1 {
      margin: 0;
      font-size: 1.5rem;
    }
    .signed-in p {
      margin: 0 0 8px;
      color: var(--muted);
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
    .field-icon input,
    .field-icon select {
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
    .field-icon input::placeholder {
      color: var(--navy);
      opacity: 0.85;
    }
    .field-icon .country {
      flex: none;
      width: auto;
      padding-right: 4px;
    }
    .check {
      display: flex;
      align-items: start;
      gap: 8px;
      font-size: 0.875rem;
      color: var(--navy);
      line-height: 1.5;
    }
    .check input {
      margin-top: 3px;
      accent-color: var(--yellow);
      width: 16px;
      height: 16px;
      flex: none;
    }
    .check a {
      color: #d9a800;
      font-weight: 500;
    }
    .forgot {
      justify-self: end;
      margin-top: -4px;
      font-size: 0.875rem;
      color: var(--blue);
    }
    .switch {
      margin: 4px 0 0;
      text-align: center;
      font-size: 0.875rem;
      color: var(--muted);
    }
    .switch a {
      color: var(--blue);
      font-weight: 600;
    }
    .form-error {
      margin: 0;
    }
    @media (max-width: 420px) {
      form,
      .signed-in {
        padding: 24px 20px 28px;
      }
    }
  `,
})
export class Login {
  readonly tab = input<string | undefined>();
  readonly redirect = input<string | undefined>();

  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly seo = inject(Seo);

  protected readonly countryCodes = COUNTRY_CODES;
  protected readonly accountTypes = ACCOUNT_TYPES;
  protected readonly mode = computed(() => (this.tab() === "register" ? "register" : "login"));
  protected readonly next = computed(() => safeRedirect(this.redirect()));

  protected name = "";
  protected email = "";
  protected password = "";
  protected country = "+52";
  protected phone = "";
  protected whatsapp = false;
  protected accountType: AccountType = "particular";
  protected acceptTerms = false;
  protected marketing = false;

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.mode();
      this.error.set(null);
    });
    effect(() => {
      this.seo.set({
        title: this.mode() === "register" ? "Regístrate" : "Iniciar sesión",
        description: "Inicia sesión o crea tu cuenta en Mexico Marino para publicar tus anuncios.",
        path: "/login-and-register",
        noindex: true,
      });
    });
  }

  protected async login(valid: boolean | null): Promise<void> {
    if (!valid) return this.error.set("Escribe tu correo electrónico y tu contraseña.");
    await this.submit(() => this.auth.login({ email: this.email, password: this.password }));
  }

  protected async register(valid: boolean | null): Promise<void> {
    if (!this.acceptTerms) return this.error.set("Debes aceptar las políticas de privacidad.");
    if (!valid) {
      return this.error.set(
        "Revisa los campos: nombre, correo válido, teléfono y una contraseña de al menos 8 caracteres.",
      );
    }
    const digits = this.phone.replace(/\D/g, "");
    await this.submit(() =>
      this.auth.register({
        name: this.name,
        email: this.email,
        password: this.password,
        phone: digits ? `${this.country} ${digits}` : null,
        whatsapp: this.whatsapp,
        accountType: this.accountType,
        acceptTerms: true,
        marketing: this.marketing,
      }),
    );
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
  }

  private async submit(action: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await action();
      this.password = "";
      await this.router.navigateByUrl(this.next());
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
