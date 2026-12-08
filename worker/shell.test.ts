import { describe, expect, it } from "vite-plus/test";
import worker from "./index";

const SHELL = "<!doctype html><html><body><app-root></app-root></body></html>";

const env = (vars: Record<string, string>) => {
  const requested: string[] = [];
  const assets = {
    fetch: async (input: Request) => {
      requested.push(new URL(input.url).pathname);
      return new Response(SHELL, { headers: { "content-type": "text/html" } });
    },
  };
  return { env: { ASSETS: assets, ...vars } as unknown as Env, requested };
};

const get = (path: string, e: Env) =>
  worker.fetch!(
    new Request(`https://example.com${path}`) as Request<unknown, IncomingRequestCfProperties>,
    e,
  );

describe("client rendering", () => {
  it("serves the HTML shell for pages without running the server renderer", async () => {
    const { env: e, requested } = env({ RENDER_MODE: "client" });
    for (const path of ["/", "/clasificados?categoria=lancha", "/clasificado/some-boat-1"]) {
      const res = await get(path, e);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");
      expect(res.headers.get("cache-control")).toBe("no-cache");
      expect(await res.text()).toBe(SHELL);
    }
    // The shell is always the client build's index.html.
    expect(new Set(requested)).toEqual(new Set(["/"]));
  });

  it("still redirects the original site's URLs", async () => {
    const { env: e } = env({ RENDER_MODE: "client" });
    const res = await get("/contact/", e);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toContain("/contacto");
  });
});
