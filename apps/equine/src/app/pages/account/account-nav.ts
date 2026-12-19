import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { Unread } from "../../core/unread";
import { Watchlist } from "../../core/watchlist";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";

/** The account's sections: what you sell, your messages, your watchlist and saved searches. */
@Component({
  selector: "app-account-nav",
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="tabs" [attr.aria-label]="b.nav.account">
      <a
        [routerLink]="i18n.path('account')"
        routerLinkActive="on"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
      >
        <app-icon name="dashboard" [size]="16" /> {{ b.nav.selling }}
      </a>
      <a
        [routerLink]="i18n.path('account', 'messages')"
        routerLinkActive="on"
        ariaCurrentWhenActive="page"
      >
        <app-icon name="message" [size]="16" /> {{ b.nav.messages }}
        @if (unread.total()) {
          <span class="n" [attr.aria-label]="b.messages.unread(unread.total())">{{
            unread.total()
          }}</span>
        }
      </a>
      <a [routerLink]="i18n.path('watchlist')" routerLinkActive="on" ariaCurrentWhenActive="page">
        <app-icon name="heart" [size]="16" /> {{ b.nav.watchlist }}
        @if (watchlist.count()) {
          <span class="n quiet">{{ watchlist.count() }}</span>
        }
      </a>
      <a
        [routerLink]="i18n.path('account', 'searches')"
        routerLinkActive="on"
        ariaCurrentWhenActive="page"
      >
        <app-icon name="search" [size]="16" /> {{ b.nav.searches }}
      </a>
    </nav>
  `,
  styles: `
    :host {
      display: block;
      margin-block-end: 24px;
    }
    .tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      margin-inline: calc(-1 * var(--gutter));
      padding-inline: var(--gutter);
      padding-block-end: 2px;
    }
    a {
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 9px 15px;
      border: 1px solid var(--line-strong);
      border-radius: 999px;
      font-size: var(--text-sm);
      font-weight: 500;
      white-space: nowrap;
      color: var(--ink-2);
      transition:
        border-color 0.2s,
        background-color 0.2s;
    }
    a:hover {
      border-color: var(--ink);
    }
    a.on {
      border-color: var(--ink);
      background: var(--ink);
      color: var(--bg);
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
    .n.quiet {
      background: var(--surface-2);
      color: var(--ink-2);
    }
    a.on .n.quiet {
      background: rgb(255 255 255 / 18%);
      color: var(--bg);
    }
  `,
})
export class AccountNav {
  protected readonly i18n = inject(I18n);
  protected readonly b = this.i18n.m.buyer;
  protected readonly unread = inject(Unread);
  protected readonly watchlist = inject(Watchlist);
}
