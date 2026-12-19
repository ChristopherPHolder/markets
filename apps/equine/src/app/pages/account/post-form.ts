import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import type { PostInput, Status } from "../../../../shared/account";
import { Api } from "../../core/api";
import { apiResource } from "../../core/api-resource";
import { Seo } from "../../core/seo";
import { I18n } from "../../i18n/i18n";
import { PhotoPicker } from "../../ui/photo-picker";
import { LANGUAGE_OPTIONS, saveError } from "./shared";

type Draft = { -readonly [K in keyof PostInput]: PostInput[K] };

/** Write a news post for the seller's store, or edit one (`/account/posts/:id`). */
@Component({
  selector: "app-post-form",
  imports: [FormsModule, RouterLink, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container form-page">
      <header class="page-head">
        <p class="eyebrow">
          <a class="link" [routerLink]="i18n.path('account')">{{ a.dashboard.title }}</a>
        </p>
        <h1>{{ postId() === null ? t.new : t.edit }}</h1>
      </header>

      @if (draft(); as d) {
        <form class="form-card" (ngSubmit)="save('published')">
          <div class="form-grid">
            <label class="field wide">
              <span>{{ t.title }}</span>
              <input class="input" name="title" required maxlength="140" [(ngModel)]="d.title" />
            </label>
            <label class="field">
              <span>{{ t.horse }}</span>
              <select class="select" name="horseId" [(ngModel)]="d.horseId">
                <option [ngValue]="null">{{ t.noHorse }}</option>
                @for (h of horses(); track h.id) {
                  <option [ngValue]="h.id">{{ h.name }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span>{{ a.sell.language }}</span>
              <select class="select" name="language" [(ngModel)]="d.language">
                @for (l of languages; track l.code) {
                  <option [ngValue]="l.code">{{ l.name }}</option>
                }
              </select>
            </label>
            <div class="field wide">
              <span>{{ t.image }}</span>
              <app-photo-picker [max]="1" [(photos)]="image" />
            </div>
            <label class="field wide">
              <span>{{ t.body }}</span>
              <textarea
                class="input"
                name="body"
                rows="12"
                required
                maxlength="20000"
                [(ngModel)]="d.body"
              ></textarea>
            </label>
          </div>
          @if (error()) {
            <p class="error-text" role="alert">{{ error() }}</p>
          }
          <div class="form-actions">
            <button
              class="btn btn-outline"
              type="button"
              [disabled]="busy()"
              (click)="save('draft')"
            >
              {{ a.actions.saveDraft }}
            </button>
            <button class="btn btn-primary" type="submit" [disabled]="busy()">
              {{ busy() ? a.actions.saving : t.publish }}
            </button>
          </div>
        </form>
      } @else if (error()) {
        <p class="error-text" role="alert">{{ error() }}</p>
      } @else {
        <div class="skeleton" style="height: 420px"></div>
      }
    </div>
  `,
})
export class PostForm {
  readonly id = input<string>();

  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly m = this.i18n.m;
  protected readonly a = this.m.account;
  protected readonly t = this.a.postForm;
  protected readonly languages = LANGUAGE_OPTIONS;

  /** The seller's horses, to say what the post is about. */
  private readonly dashboard = apiResource({
    params: () => ({}),
    load: (client) => client.account.dashboard(),
  });
  protected readonly horses = computed(() => this.dashboard.data()?.horses ?? []);

  protected readonly draft = signal<Draft | null>(null);
  protected image: ReadonlyArray<string> = [];
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly postId = computed(() => {
    const id = Number(this.id());
    return this.id() !== "new" && Number.isInteger(id) ? id : null;
  });

  constructor() {
    const seo = inject(Seo);
    effect(() =>
      seo.set({ title: this.postId() === null ? this.t.new : this.t.edit, noindex: true }),
    );
    effect(() => {
      const id = this.postId();
      if (id === null) {
        this.image = [];
        this.draft.set({
          title: "",
          body: "",
          language: this.i18n.locale,
          image: null,
          horseId: null,
          status: "draft",
        });
      } else {
        void this.load(id);
      }
    });
  }

  private async load(id: number): Promise<void> {
    try {
      const post = await this.api.run((client) => client.account.post({ params: { id } }));
      const { id: _id, slug: _slug, publishedAt: _at, ...input } = post;
      this.image = input.image ? [input.image] : [];
      this.draft.set({ ...input });
    } catch (error) {
      this.error.set(saveError(this.m, error));
    }
  }

  protected async save(status: Status): Promise<void> {
    const d = this.draft();
    if (!d) return;
    if (!d.title.trim() || !d.body.trim()) {
      this.error.set(this.a.errors.invalid);
      return;
    }
    const payload: PostInput = { ...d, image: this.image[0] ?? null, status };
    this.busy.set(true);
    this.error.set(null);
    try {
      const id = this.postId();
      await this.api.run((client) =>
        id === null
          ? client.account.createPost({ payload })
          : client.account.updatePost({ params: { id }, payload }),
      );
      await this.router.navigateByUrl(this.i18n.path("account"));
    } catch (error) {
      this.error.set(saveError(this.m, error));
    } finally {
      this.busy.set(false);
    }
  }
}
