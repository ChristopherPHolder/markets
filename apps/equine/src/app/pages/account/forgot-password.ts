import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { Auth, errorTag } from "../../core/auth";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";

/**
 * Asks for a password reset link. The answer is the same whether or not the email has an
 * account, so the page can't be used to find out who has one.
 */
@Component({
  selector: "app-forgot-password",
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container auth">
      <section class="form-card">
        <header>
          <p class="eyebrow">{{ m.site.name }}</p>
          <h1>{{ sent() ? t.sentTitle : t.title }}</h1>
          @if (!sent()) {
            <p>{{ t.lead }}</p>
          }
        </header>

        @if (sent()) {
          <p class="ok-text" role="status">{{ t.sent }}</p>
        } @else {
          <form class="form-stack" (ngSubmit)="submit()">
            <label class="field">
              <span>{{ a.email }}</span>
              <input
                class="input"
                type="email"
                name="email"
                autocomplete="email"
                required
                maxlength="200"
                [(ngModel)]="email"
              />
            </label>
            @if (error()) {
              <p class="error-text" role="alert">{{ error() }}</p>
            }
            <button class="btn btn-primary btn-block" type="submit" [disabled]="busy()">
              {{ busy() ? a.working : t.send }}
            </button>
          </form>
        }

        <p class="switch">
          <a class="link" [routerLink]="i18n.path('sign-in')">{{ t.back }}</a>
        </p>
      </section>
    </div>
  `,
  styles: `
    .auth {
      display: grid;
      justify-items: center;
      padding-block: clamp(32px, 7vw, 96px);
    }
    .form-card {
      width: min(100%, 460px);
    }
    h1 {
      font-size: var(--display-sm);
    }
    .ok-text {
      font-size: var(--text-base);
      line-height: 1.55;
    }
    .switch {
      margin: 0;
      font-size: var(--text-sm);
    }
  `,
})
export class ForgotPassword {
  private readonly auth = inject(Auth);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account.auth;
  protected readonly t = this.m.account.forgot;

  protected email = "";
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: this.t.title, noindex: true });
  }

  protected async submit(): Promise<void> {
    const email = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.error.set(this.m.account.errors.invalid);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.forgotPassword(email);
      this.sent.set(true);
    } catch (error) {
      const tag = errorTag(error);
      this.error.set(
        tag === "TooManyAttempts"
          ? this.t.tooMany
          : tag === "ParseError" || tag === "SchemaError"
            ? this.m.account.errors.invalid
            : this.m.account.errors.generic,
      );
    } finally {
      this.busy.set(false);
    }
  }
}
