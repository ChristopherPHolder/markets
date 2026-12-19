import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { map } from "rxjs";
import { Auth, errorTag, safeRedirect } from "../../core/auth";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";

/** Sign in, or create an account (`?mode=sign-up`). Then back to `?next`, or the dashboard. */
@Component({
  selector: "app-sign-in",
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container auth">
      <section class="form-card">
        <header>
          <p class="eyebrow">{{ m.site.name }}</p>
          <h1>{{ signingUp() ? a.signUpTitle : a.signInTitle }}</h1>
          <p>{{ signingUp() ? a.signUpLead : a.signInLead }}</p>
        </header>

        <form class="form-stack" (ngSubmit)="submit()">
          @if (signingUp()) {
            <label class="field">
              <span>{{ a.name }}</span>
              <input
                class="input"
                name="name"
                autocomplete="organization"
                required
                minlength="2"
                maxlength="80"
                [placeholder]="a.namePlaceholder"
                [(ngModel)]="name"
              />
            </label>
          }
          <label class="field">
            <span>{{ a.email }}</span>
            <input
              class="input"
              type="email"
              name="email"
              autocomplete="email"
              required
              [(ngModel)]="email"
            />
          </label>
          <label class="field">
            <span>{{ a.password }}</span>
            <input
              class="input"
              type="password"
              name="password"
              required
              [attr.minlength]="signingUp() ? 8 : null"
              [autocomplete]="signingUp() ? 'new-password' : 'current-password'"
              [(ngModel)]="password"
            />
            @if (signingUp()) {
              <small class="hint">{{ a.passwordHint }}</small>
            }
          </label>
          @if (!signingUp()) {
            <a class="link forgot" [routerLink]="i18n.path('forgot-password')">{{
              a.forgotLink
            }}</a>
          }
          @if (error()) {
            <p class="error-text" role="alert">{{ error() }}</p>
          }
          <button class="btn btn-primary btn-block" type="submit" [disabled]="busy()">
            {{ busy() ? a.working : signingUp() ? a.signUp : a.signIn }}
          </button>
        </form>

        <p class="switch">
          @if (signingUp()) {
            {{ a.haveAccount }}
            <a
              class="link"
              [routerLink]="[]"
              [queryParams]="{ mode: null }"
              queryParamsHandling="merge"
              >{{ a.signIn }}</a
            >
          } @else {
            {{ a.noAccount }}
            <a
              class="link"
              [routerLink]="[]"
              [queryParams]="{ mode: 'sign-up' }"
              queryParamsHandling="merge"
              >{{ a.signUp }}</a
            >
          }
        </p>
        <p class="hint">{{ a.marketplace }}</p>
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
    .forgot {
      justify-self: start;
      margin-block-start: -6px;
      font-size: var(--text-sm);
    }
    .switch {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
  `,
})
export class SignIn {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account.auth;

  private readonly query = toSignal(this.route.queryParamMap.pipe(map((q) => q)), {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly signingUp = computed(() => this.query().get("mode") === "sign-up");
  private readonly next = computed(() =>
    safeRedirect(this.query().get("next"), this.i18n.path("account")),
  );

  protected name = "";
  protected email = "";
  protected password = "";
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const seo = inject(Seo);
    effect(() =>
      seo.set({ title: this.signingUp() ? this.a.signUp : this.a.signIn, noindex: true }),
    );
    // Already signed in: straight on.
    effect(() => {
      if (this.auth.user() && !this.busy()) void this.router.navigateByUrl(this.next());
    });
    // A new mode starts without the other one's error.
    effect(() => {
      this.signingUp();
      this.error.set(null);
    });
  }

  protected async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      if (this.signingUp()) {
        await this.auth.signUp({
          name: this.name.trim(),
          email: this.email.trim(),
          password: this.password,
        });
      } else {
        await this.auth.signIn({ email: this.email.trim(), password: this.password });
      }
      await this.router.navigateByUrl(this.next());
    } catch (error) {
      const tag = errorTag(error);
      this.error.set(
        tag === "Unauthorized"
          ? this.a.wrong
          : tag === "TooManyAttempts"
            ? this.a.tooMany
            : tag === "Conflict"
              ? this.a.taken
              : tag === "ParseError" || tag === "SchemaError" || tag === "InvalidInput"
                ? this.a.invalid
                : this.m.account.errors.generic,
      );
    } finally {
      this.busy.set(false);
    }
  }
}
