import { DestroyRef, DOCUMENT, effect, inject } from "@angular/core";

let locks = 0;

/**
 * Stop the page behind an overlay (menu, filters, lightbox) from scrolling while `active()`
 * is true. Counted, so overlapping overlays don't unlock each other. Call in an injection
 * context; it unlocks when the component is destroyed.
 */
export function lockScrollWhile(active: () => boolean): void {
  const root = inject(DOCUMENT).documentElement;
  let held = false;
  const set = (lock: boolean) => {
    if (lock === held) return;
    held = lock;
    locks += lock ? 1 : -1;
    root.style.overflow = locks > 0 ? "hidden" : "";
  };
  effect(() => set(active()));
  inject(DestroyRef).onDestroy(() => set(false));
}
