import { DestroyRef, effect, inject, Injectable, signal } from "@angular/core";

/** Whether the page opens on a full-bleed photo that the header floats over. */
@Injectable({ providedIn: "root" })
export class HeaderTheme {
  readonly overPhoto = signal(false);
}

/**
 * Call in a page's constructor: while `active()` holds, the header floats clear over
 * the page's opening photo (which must carry the `under-header` class).
 */
export function headerOverPhoto(active: () => boolean = () => true): void {
  const theme = inject(HeaderTheme);
  effect(() => theme.overPhoto.set(active()));
  inject(DestroyRef).onDestroy(() => theme.overPhoto.set(false));
}
