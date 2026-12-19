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
        path: "sellers",
        loadComponent: () => import("./pages/sellers").then((m) => m.Sellers),
      },
      {
        path: "sellers/:slug",
        loadComponent: () => import("./pages/store/layout").then((m) => m.StoreLayout),
        children: [
          {
            path: "",
            loadComponent: () => import("./pages/store/overview").then((m) => m.StoreOverview),
          },
          {
            path: "for-sale",
            loadComponent: () => import("./pages/store/for-sale").then((m) => m.StoreForSale),
          },
          {
            path: "horses",
            loadComponent: () => import("./pages/store/horses").then((m) => m.StoreHorses),
          },
          {
            path: "horses/:horse",
            loadComponent: () => import("./pages/store/horse").then((m) => m.HorsePage),
          },
          {
            path: "results",
            loadComponent: () => import("./pages/store/results").then((m) => m.StoreResults),
          },
          {
            path: "news",
            loadComponent: () => import("./pages/store/news").then((m) => m.StoreNews),
          },
          {
            path: "news/:post",
            loadComponent: () => import("./pages/store/post").then((m) => m.PostPage),
          },
        ],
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
