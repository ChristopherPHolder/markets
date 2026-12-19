import { localeOfPath, negotiateLocale } from "../shared/locales";

/**
 * Pages without a language prefix (`/`, `/horses`) redirect to the visitor's language
 * (`/de`, `/de/horses`), picked from `Accept-Language`. Returns undefined for paths that
 * already have a language.
 */
export function redirectToLocale(request: Request): Response | undefined {
  const url = new URL(request.url);
  if (localeOfPath(url.pathname)) return undefined;
  const locale = negotiateLocale(request.headers.get("accept-language"));
  const rest = url.pathname === "/" ? "" : url.pathname.replace(/\/+$/, "");
  return new Response(null, {
    status: 302,
    headers: {
      location: `/${locale}${rest}${url.search}`,
      vary: "Accept-Language",
      "cache-control": "private, max-age=0",
    },
  });
}
