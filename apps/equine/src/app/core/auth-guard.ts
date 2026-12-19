import { inject } from "@angular/core";
import { toObservable } from "@angular/core/rxjs-interop";
import { type CanActivateFn, Router } from "@angular/router";
import { filter, map, take } from "rxjs";
import { I18n } from "../i18n/i18n";
import { Auth } from "./auth";

/** Sends visitors who aren't signed in to the sign-in page, and back here afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const i18n = inject(I18n);
  return toObservable(auth.ready).pipe(
    filter(Boolean),
    take(1),
    map(() =>
      auth.user()
        ? true
        : router.createUrlTree([i18n.path("sign-in")], { queryParams: { next: state.url } }),
    ),
  );
};
