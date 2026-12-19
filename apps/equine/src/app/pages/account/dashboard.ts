import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import type { Effect } from "effect";
import type { Status } from "../../../../shared/account";
import type { SaleStatus } from "../../../../shared/vocabulary";
import { Api, type ApiClient } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { Auth } from "../../core/auth";
import { SizedPipe } from "../../core/image";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { AccountNav } from "./account-nav";
import { MessageRows } from "./message-rows";
import { saveError } from "./shared";

/**
 * The seller's dashboard: their listings, their stable's horses and news, and their stand
 * with its products, drafts included, each with what can be done to it.
 */
@Component({
  selector: "app-dashboard",
  imports: [RouterLink, Icon, SizedPipe, AccountNav, MessageRows],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page wide">
      <app-account-nav />
      @if (data.data(); as d) {
        <header class="page-head">
          <p class="eyebrow">{{ a.dashboard.title }}</p>
          <h1>{{ a.dashboard.hello(d.account.name) }}</h1>
          <p class="lead">{{ a.dashboard.lead }}</p>
          <div class="head-actions">
            <a class="btn btn-primary" [routerLink]="i18n.path('account', 'sell', 'horse')">
              <app-icon name="plus" [size]="16" /> {{ a.dashboard.sellJumper }}
            </a>
            <a class="btn btn-outline" [routerLink]="i18n.path('account', 'sell', 'vehicle')">
              <app-icon name="truck" [size]="16" /> {{ a.dashboard.sellVehicle }}
            </a>
            <a class="btn btn-outline" [routerLink]="i18n.path('stables', d.account.slug)">
              <app-icon name="stable" [size]="16" /> {{ a.dashboard.viewStore }}
            </a>
            <a class="btn btn-outline" [routerLink]="i18n.path('account', 'password')">
              <app-icon name="lock" [size]="16" /> {{ a.password.title }}
            </a>
            <button class="btn btn-light" type="button" (click)="signOut()">
              <app-icon name="logout" [size]="16" /> {{ a.auth.signOut }}
            </button>
          </div>
        </header>

        @if (error()) {
          <p class="error-text" role="alert">{{ error() }}</p>
        }

        <div class="form-stack">
          <section class="form-card" aria-labelledby="inbox">
            <div class="card-head">
              <h2 id="inbox">
                {{ b.messages.title }}
                @if (unreadReceived()) {
                  <span class="badge unread">{{ b.messages.unread(unreadReceived()) }}</span>
                }
              </h2>
              <a class="link" [routerLink]="i18n.path('account', 'messages')">{{
                b.messages.back
              }}</a>
            </div>
            @if (inbox.data(); as box) {
              @if (box.received.length) {
                <app-message-rows [threads]="box.received.slice(0, 3)" />
              } @else {
                <p class="muted">{{ b.messages.emptyReceived }}</p>
              }
            } @else {
              <div class="skeleton" style="height: 72px"></div>
            }
          </section>
          <section class="form-card" aria-labelledby="listings">
            <h2 id="listings">{{ a.dashboard.listings }}</h2>
            @if (d.listings.length) {
              <ul class="rows">
                @for (l of d.listings; track l.id) {
                  <li class="row">
                    <span class="thumb">
                      @if (l.image) {
                        <img [src]="l.image | sized: 500" alt="" loading="lazy" />
                      } @else {
                        <app-icon
                          [name]="l.category === 'horses' ? 'image' : 'truck'"
                          [size]="20"
                        />
                      }
                    </span>
                    <div class="info">
                      <strong>{{ l.title }}</strong>
                      <span class="meta">
                        <span class="badge" [class]="l.status">{{ a.status[l.status] }}</span>
                        @if (l.saleStatus !== "available") {
                          <span class="badge" [class]="l.saleStatus">{{
                            m.saleStatuses[l.saleStatus]
                          }}</span>
                        }
                        <span>{{
                          l.price === null
                            ? m.common.priceOnRequest
                            : i18n.price(l.price, l.currency)
                        }}</span>
                        <span>{{ a.dashboard.updated(i18n.date(l.updatedAt)) }}</span>
                      </span>
                    </div>
                    <div class="actions">
                      @if (l.status === "published") {
                        <a
                          class="btn btn-sm btn-light"
                          [routerLink]="i18n.path('listing', l.slug)"
                          >{{ a.actions.view }}</a
                        >
                      }
                      <a
                        class="btn btn-sm btn-outline"
                        [routerLink]="i18n.path('account', 'listings', '' + l.id)"
                        >{{ a.actions.edit }}</a
                      >
                      <button
                        class="btn btn-sm btn-outline"
                        type="button"
                        (click)="publishListing(l.id, l.status)"
                      >
                        {{ l.status === "published" ? a.actions.unpublish : a.actions.publish }}
                      </button>
                      <button
                        class="btn btn-sm btn-outline"
                        type="button"
                        (click)="sold(l.id, l.saleStatus)"
                      >
                        {{ l.saleStatus === "sold" ? a.actions.markAvailable : a.actions.markSold }}
                      </button>
                      <button
                        class="btn btn-sm btn-light danger"
                        type="button"
                        [attr.aria-label]="a.actions.delete + ': ' + l.title"
                        (click)="deleteListing(l.id)"
                      >
                        <app-icon name="trash" [size]="15" />
                      </button>
                    </div>
                  </li>
                }
              </ul>
            } @else {
              <p class="empty">{{ a.dashboard.listingsEmpty }}</p>
            }
          </section>

          <section class="form-card" aria-labelledby="stable">
            <header class="card-head">
              <div>
                <h2 id="stable">{{ a.dashboard.stable }}</h2>
                <p>{{ a.dashboard.stableLead }}</p>
              </div>
              <a class="btn btn-sm btn-outline" [routerLink]="i18n.path('account', 'stable')">
                <app-icon name="edit" [size]="15" /> {{ a.dashboard.editStore }}
              </a>
            </header>

            <div class="sub">
              <h3>{{ a.dashboard.horses }}</h3>
              <a class="btn btn-sm btn-dark" [routerLink]="i18n.path('account', 'horses', 'new')">
                <app-icon name="plus" [size]="15" /> {{ a.dashboard.addHorse }}
              </a>
            </div>
            @if (d.horses.length) {
              <ul class="rows">
                @for (h of d.horses; track h.id) {
                  <li class="row">
                    <span class="thumb">
                      @if (h.image) {
                        <img [src]="h.image | sized: 500" alt="" loading="lazy" />
                      } @else {
                        <app-icon name="image" [size]="20" />
                      }
                    </span>
                    <div class="info">
                      <strong>{{ h.name }}</strong>
                      <span class="meta">
                        <span class="badge" [class]="h.status">{{ a.status[h.status] }}</span>
                        <span>{{ m.roles[h.role] }}</span>
                        <span>{{ a.dashboard.results(h.resultCount) }}</span>
                      </span>
                    </div>
                    <div class="actions">
                      @if (h.status === "published") {
                        <a
                          class="btn btn-sm btn-light"
                          [routerLink]="i18n.path('stables', d.account.slug, 'horses', h.slug)"
                          >{{ a.actions.view }}</a
                        >
                      }
                      <a
                        class="btn btn-sm btn-outline"
                        [routerLink]="i18n.path('account', 'horses', '' + h.id)"
                        >{{ a.actions.edit }}</a
                      >
                      <button
                        class="btn btn-sm btn-outline"
                        type="button"
                        (click)="publishHorse(h.id, h.status)"
                      >
                        {{ h.status === "published" ? a.actions.unpublish : a.actions.publish }}
                      </button>
                      <button
                        class="btn btn-sm btn-light danger"
                        type="button"
                        [attr.aria-label]="a.actions.delete + ': ' + h.name"
                        (click)="deleteHorse(h.id)"
                      >
                        <app-icon name="trash" [size]="15" />
                      </button>
                    </div>
                  </li>
                }
              </ul>
            } @else {
              <p class="empty">{{ a.dashboard.horsesEmpty }}</p>
            }

            <div class="sub">
              <h3>{{ a.dashboard.news }}</h3>
              <a class="btn btn-sm btn-dark" [routerLink]="i18n.path('account', 'posts', 'new')">
                <app-icon name="plus" [size]="15" /> {{ a.dashboard.writePost }}
              </a>
            </div>
            @if (d.posts.length) {
              <ul class="rows">
                @for (p of d.posts; track p.id) {
                  <li class="row">
                    <span class="thumb">
                      @if (p.image) {
                        <img [src]="p.image | sized: 500" alt="" loading="lazy" />
                      } @else {
                        <app-icon name="news" [size]="20" />
                      }
                    </span>
                    <div class="info">
                      <strong>{{ p.title }}</strong>
                      <span class="meta">
                        <span class="badge" [class]="p.status">{{ a.status[p.status] }}</span>
                        <span>{{ i18n.date(p.publishedAt) }}</span>
                      </span>
                    </div>
                    <div class="actions">
                      @if (p.status === "published") {
                        <a
                          class="btn btn-sm btn-light"
                          [routerLink]="i18n.path('stables', d.account.slug, 'news', p.slug)"
                          >{{ a.actions.view }}</a
                        >
                      }
                      <a
                        class="btn btn-sm btn-outline"
                        [routerLink]="i18n.path('account', 'posts', '' + p.id)"
                        >{{ a.actions.edit }}</a
                      >
                      <button
                        class="btn btn-sm btn-outline"
                        type="button"
                        (click)="publishPost(p.id, p.status)"
                      >
                        {{ p.status === "published" ? a.actions.unpublish : a.actions.publish }}
                      </button>
                      <button
                        class="btn btn-sm btn-light danger"
                        type="button"
                        [attr.aria-label]="a.actions.delete + ': ' + p.title"
                        (click)="deletePost(p.id)"
                      >
                        <app-icon name="trash" [size]="15" />
                      </button>
                    </div>
                  </li>
                }
              </ul>
            } @else {
              <p class="empty">{{ a.dashboard.newsEmpty }}</p>
            }
          </section>

          <section class="form-card" aria-labelledby="stand">
            @if (d.shop; as shop) {
              <header class="card-head">
                <div>
                  <h2 id="stand">{{ a.dashboard.stand }}</h2>
                  <p>
                    <strong>{{ shop.name }}</strong> · {{ m.village.stand(shop.stand) }}
                    <span class="badge" [class]="shop.status">{{ a.status[shop.status] }}</span>
                  </p>
                </div>
                <div class="actions">
                  @if (shop.status === "published") {
                    <a
                      class="btn btn-sm btn-light"
                      [routerLink]="i18n.path('village', 'stands', shop.slug)"
                      >{{ a.dashboard.viewStand }}</a
                    >
                  }
                  <a class="btn btn-sm btn-outline" [routerLink]="i18n.path('account', 'stand')">
                    <app-icon name="edit" [size]="15" /> {{ a.dashboard.editStand }}
                  </a>
                </div>
              </header>
              <div class="sub">
                <h3>{{ a.dashboard.products }}</h3>
                <a
                  class="btn btn-sm btn-dark"
                  [routerLink]="i18n.path('account', 'products', 'new')"
                >
                  <app-icon name="plus" [size]="15" /> {{ a.dashboard.addProduct }}
                </a>
              </div>
              @if (d.products.length) {
                <ul class="rows">
                  @for (p of d.products; track p.id) {
                    <li class="row">
                      <span class="thumb">
                        @if (p.image) {
                          <img [src]="p.image | sized: 500" alt="" loading="lazy" />
                        } @else {
                          <app-icon name="package" [size]="20" />
                        }
                      </span>
                      <div class="info">
                        <strong>{{ p.name }}</strong>
                        <span class="meta">
                          <span class="badge" [class]="p.status">{{ a.status[p.status] }}</span>
                          <span>{{ i18n.amount(p.price) }}</span>
                          <span>{{
                            p.stock === null
                              ? a.dashboard.madeToOrder
                              : a.dashboard.inStock(p.stock)
                          }}</span>
                        </span>
                      </div>
                      <div class="actions">
                        @if (p.status === "published" && shop.status === "published") {
                          <a
                            class="btn btn-sm btn-light"
                            [routerLink]="i18n.path('village', 'stands', shop.slug, p.slug)"
                            >{{ a.actions.view }}</a
                          >
                        }
                        <a
                          class="btn btn-sm btn-outline"
                          [routerLink]="i18n.path('account', 'products', '' + p.id)"
                          >{{ a.actions.edit }}</a
                        >
                        <button
                          class="btn btn-sm btn-outline"
                          type="button"
                          (click)="publishProduct(p.id, p.status)"
                        >
                          {{ p.status === "published" ? a.actions.unpublish : a.actions.publish }}
                        </button>
                        <button
                          class="btn btn-sm btn-light danger"
                          type="button"
                          [attr.aria-label]="a.actions.delete + ': ' + p.name"
                          (click)="deleteProduct(p.id)"
                        >
                          <app-icon name="trash" [size]="15" />
                        </button>
                      </div>
                    </li>
                  }
                </ul>
              } @else {
                <p class="empty">{{ a.dashboard.productsEmpty }}</p>
              }
            } @else {
              <div class="open-stand">
                <app-icon name="tent" [size]="28" />
                <div>
                  <h2 id="stand">{{ a.dashboard.stand }}</h2>
                  <p>{{ a.dashboard.standEmpty }}</p>
                </div>
                <a class="btn btn-primary" [routerLink]="i18n.path('account', 'stand')">{{
                  a.dashboard.openStand
                }}</a>
              </div>
            }
          </section>
        </div>
      } @else {
        <div class="skeleton head"></div>
        <div class="skeleton block"></div>
        <div class="skeleton block"></div>
      }
    </div>
  `,
  styles: `
    .badge.unread {
      margin-inline-start: 8px;
      background: var(--accent);
      color: #fff;
      vertical-align: middle;
    }
    .form-page.wide {
      max-width: 1100px;
    }
    .head-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-block-start: 24px;
    }
    .card-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .card-head h2 {
      font-size: var(--display-sm);
    }
    .card-head p {
      margin: 6px 0 0;
      color: var(--muted);
    }
    .sub {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-block-start: 12px;
      border-block-start: 1px solid var(--line);
    }
    .sub h3 {
      font-size: var(--text-lg);
    }
    .rows {
      display: grid;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: grid;
      grid-template-columns: 72px minmax(0, 1fr) auto;
      align-items: center;
      gap: 14px;
      padding-block: 12px;
      border-block-start: 1px solid var(--line);
    }
    .row:first-child {
      border-block-start: 0;
    }
    .thumb {
      display: grid;
      place-items: center;
      width: 72px;
      aspect-ratio: 4 / 3;
      border-radius: var(--radius-xs);
      overflow: hidden;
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
      gap: 4px;
      min-width: 0;
    }
    .info strong {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 12px;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .badge {
      border: 1px solid var(--line-strong);
    }
    .badge.published {
      border-color: transparent;
      background: var(--brand-50);
      color: var(--brand);
    }
    .badge.draft {
      background: var(--surface);
      color: var(--ink-2);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
    }
    .danger {
      color: var(--sold);
    }
    @media (max-width: 760px) {
      .row {
        grid-template-columns: 64px minmax(0, 1fr);
      }
      .thumb {
        width: 64px;
      }
      .row .actions {
        grid-column: 1 / -1;
        justify-content: flex-start;
      }
    }
    .empty {
      margin: 0;
      color: var(--muted);
    }
    .open-stand {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 18px;
      color: var(--ink-2);
    }
    .open-stand h2 {
      font-size: var(--display-sm);
    }
    .open-stand p {
      margin: 6px 0 0;
      color: var(--muted);
    }
    @media (max-width: 640px) {
      .open-stand {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .skeleton.head {
      height: 180px;
      margin-block-end: 20px;
    }
    .skeleton.block {
      height: 220px;
      margin-block-end: 20px;
    }
  `,
})
export class AccountDashboard {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly b = this.m.buyer;
  protected readonly error = signal<string | null>(null);

  protected readonly data = apiResource({
    params: () => ({}),
    load: (client) => client.account.dashboard(),
  });
  protected readonly inbox = apiResource({
    params: () => ({}),
    load: (client) => client.buyer.inbox(),
  });
  protected readonly unreadReceived = computed(() =>
    (this.inbox.data()?.received ?? []).reduce((n, t) => n + t.unread, 0),
  );

  constructor() {
    inject(Seo).set({ title: this.a.dashboard.title, noindex: true });
  }

  private flip(status: Status): Status {
    return status === "published" ? "draft" : "published";
  }

  protected publishListing(id: number, status: Status) {
    return this.run((c) =>
      c.account.listingState({ params: { id }, payload: { status: this.flip(status) } }),
    );
  }

  protected sold(id: number, saleStatus: SaleStatus) {
    return this.run((c) =>
      c.account.listingState({
        params: { id },
        payload: { saleStatus: saleStatus === "sold" ? "available" : "sold" },
      }),
    );
  }

  protected deleteListing(id: number) {
    this.remove((c) => c.account.deleteListing({ params: { id } }));
  }

  protected publishHorse(id: number, status: Status) {
    return this.run((c) =>
      c.account.horseState({ params: { id }, payload: { status: this.flip(status) } }),
    );
  }

  protected deleteHorse(id: number) {
    this.remove((c) => c.account.deleteHorse({ params: { id } }));
  }

  protected publishPost(id: number, status: Status) {
    return this.run((c) =>
      c.account.postState({ params: { id }, payload: { status: this.flip(status) } }),
    );
  }

  protected deletePost(id: number) {
    this.remove((c) => c.account.deletePost({ params: { id } }));
  }

  protected publishProduct(id: number, status: Status) {
    return this.run((c) =>
      c.account.productState({ params: { id }, payload: { status: this.flip(status) } }),
    );
  }

  protected deleteProduct(id: number) {
    this.remove((c) => c.account.deleteProduct({ params: { id } }));
  }

  /** Run a change, then reload the dashboard. */
  private async run<A, E>(f: (client: ApiClient) => Effect.Effect<A, E>): Promise<void> {
    this.error.set(null);
    try {
      await this.api.run(f);
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
    this.data.reload();
  }

  private remove<A, E>(f: (client: ApiClient) => Effect.Effect<A, E>): void {
    if (confirm(this.a.actions.confirmDelete)) void this.run(f);
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl(this.i18n.path());
  }
}
