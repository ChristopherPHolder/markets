import { describe, expect, it } from "vite-plus/test";
import { redirectToLocale } from "./locale";

const request = (path: string, acceptLanguage?: string) =>
  new Request(`https://example.com${path}`, {
    headers: acceptLanguage ? { "accept-language": acceptLanguage } : {},
  });

describe("redirectToLocale", () => {
  it("sends pages without a language to the visitor's", () => {
    const res = redirectToLocale(request("/horses?breed=friesian", "nl-BE,nl;q=0.9"));
    expect(res?.status).toBe(302);
    expect(res?.headers.get("location")).toBe("/nl/horses?breed=friesian");
    expect(res?.headers.get("vary")).toBe("Accept-Language");
    expect(redirectToLocale(request("/"))?.headers.get("location")).toBe("/en");
  });

  it("leaves pages with a language alone", () => {
    expect(redirectToLocale(request("/de/horses", "fr"))).toBeUndefined();
  });
});
