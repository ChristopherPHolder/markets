import { render } from "../src/main.server";

let cachedShell: Promise<string> | undefined;

/**
 * The HTML shell is the client build's `index.html` (with hashed asset URLs), read from the
 * assets binding. Cached per isolate in production; re-read in dev so Vite's transforms apply.
 */
function loadShell(env: Env, origin: string): Promise<string> {
  const load = () =>
    env.ASSETS.fetch(new Request(new URL("/", origin))).then((res) => {
      if (!res.ok) throw new Error(`Failed to load HTML shell: ${res.status}`);
      return res.text();
    });
  if (import.meta.env.DEV) return load();
  cachedShell ??= load().catch((error: unknown) => {
    cachedShell = undefined;
    throw error;
  });
  return cachedShell;
}

/** Server-render the Angular app for a page request. */
export async function handlePage(
  request: Request,
  env: Env,
  api: (request: Request) => Promise<Response>,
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
  });

  return new Response(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
