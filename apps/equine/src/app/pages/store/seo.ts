import { effect, inject } from "@angular/core";
import { Seo } from "../../core/seo";
import { StoreContext } from "./context";

/**
 * Keep the page's title and description in step with a store tab: "Horses – Heidetal
 * Sporthorses – Equine". Sample stores stay out of search engines. Call in a constructor.
 */
export function storeSeo(
  page: () => { title?: string; description?: string; image?: string | null } | undefined,
): void {
  const seo = inject(Seo);
  const context = inject(StoreContext);
  effect(() => {
    const store = context.store.data();
    const meta = page();
    if (!store || !meta) return;
    seo.set({
      title: meta.title ? `${meta.title} – ${store.name}` : store.name,
      description: meta.description ?? store.bio ?? store.tagline ?? undefined,
      image: meta.image ?? store.cover,
      noindex: store.demo,
    });
  });
}
