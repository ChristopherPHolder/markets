/** The bindings the shell needs: the static assets of the client build. */
export interface ShellEnv {
  readonly ASSETS: Fetcher;
}

let cachedShell: Promise<string> | undefined;

/**
 * The HTML shell is the client build's `index.html` (with hashed asset URLs), read from the
 * assets binding. Cached per isolate in production; re-read in dev so Vite's transforms apply.
 */
export function loadShell(env: ShellEnv, origin: string): Promise<string> {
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

/** How pages are rendered (`RENDER_MODE` in an app's `wrangler.jsonc`). */
export interface RenderEnv {
  /**
   * `server`: Angular SSR in the Worker. Needs Workers Paid: a render takes far more than the
   * free plan's 10 ms of CPU. Anything else: the Worker serves the HTML shell and the browser
   * renders the page.
   */
  readonly RENDER_MODE?: string;
}

export const serverRendering = (env: RenderEnv) => env.RENDER_MODE === "server";

/** Serve the HTML shell for a page request; the browser renders the page. */
export async function handleShell(request: Request, env: ShellEnv): Promise<Response> {
  const html = await loadShell(env, new URL(request.url).origin);
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" },
  });
}
