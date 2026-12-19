import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { map } from "rxjs";
import { apiResource } from "../../core/api-resource";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { AccountNav } from "./account-nav";
import { MessageRows } from "./message-rows";

/**
 * The inbox: enquiries buyers sent about what the signed-in seller sells, and the enquiries
 * they sent as a buyer (`?box=sent`).
 */
@Component({
  selector: "app-messages",
  imports: [RouterLink, AccountNav, MessageRows],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <app-account-nav />
      <header class="page-head">
        <h1>{{ b.title }}</h1>
        <p class="lead">{{ b.lead }}</p>
      </header>

      <div class="boxes" role="tablist">
        <a
          role="tab"
          [routerLink]="[]"
          [queryParams]="{ box: null }"
          [class.on]="box() === 'received'"
          [attr.aria-selected]="box() === 'received'"
          >{{ b.received }}
          @if (unreadCounts().received) {
            <span class="n">{{ unreadCounts().received }}</span>
          }
        </a>
        <a
          role="tab"
          [routerLink]="[]"
          [queryParams]="{ box: 'sent' }"
          [class.on]="box() === 'sent'"
          [attr.aria-selected]="box() === 'sent'"
          >{{ b.sent }}
          @if (unreadCounts().sent) {
            <span class="n">{{ unreadCounts().sent }}</span>
          }
        </a>
      </div>

      <section class="form-card" role="tabpanel">
        @if (inbox.data(); as data) {
          @let threads = box() === "sent" ? data.sent : data.received;
          @if (threads.length) {
            <app-message-rows [threads]="threads" />
          } @else {
            <p class="empty">{{ box() === "sent" ? b.emptySent : b.emptyReceived }}</p>
          }
        } @else {
          <div class="skeleton" style="height: 160px"></div>
        }
      </section>
    </div>
  `,
  styles: `
    .boxes {
      display: flex;
      gap: 4px;
      margin-block-end: 12px;
      border-block-end: 1px solid var(--line);
    }
    .boxes a {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-block-end: -1px;
      padding: 10px 14px;
      border-block-end: 2px solid transparent;
      font-weight: 500;
      color: var(--muted);
    }
    .boxes a.on {
      border-block-end-color: var(--ink);
      color: var(--ink);
      font-weight: 600;
    }
    .n {
      display: grid;
      place-items: center;
      min-width: 20px;
      height: 20px;
      padding-inline: 6px;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: 0.7rem;
      font-weight: 700;
    }
    .empty {
      margin: 0;
      color: var(--muted);
    }
  `,
})
export class Messages {
  protected readonly i18n = inject(I18n);
  protected readonly b = this.i18n.m.buyer.messages;
  protected readonly box = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map((params) => (params.get("box") === "sent" ? "sent" : "received")),
    ),
    { initialValue: "received" as const },
  );
  protected readonly inbox = apiResource({
    params: () => ({}),
    load: (client) => client.buyer.inbox(),
  });
  /** Unread messages in each box. */
  protected readonly unreadCounts = computed(() => {
    const data = this.inbox.data();
    const sum = (list: ReadonlyArray<{ readonly unread: number }>) =>
      list.reduce((n, t) => n + t.unread, 0);
    return { received: sum(data?.received ?? []), sent: sum(data?.sent ?? []) };
  });

  constructor() {
    inject(Seo).set({ title: this.b.title, noindex: true });
  }
}
