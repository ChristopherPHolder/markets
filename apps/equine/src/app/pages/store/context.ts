import { computed, inject, Injectable } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { map } from "rxjs";
import { apiResource } from "../../core/api-resource";
import { isNotFound } from "../../core/not-found";
import { I18n } from "../../i18n/i18n";

/**
 * The store being shown, shared by the store layout and its tabs. Provided by the layout,
 * so it reads the layout's route (`/sellers/:slug`).
 */
@Injectable()
export class StoreContext {
  private readonly i18n = inject(I18n);
  readonly slug = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get("slug") ?? "")), {
    requireSync: true,
  });

  readonly store = apiResource({
    params: () => this.slug() || undefined,
    load: (client, slug) => client.sellers.get({ params: { slug } }),
  });
  readonly missing = computed(() => isNotFound(this.store.error()));

  /** A path inside the store: `path("horses", "ramira")` → `/de/sellers/heidetal/horses/ramira`. */
  path(...segments: ReadonlyArray<string>): string {
    return this.i18n.path("sellers", this.slug(), ...segments);
  }
}
