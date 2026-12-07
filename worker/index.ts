import { handleApi } from "./api";
import { handlePage } from "./ssr";

/** In dev, Vite serves modules (`/@vite/client`, `/src/main.ts`, ...) through the assets binding. */
const isViteDevRequest = (pathname: string) =>
  pathname.startsWith("/@") ||
  pathname.startsWith("/node_modules/") ||
  pathname.startsWith("/src/") ||
  pathname.startsWith("/shared/") ||
  /\.[a-z0-9]+$/i.test(pathname);

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handleApi(request, env);
    }
    if (import.meta.env.DEV && isViteDevRequest(url.pathname)) {
      return env.ASSETS.fetch(request);
    }
    return handlePage(request, env, (req) => handleApi(req, env));
  },
} satisfies ExportedHandler<Env>;
