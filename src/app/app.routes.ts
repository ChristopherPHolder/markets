import type { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", loadComponent: () => import("./pages/home").then((m) => m.Home) },
  { path: "clasificados", loadComponent: () => import("./pages/search").then((m) => m.Search) },
  {
    path: "clasificados/:section",
    loadComponent: () => import("./pages/search").then((m) => m.Search),
  },
  {
    path: "clasificado/:slug",
    loadComponent: () => import("./pages/listing").then((m) => m.ListingPage),
  },
  { path: "**", loadComponent: () => import("./pages/not-found").then((m) => m.NotFound) },
];
