import { inject } from "@angular/core";
import { toObservable } from "@angular/core/rxjs-interop";
import { type CanActivateFn, Router } from "@angular/router";
import { filter, map, take } from "rxjs";
import { Auth } from "./auth";

/** Sends visitors who aren't signed in to the login tab, then back here afterwards. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return toObservable(auth.ready).pipe(
    filter(Boolean),
    take(1),
    map(() =>
      auth.user()
        ? true
        : router.createUrlTree(["/login-and-register"], {
            queryParams: { tab: "login", redirect: state.url },
          }),
    ),
  );
};
