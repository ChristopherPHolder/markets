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
import type { ListingQuery } from "../../../shared/domain";
import type { Category } from "../../../shared/vocabulary";
import { Api } from "../core/api";
import { Auth, errorTag } from "../core/auth";
import { savedQuery, searchName } from "../core/search-name";
import { I18n } from "../i18n/i18n";
import { Icon } from "./icon";

type State = "idle" | "naming" | "saving" | "saved";

/**
 * "Save this search" on the horses and transport pages: a name made from the filters, which
 * the buyer can change. Signed out, it asks them to sign in and brings them back.
 */
@Component({
  selector: "app-save-search",
  imports: [FormsModule, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!auth.user()) {
      <a
        class="btn btn-outline btn-sm"
        [routerLink]="i18n.path('sign-in')"
        [queryParams]="{ next: router.url }"
      >
        <app-icon name="star" [size]="15" /> {{ s.signIn }}
      </a>
    } @else {
      @switch (state()) {
        @case ("saved") {
          <p class="done" role="status">
            <app-icon name="check" [size]="15" /> {{ s.saved }}
            <a class="link" [routerLink]="i18n.path('account', 'searches')">{{ s.manage }}</a>
          </p>
        }
        @case ("idle") {
          <button class="btn btn-outline btn-sm" type="button" (click)="open()">
            <app-icon name="star" [size]="15" /> {{ s.save }}
          </button>
        }
        @default {
          <form class="naming" (ngSubmit)="save()">
            <label class="sr-only" for="save-search-name">{{ s.name }}</label>
            <input
              id="save-search-name"
              class="input"
              name="name"
              maxlength="120"
              required
              [(ngModel)]="name"
              [disabled]="state() === 'saving'"
            />
            <button
              class="btn btn-primary btn-sm"
              type="submit"
              [disabled]="state() === 'saving' || !name().trim()"
            >
              {{ s.saveButton }}
            </button>
            <button class="btn btn-light btn-sm" type="button" (click)="state.set('idle')">
              <span class="sr-only">{{ m.account.actions.cancel }}</span>
              <app-icon name="x" [size]="15" />
            </button>
          </form>
        }
      }
      @if (error(); as e) {
        <p class="error-text" role="alert">{{ e }}</p>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .naming {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .naming .input {
      flex: 1 1 240px;
      min-width: 0;
      height: 36px;
      padding-block: 0;
    }
    .done {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 0;
      font-size: var(--text-sm);
      font-weight: 500;
    }
    .error-text {
      margin-block-start: 6px;
    }
  `,
})
export class SaveSearch {
  readonly category = input.required<Category>();
  readonly query = input.required<ListingQuery>();

  private readonly api = inject(Api);
  protected readonly auth = inject(Auth);
  protected readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly s = this.m.buyer.searches;

  private readonly suggested = computed(() => searchName(this.i18n, this.query()));
  protected readonly name = linkedSignal(() => this.suggested());
  /** Back to the button whenever the filters change. */
  protected readonly state = linkedSignal<ListingQuery, State>({
    source: () => this.query(),
    computation: () => "idle",
  });
  protected readonly error = signal<string | null>(null);

  protected open(): void {
    this.name.set(this.suggested());
    this.error.set(null);
    this.state.set("naming");
  }

  protected async save(): Promise<void> {
    const name = this.name().trim();
    if (!name) return;
    this.state.set("saving");
    this.error.set(null);
    try {
      await this.api.run((c) =>
        c.buyer.saveSearch({
          payload: { category: this.category(), name, query: savedQuery(this.query()) },
        }),
      );
      this.state.set("saved");
    } catch (error) {
      this.error.set(
        errorTag(error) === "InvalidInput" ? this.s.full : this.m.account.errors.generic,
      );
      this.state.set("naming");
    }
  }
}
