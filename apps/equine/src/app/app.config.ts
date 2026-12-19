import {
  provideClientHydration,
  withEventReplay,
  withIncrementalHydration,
} from "@angular/platform-browser";
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from "@angular/core";
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from "@angular/router";
import { routes } from "./app.routes";

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Store pages (`/sellers/:slug/horses/:horse`) read their parent's `:slug`.
      withRouterConfig({ paramsInheritanceStrategy: "always" }),
      withInMemoryScrolling({ scrollPositionRestoration: "top", anchorScrolling: "enabled" }),
    ),
    provideClientHydration(withEventReplay(), withIncrementalHydration()),
  ],
};
