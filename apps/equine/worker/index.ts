import { handleShell, serverRendering } from "@markets/platform/shell";
import { handleApi } from "./api";
import { redirectToLocale } from "./locale";
import { pagePreferences } from "./preferences";
import { handleRobots } from "./seo";

/** In dev, Vite serves modules (`/@vite/client`, `/src/main.ts`, ...) through the assets binding. */
const isViteDevRequest = (pathname: string) =>
  pathname.startsWith("/@") ||
  pathname.startsWith("/node_modules/") ||
  pathname.startsWith("/src/") ||
  pathname.startsWith("/shared/") ||
  /\.[a-z0-9]+$/i.test(pathname);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handleApi(request, env);
    }
    if (url.pathname === "/robots.txt") return handleRobots();
    if (isViteDevRequest(url.pathname)) {
      // Static files are served before the Worker runs in production; in dev, Vite serves them.
      return import.meta.env.DEV
        ? env.ASSETS.fetch(request)
        : new Response("Not found", { status: 404 });
    }
    const redirect = redirectToLocale(request);
    if (redirect) return redirect;

    const { preferences, setCookie } = pagePreferences(request);
    let response: Response;
    if (serverRendering(env)) {
      // Loaded on demand: the server renderer is most of the bundle.
      const { handlePage } = await import("./ssr");
      response = await handlePage(request, env, (req) => handleApi(req, env), preferences);
    } else {
      response = await handleShell(request, env);
    }
    if (setCookie) {
      response = new Response(response.body, response);
      response.headers.append("set-cookie", setCookie);
    }
    return response;
  },
} satisfies ExportedHandler<Env>;
