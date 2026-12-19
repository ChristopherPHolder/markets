import type { Routes, UrlMatcher } from "@angular/router";
import { isCategory } from "../../shared/vocabulary";

/** `/de/horses`, `/de/tack`...: a category's search page. */
const categoryPage: UrlMatcher = (segments) => {
  const [first] = segments;
  return segments.length === 1 && first && isCategory(first.path)
    ? { consumed: segments, posParams: { category: first } }
    : null;
};

const notFound = () => import("./pages/not-found").then((m) => m.NotFound);

/**
 * Every page lives under its language (`/de/...`); the Worker redirects other paths, so
 * `:locale` is always one we have.
 */
export const routes: Routes = [
  {
    path: ":locale",
    children: [
      { path: "", loadComponent: () => import("./pages/home").then((m) => m.Home) },
      {
        path: "listing/:slug",
        loadComponent: () => import("./pages/listing").then((m) => m.ListingPage),
      },
      {
        matcher: categoryPage,
        loadComponent: () => import("./pages/search").then((m) => m.Search),
      },
      { path: "**", loadComponent: notFound },
    ],
  },
  { path: "**", loadComponent: notFound },
];
