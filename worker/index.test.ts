import { describe, expect, it } from "vite-plus/test";
import { handleApi } from "./api";

const call = (path: string) => handleApi(new Request(`http://localhost${path}`), {} as Env);

describe("worker api", () => {
  it("GET /api/health returns ok", async () => {
    const res = await call("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "ok" });
  });

  it("unknown /api routes return 404", async () => {
    const res = await call("/api/does-not-exist");
    expect(res.status).toBe(404);
  });
});
