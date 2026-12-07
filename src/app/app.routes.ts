import type { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", loadComponent: () => import("./pages/home").then((m) => m.Home) },
  { path: "**", loadComponent: () => import("./pages/not-found").then((m) => m.NotFound) },
];
