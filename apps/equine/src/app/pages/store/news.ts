import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { apiResource } from "../../core/api-resource";
import { I18n } from "../../i18n/i18n";
import { PostCard } from "../../ui/post-card";
import { StoreContext } from "./context";
import { storeSeo } from "./seo";

/** The seller's news, newest first. */
@Component({
  selector: "app-store-news",
  imports: [PostCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (posts.data(); as posts) {
      <div class="grid">
        @for (p of posts; track p.slug) {
          <app-post-card [post]="p" [seller]="context.slug()" [wide]="true" />
        } @empty {
          <p class="empty">{{ m.store.noNews }}</p>
        }
      </div>
    } @else {
      <div class="skeleton" style="height: 320px"></div>
    }
  `,
  styles: `
    .empty {
      color: var(--muted);
    }
  `,
})
export class StoreNews {
  protected readonly context = inject(StoreContext);
  protected readonly m = inject(I18n).m;

  protected readonly posts = apiResource({
    params: () => this.context.slug() || undefined,
    load: (client, slug) => client.sellers.posts({ params: { slug } }),
  });

  constructor() {
    storeSeo(() => ({ title: this.m.store.tabs.news }));
  }
}
