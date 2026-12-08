import { describe, expect, it } from "vite-plus/test";
import { LANDING_PAGES } from "../shared/landing-pages";
import { handleLegacyRedirect, legacyRedirect } from "./redirects";

describe("legacy redirects", () => {
  it("maps the original site's pages, with or without a trailing slash", () => {
    expect(legacyRedirect("/contact/")).toBe("/contacto");
    expect(legacyRedirect("/my-account")).toBe("/panel");
    expect(legacyRedirect("/tienda/")).toBe("/");
    expect(legacyRedirect("/category/market-marino/refacciones/")).toBe("/blog");
    expect(legacyRedirect("/tag/mercury/")).toBe("/blog");
    expect(legacyRedirect("/producto/bump-up/")).toBe("/");
  });

  it("leaves the rebuild's own pages alone", () => {
    for (const path of [
      "/",
      "/contacto",
      "/blog",
      "/categoryx",
      "/el-muelle-mas-largo-del-mundo",
    ]) {
      expect(legacyRedirect(path)).toBeNull();
    }
    for (const page of LANDING_PAGES) expect(legacyRedirect(`/${page.slug}/`)).toBeNull();
  });

  it("answers with a 301 on the request's origin", () => {
    const res = handleLegacyRedirect(new URL("https://example.mx/faq/?x=1"));
    expect(res?.status).toBe(301);
    expect(res?.headers.get("location")).toBe("https://example.mx/");
  });
});
