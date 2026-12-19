import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { map } from "rxjs";
import type { WatchItem, WatchTab } from "../../../shared/buyers";
import { convert } from "../../../shared/currency";
import { Auth } from "../core/auth";
import { SizedPipe } from "../core/image";
import { Seo } from "../core/seo";
import { Watchlist, watchKey } from "../core/watchlist";
import { I18n } from "../i18n/i18n";
import { Icon } from "../ui/icon";
import { AccountNav } from "./account/account-nav";

const TABS: ReadonlyArray<WatchTab> = ["horses", "transport", "products"];

/** What changed since the item was saved, for its badge. */
interface Change {
  readonly text: string;
  readonly tone: "good" | "bad" | "info";
}

/**
 * Everything the visitor saved with a heart, by tab, with what has changed since: sold,
 * reserved, a lower price. Signed out, it is the browser's list; it is read after hydration.
 */
@Component({
  selector: "app-watchlist",
  imports: [RouterLink, SizedPipe, Icon, AccountNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page wide">
      @if (auth.user()) {
        <app-account-nav />
      }
      <header class="page-head">
        <h1>{{ w.title }}</h1>
        <p class="lead">{{ w.lead }}</p>
      </header>

      @if (auth.ready() && !auth.user()) {
        <p class="notice sign-in">
          <span>{{ w.signIn }}</span>
          <a class="link" [routerLink]="i18n.path('sign-in')" [queryParams]="{ next: here }">{{
            m.account.nav.signIn
          }}</a>
        </p>
      }

      <div class="boxes" role="tablist">
        @for (t of tabs; track t) {
          <a
            role="tab"
            [routerLink]="[]"
            [queryParams]="{ tab: t === 'horses' ? null : t }"
            [class.on]="tab() === t"
            [attr.aria-selected]="tab() === t"
            >{{ w.tabs[t] }}
            @if (counts()[t]) {
              <span class="n">{{ counts()[t] }}</span>
            }
          </a>
        }
      </div>

      @if (items(); as all) {
        @if (shown().length) {
          <ul class="items" role="tabpanel">
            @for (item of shown(); track key(item)) {
              <li class="item">
                <a class="photo" [routerLink]="i18n.path(item.path)">
                  @if (item.image) {
                    <img [src]="item.image | sized" alt="" loading="lazy" />
                  } @else {
                    <app-icon name="image" [size]="24" />
                  }
                </a>
                <div class="body">
                  <a class="title" [routerLink]="i18n.path(item.path)">{{ item.title }}</a>
                  <p class="owner">{{ item.owner }}</p>
                  <p class="price">
                    @if (item.price !== null) {
                      <strong>{{ i18n.price(item.price, item.currency) }}</strong>
                      @if (i18n.converted(item.price, item.currency); as c) {
                        <span class="muted">{{ c }}</span>
                      }
                    } @else if (item.tab !== "products") {
                      <strong>{{ m.common.priceOnRequest }}</strong>
                    }
                    @if (item.status && item.status !== "available") {
                      <span class="badge">{{
                        item.tab === "products" ? w.nowSoldOut : m.saleStatuses[item.status]
                      }}</span>
                    }
                  </p>
                  <div class="changes">
                    @for (c of changes(item); track c.text) {
                      <span class="change" [class]="c.tone">{{ c.text }}</span>
                    }
                  </div>
                  <p class="saved">{{ w.savedOn(i18n.date(item.savedAt)) }}</p>
                </div>
                <button class="btn btn-outline btn-sm remove" type="button" (click)="remove(item)">
                  <app-icon name="heart-fill" [size]="15" /> {{ w.remove }}
                </button>
              </li>
            }
          </ul>
        } @else {
          <p class="empty" role="tabpanel">{{ all.length ? w.emptyTab : w.empty }}</p>
        }

        @if (gone().length) {
          <section class="gone">
            <h2>{{ w.gone }}</h2>
            <p class="muted">{{ w.goneLead }}</p>
            <ul class="items">
              @for (item of gone(); track key(item)) {
                <li class="item off">
                  <span class="photo"><app-icon name="x" [size]="20" /></span>
                  <div class="body">
                    <p class="title">{{ item.slug }}</p>
                    <p class="saved">{{ w.savedOn(i18n.date(item.savedAt)) }}</p>
                  </div>
                  <button
                    class="btn btn-outline btn-sm remove"
                    type="button"
                    (click)="remove(item)"
                  >
                    {{ w.remove }}
                  </button>
                </li>
              }
            </ul>
          </section>
        }
      } @else {
        <div class="skeleton" style="height: 220px"></div>
      }
    </div>
  `,
  styles: `
    .wide {
      max-width: 960px;
    }
    .sign-in {
      flex-wrap: wrap;
      margin-block-end: 20px;
    }
    .boxes {
      display: flex;
      gap: 4px;
      margin-block-end: 16px;
      border-block-end: 1px solid var(--line);
      overflow-x: auto;
      scrollbar-width: none;
    }
    .boxes a {
      flex: none;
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
      background: var(--surface-2);
      color: var(--ink-2);
      font-size: 0.7rem;
      font-weight: 700;
    }
    .items {
      display: grid;
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .item {
      display: grid;
      grid-template-columns: 120px minmax(0, 1fr) auto;
      gap: 16px;
      align-items: center;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: var(--radius-lg, 16px);
      background: var(--surface);
    }
    .photo {
      display: grid;
      place-items: center;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      border-radius: 12px;
      background: var(--surface-2);
      color: var(--muted);
    }
    .photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .body {
      min-width: 0;
    }
    .body p {
      margin: 0;
    }
    .title {
      display: block;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .owner,
    .saved {
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .price {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-block: 6px !important;
    }
    .changes {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .changes:empty {
      display: none;
    }
    .change {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
      background: var(--surface-2);
      color: var(--ink-2);
    }
    .change.good {
      background: color-mix(in srgb, var(--available, #1f8a4c) 14%, transparent);
      color: var(--available, #1f8a4c);
    }
    .change.bad {
      background: color-mix(in srgb, var(--sold) 12%, transparent);
      color: var(--sold);
    }
    .item.off {
      opacity: 0.75;
      grid-template-columns: 64px minmax(0, 1fr) auto;
    }
    .gone {
      margin-block-start: 32px;
    }
    .gone h2 {
      margin: 0;
      font-size: var(--text-lg, 1.15rem);
    }
    .gone .muted {
      margin: 4px 0 12px;
    }
    .empty {
      padding: 28px;
      border: 1px dashed var(--line-strong);
      border-radius: var(--radius-lg, 16px);
      color: var(--muted);
      text-align: center;
    }
    @media (max-width: 560px) {
      .item {
        grid-template-columns: 96px minmax(0, 1fr);
        gap: 12px;
      }
      .remove {
        grid-column: 1 / -1;
        justify-self: start;
      }
    }
  `,
})
export class WatchlistPage {
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly w = this.m.buyer.watchlist;
  protected readonly auth = inject(Auth);
  private readonly watchlist = inject(Watchlist);
  protected readonly tabs = TABS;
  protected readonly here = this.i18n.path("watchlist");

  protected readonly tab = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map((params): WatchTab => {
        const tab = params.get("tab");
        return TABS.includes(tab as WatchTab) ? (tab as WatchTab) : "horses";
      }),
    ),
    { initialValue: "horses" as WatchTab },
  );

  /** Every saved item, once read in the browser. */
  protected readonly items = signal<ReadonlyArray<WatchItem> | undefined>(undefined);
  protected readonly shown = computed(() =>
    (this.items() ?? []).filter((i) => i.found && i.tab === this.tab()),
  );
  protected readonly gone = computed(() => (this.items() ?? []).filter((i) => !i.found));
  protected readonly counts = computed(() => {
    const counts: Record<WatchTab, number> = { horses: 0, transport: 0, products: 0 };
    for (const item of this.items() ?? []) if (item.found) counts[item.tab]++;
    return counts;
  });

  constructor() {
    inject(Seo).set({ title: this.w.title, noindex: true });
    const rendered = signal(false);
    afterNextRender(() => rendered.set(true));
    // Read again when they sign in or out: the list moves between the browser and the account.
    effect(() => {
      if (!rendered() || !this.auth.ready()) return;
      this.auth.user();
      untracked(() => void this.load());
    });
  }

  private async load(): Promise<void> {
    try {
      this.items.set(await this.watchlist.items());
    } catch {
      this.items.set([]);
    }
  }

  protected key(item: WatchItem): string {
    return watchKey(item);
  }

  /** Price and availability changes since the item was saved. */
  protected changes(item: WatchItem): ReadonlyArray<Change> {
    const out: Change[] = [];
    const was = item.savedPrice;
    const now = item.priceEur;
    if (was !== null && now !== null && Math.abs(now - was) >= 1) {
      const target = this.i18n.preferences().currency;
      const label = this.i18n.price(Math.round(convert(was, "EUR", target)), target);
      out.push(
        now < was
          ? { text: this.w.priceDropped(label), tone: "good" }
          : { text: this.w.priceUp(label), tone: "info" },
      );
    }
    if (item.status !== item.savedStatus && item.savedStatus !== null) {
      if (item.status === "reserved") out.push({ text: this.w.nowReserved, tone: "info" });
      else if (item.status === "sold") {
        out.push({
          text: item.tab === "products" ? this.w.nowSoldOut : this.w.nowSold,
          tone: "bad",
        });
      } else if (item.status === "available") {
        out.push({ text: this.w.backAvailable, tone: "good" });
      }
    }
    return out;
  }

  protected async remove(item: WatchItem): Promise<void> {
    await this.watchlist.remove(item);
    this.items.update((items) => items?.filter((i) => watchKey(i) !== watchKey(item)));
  }
}
