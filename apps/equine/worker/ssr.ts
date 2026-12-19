import { loadShell } from "@markets/platform/shell";
import { render } from "../src/main.server";
import type { Preferences } from "../shared/preferences";

/** Server-render the Angular app for a page request. */
export async function handlePage(
  request: Request,
  env: Env,
  api: (request: Request) => Promise<Response>,
  preferences: Preferences,
): Promise<Response> {
  const url = new URL(request.url);
  const cookie = request.headers.get("cookie");

  // In-process fetch for the API client: no network hop, and the visitor's cookies are forwarded.
  const fetch: typeof globalThis.fetch = (input, init) => {
    const req = new Request(input, init);
    if (cookie && !req.headers.has("cookie")) req.headers.set("cookie", cookie);
    return api(req);
  };

  const { html, status } = await render({
    document: await loadShell(env, url.origin),
    url: url.pathname + url.search,
    origin: url.origin,
    fetch,
    preferences,
  });

  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      // Pages depend on the visitor's preferences cookie (currency, height unit).
      "cache-control": "private, no-cache",
    },
  });
}
