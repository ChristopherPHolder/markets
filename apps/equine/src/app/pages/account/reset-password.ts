import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { map } from "rxjs";
import { Auth, errorTag } from "../../core/auth";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";

/**
 * Sets a new password from an emailed link (`?token=…`). That signs out every session of the
 * account, signs in here and goes to the dashboard. A used or expired link says so, with a
 * way to ask for a new one.
 */
@Component({
  selector: "app-reset-password",
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container auth">
      <section class="form-card">
        @if (invalid()) {
          <header>
            <p class="eyebrow">{{ m.site.name }}</p>
            <h1>{{ t.invalidTitle }}</h1>
            <p>{{ t.invalid }}</p>
          </header>
          <a class="btn btn-primary btn-block" [routerLink]="i18n.path('forgot-password')">{{
            t.requestNew
          }}</a>
        } @else {
          <header>
            <p class="eyebrow">{{ m.site.name }}</p>
            <h1>{{ t.title }}</h1>
            <p>{{ t.lead }}</p>
          </header>
          <form class="form-stack" (ngSubmit)="submit()">
            <label class="field">
              <span>{{ t.password }}</span>
              <input
                class="input"
                type="password"
                name="password"
                autocomplete="new-password"
                required
                minlength="8"
                maxlength="200"
                [(ngModel)]="password"
              />
              <small class="hint">{{ a.passwordHint }}</small>
            </label>
            @if (error()) {
              <p class="error-text" role="alert">{{ error() }}</p>
            }
            <button class="btn btn-primary btn-block" type="submit" [disabled]="busy()">
              {{ busy() ? a.working : t.save }}
            </button>
          </form>
        }
        <p class="switch">
          <a class="link" [routerLink]="i18n.path('sign-in')">{{ m.account.forgot.back }}</a>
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
    .switch {
      margin: 0;
      font-size: var(--text-sm);
    }
  `,
})
export class ResetPassword {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account.auth;
  protected readonly t = this.m.account.reset;

  private readonly token = toSignal(
    this.route.queryParamMap.pipe(map((q) => q.get("token") ?? "")),
    { initialValue: this.route.snapshot.queryParamMap.get("token") ?? "" },
  );
  /** The server said the link is used or expired. */
  private readonly rejected = signal(false);
  protected readonly invalid = computed(() => !this.token() || this.rejected());

  protected password = "";
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: this.t.title, noindex: true });
  }

  protected async submit(): Promise<void> {
    if (this.password.length < 8 || this.password.length > 200) {
      this.error.set(this.a.passwordHint);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.resetPassword({ token: this.token(), password: this.password });
      await this.router.navigateByUrl(this.i18n.path("account"));
    } catch (error) {
      const tag = errorTag(error);
      if (tag === "ResetLinkInvalid") {
        this.rejected.set(true);
      } else {
        this.error.set(
          tag === "ParseError" || tag === "SchemaError"
            ? this.a.passwordHint
            : this.m.account.errors.generic,
        );
      }
    } finally {
      this.busy.set(false);
    }
  }
}
