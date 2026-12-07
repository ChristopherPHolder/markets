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
  { path: "brokers", loadComponent: () => import("./pages/brokers").then((m) => m.Brokers) },
  {
    path: "user/:slug",
    loadComponent: () => import("./pages/user-profile").then((m) => m.UserProfile),
  },
  { path: "blog", loadComponent: () => import("./pages/blog").then((m) => m.Blog) },
  { path: "terminos-aviso", loadComponent: () => import("./pages/terms").then((m) => m.Terms) },
  {
    path: "login-and-register",
    loadComponent: () => import("./pages/login").then((m) => m.Login),
  },
  {
    path: "favoritos",
    loadComponent: () => import("./pages/favorites").then((m) => m.FavoritesPage),
  },
  { path: "comparar", loadComponent: () => import("./pages/compare").then((m) => m.ComparePage) },
  { path: "contacto", loadComponent: () => import("./pages/contact").then((m) => m.Contact) },
  // Blog posts live at the root (`/el-muelle-mas-largo-del-mundo`), like the original site.
  // Keep this after every fixed route.
  { path: ":slug", loadComponent: () => import("./pages/blog-post").then((m) => m.BlogPost) },
  { path: "**", loadComponent: () => import("./pages/not-found").then((m) => m.NotFound) },
];
