import angular from "@analogjs/vite-plugin-angular";
import { cloudflare } from "@cloudflare/vite-plugin";
import type { Plugin, UserConfig } from "vite-plus";

/**
 * Apply the Angular compiler to the browser (`client`) build and to the Worker, which
 * imports the app to server-render it. Other environments (if any) are left alone.
 */
function angularEnvironments(plugins: Plugin[], workerEnvironment: string): Plugin[] {
  const names = new Set(["client", workerEnvironment]);
  return plugins.map((plugin) => ({
    ...plugin,
    applyToEnvironment: (environment) => names.has(environment.name),
  }));
}

/**
 * In dev, Vite pre-bundles dependencies per environment. Analog only configures the Angular
 * linker for the default (client) optimizer, so the Worker's pre-bundled `@angular/*` would
 * be left partially compiled. Reuse the client optimizer's plugins for the Worker environment.
 */
function linkAngularInWorker(workerEnvironment: string): Plugin {
  return {
    name: "markets:link-angular-in-worker",
    configResolved(config) {
      const client = config.optimizeDeps;
      const worker = config.environments[workerEnvironment]?.optimizeDeps;
      if (!worker) return;
      const plugins = client.rolldownOptions?.plugins;
      worker.rolldownOptions = {
        ...worker.rolldownOptions,
        plugins: [worker.rolldownOptions?.plugins, plugins].filter(Boolean),
      };
      worker.include = [...(worker.include ?? []), ...(client.include ?? [])];
      worker.exclude = [...(worker.exclude ?? []), ...(client.exclude ?? [])];
    },
  };
}

export interface AngularWorkerAppOptions {
  /**
   * The Worker's `name` in `wrangler.jsonc`. The Cloudflare plugin uses it as the Vite
   * environment name of the Worker.
   */
  readonly worker: string;
  /** Extra dependencies to pre-bundle in dev. */
  readonly optimizeDeps?: ReadonlyArray<string>;
}

/**
 * The Vite config of an app in `apps/`: an Angular app (Analog, NGP compiler, tsrs type
 * checking) server-rendered by a Cloudflare Worker that also serves its API.
 */
export function angularWorkerApp(options: AngularWorkerAppOptions): UserConfig {
  return {
    // Analog's Angular plugin must come first.
    plugins: [
      angularEnvironments(
        angular({
          // NGP: Angular's native compiler (experimental, Angular >= 22.2).
          compilation: "ngp",
          // Type-check with tsrs, the TypeScript 7 checker that ships with Vite+.
          typeChecker: "tsrs",
          // Use NGP (not JIT) and the app tsconfig in tests as well.
          jit: false,
          tsconfig: "src/tsconfig.json",
        }),
        options.worker,
      ),
      // Tests import the Worker directly; no need to boot workerd under Vitest.
      !process.env["VITEST"] && cloudflare(),
      linkAngularInWorker(options.worker),
    ],
    // Keep Vite's TypeScript transform on. Analog's non-NGP compilers turn it off
    // globally, which would leave the Worker's TypeScript untransformed.
    oxc: {},
    resolve: {
      mainFields: ["module"],
    },
    // Pre-bundle every Angular entry point up front. Discovering one later (e.g. rxjs-interop
    // on a lazy route) re-optimizes and can briefly load two copies of @angular/core in dev.
    optimizeDeps: {
      include: [
        "@angular/common",
        "@angular/common/http",
        "@angular/core",
        "@angular/core/rxjs-interop",
        "@angular/forms",
        "@angular/platform-browser",
        "@angular/router",
        "effect",
        "effect/http",
        "effect/http-api",
        ...(options.optimizeDeps ?? []),
      ],
    },
  };
}
