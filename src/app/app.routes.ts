import type { Routes } from "@angular/router";
import { LANDING_PAGES } from "../../shared/landing-pages";
import { authGuard } from "./core/auth-guard";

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
    path: "recuperar-contrasena",
    loadComponent: () => import("./pages/password-reset").then((m) => m.PasswordReset),
  },
  {
    path: "favoritos",
    loadComponent: () => import("./pages/favorites").then((m) => m.FavoritesPage),
  },
  { path: "comparar", loadComponent: () => import("./pages/compare").then((m) => m.ComparePage) },
  {
    path: "panel",
    canActivate: [authGuard],
    loadComponent: () => import("./pages/panel/panel-layout").then((m) => m.PanelLayout),
    children: [
      {
        path: "",
        loadComponent: () => import("./pages/panel/dashboard").then((m) => m.PanelDashboard),
      },
      {
        path: "create",
        loadComponent: () => import("./pages/panel/listing-form").then((m) => m.ListingForm),
      },
      {
        path: "edit/:id",
        loadComponent: () => import("./pages/panel/listing-form").then((m) => m.ListingForm),
      },
      {
        path: "mensajes",
        loadComponent: () => import("./pages/panel/messages").then((m) => m.PanelMessages),
      },
      {
        path: "perfil",
        loadComponent: () => import("./pages/panel/profile").then((m) => m.PanelProfile),
      },
    ],
  },
  { path: "contacto", loadComponent: () => import("./pages/contact").then((m) => m.Contact) },
  {
    path: "contacto-banner",
    data: { variant: "banner" },
    loadComponent: () => import("./pages/contact").then((m) => m.Contact),
  },
  // SEO landing pages from the original site (`/yates-en-venta`, ...): search with fixed filters.
  ...LANDING_PAGES.map((page) => ({
    path: page.slug,
    data: { landing: page.slug },
    loadComponent: () => import("./pages/search").then((m) => m.Search),
  })),
  // Blog posts live at the root (`/el-muelle-mas-largo-del-mundo`), like the original site.
  // Keep this after every fixed route.
  { path: ":slug", loadComponent: () => import("./pages/blog-post").then((m) => m.BlogPost) },
  { path: "**", loadComponent: () => import("./pages/not-found").then((m) => m.NotFound) },
];
