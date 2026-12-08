import { handleApi } from "./api";
import { handleMedia, MEDIA_PATH, type MediaEnv } from "./media";
import { handleLegacyRedirect } from "./redirects";
import { handleRobots, handleSitemap } from "./seo";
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
    // Before the dev asset check, which would otherwise claim these file-like paths.
    if (url.pathname === "/sitemap.xml") return handleSitemap(request, env);
    if (url.pathname === "/robots.txt") return handleRobots(request);
    if (url.pathname.startsWith(MEDIA_PATH))
      return handleMedia(request, (env as Env & MediaEnv).MEDIA);
    if (import.meta.env.DEV && isViteDevRequest(url.pathname)) {
      return env.ASSETS.fetch(request);
    }
    const redirect = handleLegacyRedirect(url);
    if (redirect) return redirect;
    return handlePage(request, env, (req) => handleApi(req, env));
  },
} satisfies ExportedHandler<Env>;
