import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal } from "@angular/core";
import { Router } from "@angular/router";
import type { SavedSearch } from "../../../../shared/buyers";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { formText } from "../../core/forms";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { Icon } from "../../ui/icon";
import { AccountNav } from "./account-nav";
import { saveError } from "./shared";

/** The buyer's saved searches, with what has been listed since they last ran each one. */
@Component({
  selector: "app-saved-searches",
  imports: [Icon, AccountNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <app-account-nav />
      <header class="page-head">
        <h1>{{ s.title }}</h1>
        <p class="lead">{{ s.lead }}</p>
      </header>

      @if (error(); as e) {
        <p class="error-text" role="alert">{{ e }}</p>
      }
      <section class="form-card">
        @if (list(); as searches) {
          @if (searches.length) {
            <ul class="rows">
              @for (search of searches; track search.id) {
                <li class="row">
                  <span class="kind">
                    <app-icon
                      [name]="search.category === 'transport' ? 'truck' : 'stable'"
                      [size]="18"
                    />
                  </span>
                  <div class="main">
                    @if (editing() === search.id) {
                      <form class="rename" (submit)="rename($event, search)">
                        <label class="sr-only" [for]="'search-name-' + search.id">{{
                          s.name
                        }}</label>
                        <input
                          class="input"
                          maxlength="120"
                          required
                          [id]="'search-name-' + search.id"
                          [value]="search.name"
                          name="name"
                        />
                        <button class="btn btn-primary btn-sm" type="submit" [disabled]="busy()">
                          {{ s.saveButton }}
                        </button>
                        <button
                          class="btn btn-outline btn-sm"
                          type="button"
                          (click)="editing.set(null)"
                        >
                          {{ m.account.actions.cancel }}
                        </button>
                      </form>
                    } @else {
                      <p class="name">
                        {{ search.name }}
                        @if (search.newCount) {
                          <span class="fresh">{{ s.fresh(search.newCount) }}</span>
                        }
                      </p>
                      <p class="meta">
                        {{ m.categoryTitles[search.category] }} ·
                        {{ m.search.results(search.total) }}
                      </p>
                    }
                  </div>
                  @if (editing() !== search.id) {
                    <div class="actions">
                      <button class="btn btn-primary btn-sm" type="button" (click)="run(search)">
                        <app-icon name="search" [size]="15" /> {{ s.run }}
                      </button>
                      <button
                        class="btn btn-outline btn-sm"
                        type="button"
                        (click)="editing.set(search.id)"
                      >
                        {{ s.rename }}
                      </button>
                      <button
                        class="btn btn-outline btn-sm"
                        type="button"
                        [disabled]="busy()"
                        (click)="remove(search)"
                      >
                        {{ s.delete }}
                      </button>
                    </div>
                  }
                </li>
              }
            </ul>
          } @else {
            <p class="empty">{{ s.empty }}</p>
          }
        } @else {
          <div class="skeleton" style="height: 120px"></div>
        }
      </section>
    </div>
  `,
  styles: `
    .rows {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 14px;
      align-items: center;
      padding-block: 14px;
      border-block-end: 1px solid var(--line);
    }
    .row:first-child {
      padding-block-start: 0;
    }
    .row:last-child {
      padding-block-end: 0;
      border-block-end: 0;
    }
    .kind {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: var(--surface-2);
      color: var(--ink-2);
    }
    .main {
      min-width: 0;
    }
    .name {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .meta {
      margin: 2px 0 0;
      font-size: var(--text-sm);
      color: var(--muted);
    }
    .fresh {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: 0.72rem;
      font-weight: 700;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
    }
    .rename {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .rename .input {
      flex: 1 1 200px;
      min-width: 0;
    }
    .empty {
      margin: 0;
      color: var(--muted);
    }
    @media (max-width: 640px) {
      .row {
        grid-template-columns: auto minmax(0, 1fr);
      }
      .actions {
        grid-column: 1 / -1;
        justify-content: flex-start;
      }
    }
  `,
})
export class SavedSearches {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly s = this.m.buyer.searches;

  private readonly loaded = apiResource({
    params: () => ({}),
    load: (client) => client.buyer.searches(),
  });
  protected readonly list = linkedSignal<ReadonlyArray<SavedSearch> | undefined>(() =>
    this.loaded.data(),
  );
  protected readonly editing = signal<number | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Seo).set({ title: this.s.title, noindex: true });
  }

  /** Runs the search; what it finds now stops counting as new. */
  protected async run(search: SavedSearch): Promise<void> {
    try {
      await this.api.run((c) => c.buyer.seenSearch({ params: { id: search.id } }));
    } catch {
      // Running it matters more than the count.
    }
    const query = Object.fromEntries(new URLSearchParams(search.query));
    void this.router.navigate([this.i18n.path(search.category)], { queryParams: query });
  }

  protected async rename(event: Event, search: SavedSearch): Promise<void> {
    event.preventDefault();
    const name = formText(new FormData(event.target as HTMLFormElement), "name");
    if (!name) return;
    await this.act(async () => {
      await this.api.run((c) =>
        c.buyer.renameSearch({ params: { id: search.id }, payload: { name } }),
      );
      this.list.update((list) => list?.map((s) => (s.id === search.id ? { ...s, name } : s)));
      this.editing.set(null);
    });
  }

  protected async remove(search: SavedSearch): Promise<void> {
    if (!confirm(this.s.confirmDelete)) return;
    await this.act(async () => {
      await this.api.run((c) => c.buyer.deleteSearch({ params: { id: search.id } }));
      this.list.update((list) => list?.filter((s) => s.id !== search.id));
    });
  }

  private async act(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await work();
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
    this.busy.set(false);
  }
}
