import type { Routes, UrlMatcher } from "@angular/router";
import { isCategory } from "../../shared/vocabulary";
import { authGuard } from "./core/auth-guard";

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
        path: "stables",
        loadComponent: () => import("./pages/sellers").then((m) => m.Sellers),
      },
      {
        path: "stallions",
        loadComponent: () => import("./pages/stallions").then((m) => m.Stallions),
      },
      // Stores used to live under /sellers.
      { path: "sellers", redirectTo: "stables" },
      { path: "sellers/:slug", redirectTo: "stables/:slug" },
      { path: "sellers/:slug/:tab", redirectTo: "stables/:slug/:tab" },
      { path: "sellers/:slug/:tab/:item", redirectTo: "stables/:slug/:tab/:item" },
      {
        path: "stables/:slug",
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
        path: "village",
        loadComponent: () => import("./pages/village/village").then((m) => m.Village),
      },
      {
        path: "village/products",
        loadComponent: () => import("./pages/village/products").then((m) => m.VillageProducts),
      },
      {
        path: "village/stands/:slug",
        loadComponent: () => import("./pages/village/stand").then((m) => m.Stand),
      },
      {
        path: "village/stands/:slug/:product",
        loadComponent: () => import("./pages/village/product").then((m) => m.ProductPage),
      },
      {
        path: "sign-in",
        loadComponent: () => import("./pages/account/sign-in").then((m) => m.SignIn),
      },
      {
        path: "forgot-password",
        loadComponent: () =>
          import("./pages/account/forgot-password").then((m) => m.ForgotPassword),
      },
      {
        path: "reset-password",
        loadComponent: () => import("./pages/account/reset-password").then((m) => m.ResetPassword),
      },
      {
        path: "account",
        canActivate: [authGuard],
        children: [
          {
            path: "",
            loadComponent: () =>
              import("./pages/account/dashboard").then((m) => m.AccountDashboard),
          },
          {
            path: "messages",
            loadComponent: () => import("./pages/account/messages").then((m) => m.Messages),
          },
          {
            path: "messages/:id",
            loadComponent: () => import("./pages/account/thread").then((m) => m.Thread),
          },
          {
            path: "searches",
            loadComponent: () => import("./pages/account/searches").then((m) => m.SavedSearches),
          },
          {
            path: "password",
            loadComponent: () =>
              import("./pages/account/password-form").then((m) => m.PasswordForm),
          },
          {
            path: "sell",
            loadComponent: () => import("./pages/account/sell").then((m) => m.Sell),
          },
          {
            // `horse` or `vehicle`.
            path: "sell/:kind",
            loadComponent: () => import("./pages/account/listing-form").then((m) => m.ListingForm),
          },
          {
            path: "listings/:id",
            loadComponent: () => import("./pages/account/listing-form").then((m) => m.ListingForm),
          },
          {
            path: "stable",
            loadComponent: () => import("./pages/account/stable-form").then((m) => m.StableForm),
          },
          {
            // `new`, or the horse's id.
            path: "horses/:id",
            loadComponent: () => import("./pages/account/horse-form").then((m) => m.HorseForm),
          },
          {
            path: "posts/:id",
            loadComponent: () => import("./pages/account/post-form").then((m) => m.PostForm),
          },
          {
            path: "stand",
            loadComponent: () => import("./pages/account/stand-form").then((m) => m.StandForm),
          },
          {
            path: "products/:id",
            loadComponent: () => import("./pages/account/product-form").then((m) => m.ProductForm),
          },
        ],
      },
      {
        path: "watchlist",
        loadComponent: () => import("./pages/watchlist").then((m) => m.WatchlistPage),
      },
      {
        path: "compare",
        loadComponent: () => import("./pages/compare").then((m) => m.ComparePage),
      },
      { path: "bag", loadComponent: () => import("./pages/bag").then((m) => m.BagPage) },
      {
        path: "checkout",
        loadComponent: () => import("./pages/checkout").then((m) => m.Checkout),
      },
      {
        path: "orders/:number",
        loadComponent: () => import("./pages/order").then((m) => m.OrderPage),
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
