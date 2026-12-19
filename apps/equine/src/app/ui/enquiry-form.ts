import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import type { EnquiryKind, EnquirySent } from "../../../shared/buyers";
import { MAX_MESSAGE } from "../../../shared/limits";
import { Api } from "../core/api";
import { Auth, errorTag } from "../core/auth";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

/** Which quick questions to offer. */
export type EnquiryTopic = "horse" | "transport" | "stud" | "shop";

/**
 * A message to the seller of a listing, the stable of a horse, or a village stand. Equine
 * only passes it on. Signed-in buyers write as their account and follow the replies in
 * their messages; anyone else can write too, and gets the reply by email.
 */
@Component({
  selector: "app-enquiry-form",
  imports: [FormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="title">{{ e.titles[kind()] }}</h2>
    @if (own()) {
      <p class="note">{{ e.own }}</p>
    } @else if (sent(); as done) {
      <div class="done" role="status">
        <app-icon name="check" [size]="20" />
        <div>
          @if (done.demo) {
            <p>
              <strong>{{ e.demoSent }}</strong>
            </p>
          } @else {
            <p>
              <strong>{{ e.sent(seller()) }}</strong>
            </p>
            @if (done.threadId === null) {
              <p class="muted">{{ e.sentGuest }}</p>
            }
          }
          <p class="links">
            @if (done.threadId !== null) {
              <a class="link" [routerLink]="i18n.path('account', 'messages', '' + done.threadId)">{{
                e.openThread
              }}</a>
            }
            <button class="link" type="button" (click)="again()">{{ e.another }}</button>
          </p>
        </div>
      </div>
    } @else {
      <p class="lead">{{ e.lead(seller()) }}</p>
      @if (demo()) {
        <p class="notice">{{ e.demo }}</p>
      }
      <form class="form" (ngSubmit)="send()" novalidate>
        <div class="chips" role="group" [attr.aria-label]="e.quick">
          @for (chip of chips(); track chip) {
            <button
              class="pill"
              type="button"
              [class.on]="message().includes(chip)"
              (click)="addChip(chip)"
            >
              {{ chip }}
            </button>
          }
        </div>
        <label class="field">
          <span>{{ e.message }}</span>
          <textarea
            class="input"
            name="message"
            rows="4"
            required
            [maxlength]="max"
            [ngModel]="message()"
            (ngModelChange)="message.set($event)"
          ></textarea>
        </label>
        <div class="row">
          <label class="field">
            <span>{{ e.name }}</span>
            <input
              class="input"
              name="name"
              autocomplete="name"
              required
              maxlength="80"
              [ngModel]="name()"
              (ngModelChange)="name.set($event)"
            />
          </label>
          <label class="field">
            <span>{{ e.phone }}</span>
            <input
              class="input"
              name="phone"
              type="tel"
              autocomplete="tel"
              maxlength="40"
              [ngModel]="phone()"
              (ngModelChange)="phone.set($event)"
            />
          </label>
        </div>
        @if (user(); as u) {
          <p class="hint">{{ e.signedIn(u.email) }}</p>
        } @else {
          <label class="field">
            <span>{{ e.email }}</span>
            <input
              class="input"
              name="email"
              type="email"
              autocomplete="email"
              required
              maxlength="200"
              [ngModel]="email()"
              (ngModelChange)="email.set($event)"
            />
          </label>
        }
        <!-- People never see this field; bots fill it in, and their messages are dropped. -->
        <label class="trap" aria-hidden="true">
          Website
          <input
            name="website"
            tabindex="-1"
            autocomplete="off"
            [ngModel]="website()"
            (ngModelChange)="website.set($event)"
          />
        </label>
        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }
        <button class="btn btn-dark btn-block" type="submit" [disabled]="busy()">
          <app-icon name="message" [size]="16" /> {{ busy() ? e.sending : e.send }}
        </button>
        <p class="hint">
          {{ e.privacy }}
          @if (!user()) {
            <a class="link" [routerLink]="i18n.path('sign-in')" [queryParams]="{ next: here() }">{{
              e.guest
            }}</a>
          }
        </p>
      </form>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 12px;
    }
    .title {
      margin: 0;
      font-size: 1.35rem;
    }
    .lead,
    .note {
      margin: 0;
      font-size: var(--text-sm);
      color: var(--ink-2);
    }
    .form {
      display: grid;
      gap: 12px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chips .pill {
      padding: 6px 12px;
      font-size: var(--text-xs);
      white-space: normal;
      text-align: start;
    }
    .row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
      gap: 12px;
    }
    textarea.input {
      min-height: 110px;
    }
    .trap {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .hint .link {
      display: inline;
      margin-inline-start: 4px;
    }
    .done {
      display: flex;
      gap: 12px;
      padding: 14px 16px;
      border-radius: var(--radius-sm);
      background: var(--brand-50);
      color: var(--brand);
    }
    .done p {
      margin: 0;
    }
    .done .muted {
      margin-block-start: 4px;
      font-size: var(--text-sm);
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      margin-block-start: 8px !important;
    }
    button.link {
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      cursor: pointer;
    }
  `,
})
export class EnquiryForm {
  readonly kind = input.required<EnquiryKind>();
  readonly slug = input.required<string>();
  /** For a horse: its stable's slug. */
  readonly parent = input<string | undefined>(undefined);
  readonly topic = input.required<EnquiryTopic>();
  /** Who gets the message. */
  readonly seller = input.required<string>();
  /** The seller's store, to tell when it's the visitor's own. */
  readonly sellerSlug = input<string | null>(null);
  /** The seller is fictional (demo data): the message is kept but not delivered. */
  readonly demo = input(false);

  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly e = this.i18n.m.buyer.enquiry;
  protected readonly user = inject(Auth).user;
  protected readonly max = MAX_MESSAGE;

  protected readonly chips = computed(() => this.e.chips[this.topic()]);
  protected readonly own = computed(() => {
    const slug = this.sellerSlug();
    return slug !== null && this.user()?.slug === slug;
  });

  protected readonly name = linkedSignal(() => this.user()?.name ?? "");
  protected readonly email = linkedSignal(() => this.user()?.email ?? "");
  protected readonly phone = signal("");
  protected readonly message = signal("");
  protected readonly website = signal("");
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sent = signal<EnquirySent | null>(null);

  protected here(): string {
    return this.router.url;
  }

  protected addChip(chip: string): void {
    const current = this.message().trim();
    if (current.includes(chip)) return;
    this.message.set(current ? `${current}\n${chip}` : chip);
  }

  protected again(): void {
    this.sent.set(null);
    this.message.set("");
  }

  protected async send(): Promise<void> {
    const message = this.message().trim();
    const name = this.name().trim();
    const email = this.email().trim();
    if (!message || !name || (!this.user() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      this.error.set(this.e.invalid);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const sent = await this.api.run((c) =>
        c.buyers.enquire({
          payload: {
            kind: this.kind(),
            slug: this.slug(),
            ...(this.parent() ? { parent: this.parent() } : {}),
            name,
            email,
            phone: this.phone().trim() || null,
            message,
            ...(this.website() ? { website: this.website() } : {}),
          },
        }),
      );
      this.sent.set(sent);
      this.message.set("");
    } catch (error) {
      const tag = errorTag(error);
      this.error.set(
        tag === "TooManyAttempts"
          ? this.e.tooMany
          : tag === "NotFound"
            ? this.e.notFound
            : tag === "InvalidInput" || tag === "SchemaError" || tag === "ParseError"
              ? this.e.invalid
              : this.i18n.m.account.errors.generic,
      );
    } finally {
      this.busy.set(false);
    }
  }
}
