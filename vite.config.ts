import angular from "@analogjs/vite-plugin-angular";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, type Plugin } from "vite-plus";

/**
 * Restrict plugins to the browser (`client`) environment. Without this, the
 * Angular compiler also processes the Worker build and drops exports from
 * modules shared between the two (e.g. `shared/api.ts`).
 */
function clientOnly(plugins: Plugin[]): Plugin[] {
  return plugins.map((plugin) => ({
    ...plugin,
    applyToEnvironment: (environment) => environment.name === "client",
  }));
}

export default defineConfig({
  // Analog's Angular plugin must come first.
  plugins: [
    clientOnly(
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
