import angular from "@analogjs/vite-plugin-angular";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, type Plugin } from "vite-plus";

/** Vite environment name the Cloudflare plugin gives the Worker (its `name` in wrangler.jsonc). */
const WORKER_ENVIRONMENT = "markets";

/**
 * Apply the Angular compiler to the browser (`client`) build and to the Worker, which
 * imports the app to server-render it. Other environments (if any) are left alone.
 */
function angularEnvironments(plugins: Plugin[]): Plugin[] {
  const names = new Set(["client", WORKER_ENVIRONMENT]);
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
function linkAngularInWorker(environmentName: string): Plugin {
  return {
    name: "markets:link-angular-in-worker",
    configResolved(config) {
      const client = config.optimizeDeps;
      const worker = config.environments[environmentName]?.optimizeDeps;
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

export default defineConfig({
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
        tsconfig: "tsconfig.app.json",
      }),
    ),
    // Tests import the Worker directly; no need to boot workerd under Vitest.
    !process.env["VITEST"] && cloudflare(),
    linkAngularInWorker(WORKER_ENVIRONMENT),
  ],
  // Keep Vite's TypeScript transform on. Analog's non-NGP compilers turn it off
  // globally, which would leave the Worker's TypeScript untransformed.
  oxc: {},
  resolve: {
    mainFields: ["module"],
  },
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
});
