import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { Auth, errorTag } from "../../core/auth";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";

/** Change the password (`/account/password`): signs out every other session, keeps this one. */
@Component({
  selector: "app-password-form",
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page narrow">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ m.account.dashboard.title }}</a>
        </p>
        <h1>{{ t.title }}</h1>
        <p class="lead">{{ t.lead }}</p>
      </header>

      <form class="form-card" (ngSubmit)="submit()">
        <label class="field">
          <span>{{ t.current }}</span>
          <input
            class="input"
            type="password"
            name="current"
            autocomplete="current-password"
            required
            maxlength="200"
            [(ngModel)]="current"
          />
        </label>
        <label class="field">
          <span>{{ t.next }}</span>
          <input
            class="input"
            type="password"
            name="next"
            autocomplete="new-password"
            required
            minlength="8"
            maxlength="200"
            [(ngModel)]="next"
          />
          <small class="hint">{{ a.passwordHint }}</small>
        </label>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        @if (saved()) {
          <p class="ok-text" role="status">{{ t.saved }}</p>
        }
        <div class="form-actions">
          <a class="btn btn-outline" [routerLink]="i18n.path('account')">{{
            m.account.actions.toAccount
          }}</a>
          <button class="btn btn-primary" type="submit" [disabled]="busy()">
            {{ busy() ? a.working : t.save }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    .form-page.narrow {
      max-width: 620px;
    }
  `,
})
export class PasswordForm {
  private readonly auth = inject(Auth);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account.auth;
  protected readonly t = this.m.account.password;

  protected current = "";
  protected next = "";
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: this.t.title, noindex: true });
  }

  protected async submit(): Promise<void> {
    this.saved.set(false);
    if (!this.current) {
      this.error.set(this.t.wrong);
      return;
    }
    if (this.next.length < 8 || this.next.length > 200) {
      this.error.set(this.a.passwordHint);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.changePassword({ current: this.current, next: this.next });
      this.current = "";
      this.next = "";
      this.saved.set(true);
    } catch (error) {
      const tag = errorTag(error);
      this.error.set(
        tag === "WrongPassword"
          ? this.t.wrong
          : tag === "TooManyAttempts"
            ? this.t.tooMany
            : tag === "ParseError" || tag === "SchemaError"
              ? this.a.passwordHint
              : this.m.account.errors.generic,
      );
    } finally {
      this.busy.set(false);
    }
  }
}
