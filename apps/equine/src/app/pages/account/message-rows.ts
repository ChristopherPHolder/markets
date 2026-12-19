import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { EnquirySummary } from "../../../../shared/buyers";
import { SizedPipe } from "../../core/image";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";

/** Conversations in a list: who, about what, the last message, and how many are unread. */
@Component({
  selector: "app-message-rows",
  imports: [RouterLink, Icon, SizedPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="threads">
      @for (t of threads(); track t.id) {
        <li>
          <a
            class="thread"
            [class.unread]="t.unread"
            [routerLink]="i18n.path('account', 'messages', '' + t.id)"
          >
            <span class="thumb">
              @if (t.image) {
                <img [src]="t.image | sized: 500" alt="" loading="lazy" />
              } @else {
                <app-icon [name]="t.kind === 'shop' ? 'tent' : 'image'" [size]="18" />
              }
            </span>
            <span class="info">
              <span class="top">
                <strong class="who">{{ t.otherName }}</strong>
                <time class="when" [attr.datetime]="t.lastMessageAt">{{
                  i18n.date(t.lastMessageAt)
                }}</time>
              </span>
              <span class="about">{{ t.subjectTitle }}</span>
              <span class="last">
                @if (t.lastAuthor === t.role) {
                  <span class="you">{{ b.you }}:</span>
                }
                {{ t.lastMessage }}
              </span>
              @if (t.demo) {
                <span class="badge sample">{{ b.demo }}</span>
              }
            </span>
            @if (t.unread) {
              <span class="n" [attr.aria-label]="b.unread(t.unread)">{{ t.unread }}</span>
            }
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    .threads {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li + li {
      border-block-start: 1px solid var(--line);
    }
    .thread {
      display: grid;
      grid-template-columns: 64px minmax(0, 1fr) auto;
      align-items: center;
      gap: 14px;
      padding: 12px 8px;
      margin-inline: -8px;
      border-radius: var(--radius-sm);
      transition: background-color 0.2s;
    }
    .thread:hover {
      background: var(--surface);
    }
    .thumb {
      display: grid;
      place-items: center;
      width: 64px;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: var(--radius-xs);
      background: var(--surface);
      color: var(--muted);
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .info {
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
    }
    .who {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }
    .unread .who {
      font-weight: 700;
    }
    .when {
      flex: none;
      font-size: var(--text-xs);
      color: var(--muted);
    }
    .about {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: var(--text-sm);
      font-weight: 600;
      color: var(--ink-2);
    }
    .last {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .unread .last {
      color: var(--ink);
    }
    .you {
      font-weight: 600;
    }
    .badge {
      justify-self: start;
      margin-block-start: 4px;
      border: 1px solid var(--line-strong);
    }
    .n {
      display: grid;
      place-items: center;
      min-width: 22px;
      height: 22px;
      padding-inline: 6px;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
    }
  `,
})
export class MessageRows {
  readonly threads = input.required<ReadonlyArray<EnquirySummary>>();
  protected readonly i18n = inject(I18n);
  protected readonly b = this.i18n.m.buyer.messages;
}
