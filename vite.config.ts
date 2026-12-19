import { defineConfig } from "vite-plus";

/**
 * Workspace-wide format and lint settings. Each app in `apps/` has its own `vite.config.ts`
 * for building, serving and testing it.
 */
export default defineConfig({
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
});
