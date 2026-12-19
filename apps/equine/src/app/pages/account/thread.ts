import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import type { EnquiryThread } from "../../../../shared/buyers";
import { MAX_MESSAGE } from "../../../../shared/limits";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { SizedPipe } from "../../core/image";
import { isNotFound } from "../../core/not-found";
import { Seo } from "../../core/seo";
import { Unread } from "../../core/unread";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { AccountNav } from "./account-nav";
import { saveError } from "./shared";

/** One conversation between a buyer and a seller, for either of them, with a reply box. */
@Component({
  selector: "app-thread",
  imports: [FormsModule, RouterLink, Icon, SizedPipe, AccountNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <app-account-nav />
      <a class="back" [routerLink]="i18n.path('account', 'messages')" [queryParams]="backQuery()">
        <app-icon name="arrow-left" [size]="16" /> {{ b.back }}
      </a>

      @if (thread(); as t) {
        <header class="head">
          <a class="subject" [routerLink]="i18n.path(t.subjectPath)">
            <span class="thumb">
              @if (t.image) {
                <img [src]="t.image | sized: 500" alt="" />
              } @else {
                <app-icon [name]="t.kind === 'shop' ? 'tent' : 'image'" [size]="18" />
              }
            </span>
            <span>
              <span class="eyebrow">{{ b.about }}</span>
              <strong>{{ t.subjectTitle }}</strong>
            </span>
          </a>
          <div class="who">
            @if (t.role === "seller") {
              <p class="eyebrow">{{ b.buyer }}</p>
              <p class="name">{{ t.buyerName }}</p>
              @if (t.buyerEmail) {
                <p>
                  <a class="link" [href]="'mailto:' + t.buyerEmail">{{ t.buyerEmail }}</a>
                </p>
              }
              @if (t.buyerPhone) {
                <p>
                  <a class="link" [href]="'tel:' + t.buyerPhone">{{ t.buyerPhone }}</a>
                </p>
              }
            } @else {
              <p class="eyebrow">{{ b.seller }}</p>
              <p class="name">
                @if (t.sellerSlug && t.kind !== "shop") {
                  <a class="link" [routerLink]="i18n.path('stables', t.sellerSlug)">{{
                    t.sellerName
                  }}</a>
                } @else {
                  {{ t.sellerName }}
                }
              </p>
            }
          </div>
        </header>

        @if (t.demo) {
          <p class="notice">{{ b.demoThread }}</p>
        }

        <ol class="messages">
          @for (msg of t.messages; track msg.id) {
            <li [class.mine]="msg.author === t.role">
              <p class="meta">
                <strong>{{ msg.author === t.role ? b.you : t.otherName }}</strong>
                <time [attr.datetime]="msg.createdAt">{{ when(msg.createdAt) }}</time>
              </p>
              <p class="body">{{ msg.body }}</p>
            </li>
          }
        </ol>

        @if (!t.demo) {
          <form class="form-card reply" (ngSubmit)="send(t)">
            <label class="field">
              <span>{{ b.reply }}</span>
              <textarea
                class="input"
                name="reply"
                rows="4"
                required
                [maxlength]="max"
                [placeholder]="b.replyPlaceholder"
                [ngModel]="draft()"
                (ngModelChange)="draft.set($event)"
              ></textarea>
            </label>
            @if (t.role === "seller" && t.guest) {
              <p class="hint">{{ b.guestBuyer }}</p>
            }
            @if (error()) {
              <p class="error-text" role="alert">{{ error() }}</p>
            }
            <div class="send">
              <button class="btn btn-dark" type="submit" [disabled]="busy() || !draft().trim()">
                <app-icon name="message" [size]="16" /> {{ b.send }}
              </button>
            </div>
          </form>
        }
      } @else if (missing()) {
        <p class="empty">{{ b.notFound }}</p>
      } @else {
        <div class="skeleton" style="height: 320px"></div>
      }
    </div>
  `,
  styles: `
    .back {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-block-end: 16px;
      font-size: var(--text-sm);
      font-weight: 500;
      color: var(--muted);
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px 24px;
      margin-block-end: 20px;
    }
    .subject {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }
    .subject strong {
      display: block;
      font-family: var(--font-display);
      font-size: 1.6rem;
      font-weight: 400;
      line-height: 1.15;
    }
    .subject:hover strong {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 4px;
    }
    .subject .eyebrow {
      display: block;
      margin: 0;
    }
    .thumb {
      flex: none;
      display: grid;
      place-items: center;
      width: 84px;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: var(--radius-sm);
      background: var(--surface);
      color: var(--muted);
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .who p {
      margin: 0;
      font-size: var(--text-sm);
      overflow-wrap: anywhere;
    }
    .who .eyebrow {
      margin-block-end: 2px;
    }
    .who .name {
      font-weight: 600;
      font-size: var(--text-md);
    }
    .notice {
      margin-block-end: 20px;
    }
    .messages {
      display: grid;
      gap: 12px;
      margin: 0 0 20px;
      padding: 0;
      list-style: none;
    }
    .messages li {
      max-width: min(560px, 88%);
      padding: 12px 16px;
      border: 1px solid var(--line);
      border-radius: 16px 16px 16px 4px;
      background: var(--card);
    }
    .messages li.mine {
      justify-self: end;
      border-color: transparent;
      border-radius: 16px 16px 4px 16px;
      background: var(--brand-50);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 10px;
      margin: 0 0 4px;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .meta strong {
      color: var(--ink-2);
    }
    .body {
      margin: 0;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
    .reply {
      gap: 12px;
    }
    .reply textarea {
      min-height: 110px;
    }
    .send {
      display: flex;
      justify-content: flex-end;
    }
    .empty {
      color: var(--muted);
    }
  `,
})
export class Thread {
  /** From the URL, via the router's input binding. */
  readonly id = input.required<string>();

  private readonly api = inject(Api);
  private readonly unread = inject(Unread);
  protected readonly i18n = inject(I18n);
  protected readonly b = this.i18n.m.buyer.messages;
  protected readonly max = MAX_MESSAGE;
  private readonly times = new Intl.DateTimeFormat(this.i18n.locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  private readonly loaded = apiResource({
    params: () => {
      const id = Number(this.id());
      return Number.isInteger(id) && id > 0 ? id : undefined;
    },
    load: (client, id) => client.buyer.thread({ params: { id } }),
  });
  /** The conversation, updated in place after a reply. */
  protected readonly thread = linkedSignal<EnquiryThread | undefined>(() => this.loaded.data());
  protected readonly missing = computed(
    () => isNotFound(this.loaded.error()) || !Number.isInteger(Number(this.id())),
  );
  protected readonly backQuery = computed(() => ({
    box: this.thread()?.role === "buyer" ? "sent" : null,
  }));

  protected readonly draft = signal("");
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      const t = this.thread();
      seo.set({ title: t ? `${t.subjectTitle} · ${this.b.title}` : this.b.title, noindex: true });
    });
    // Opening it marked it read: update the badges.
    effect(() => {
      if (this.loaded.data()) this.unread.reload();
    });
  }

  protected when(iso: string): string {
    return this.times.format(new Date(iso));
  }

  protected async send(t: EnquiryThread): Promise<void> {
    const message = this.draft().trim();
    if (!message) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const updated = await this.api.run((c) =>
        c.buyer.reply({ params: { id: t.id }, payload: { message } }),
      );
      this.thread.set(updated);
      this.draft.set("");
    } catch (error) {
      this.error.set(saveError(this.i18n.m, error));
    } finally {
      this.busy.set(false);
    }
  }
}
