/**
 * Permanent redirects for URLs of the original WordPress site that the rebuild doesn't have.
 * Search engines and old links still point at them.
 */
const EXACT: Readonly<Record<string, string>> = {
  "/contact": "/contacto",
  "/my-account": "/panel",
  // Template, shop and placeholder pages that only ever had demo or test content.
  "/quienes-somos": "/",
  "/faq": "/",
  "/clima": "/",
  "/proximamente": "/",
  "/tienda": "/",
  "/cart": "/",
  "/checkout": "/",
  "/page-404": "/",
};

const PREFIXES: ReadonlyArray<readonly [prefix: string, target: string]> = [
  ["/category/", "/blog"],
  ["/tag/", "/blog"],
  ["/producto/", "/"],
  ["/product-category/", "/"],
  ["/listivo_template/", "/"],
];

/** Where a legacy path now lives, or `null` when the rebuild serves it. */
export function legacyRedirect(pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const exact = EXACT[path.toLowerCase()];
  if (exact) return exact;
  const prefixed = PREFIXES.find(([prefix]) => `${path.toLowerCase()}/`.startsWith(prefix));
  return prefixed ? prefixed[1] : null;
}

export function handleLegacyRedirect(url: URL): Response | null {
  const target = legacyRedirect(url.pathname);
  return target ? Response.redirect(new URL(target, url.origin).href, 301) : null;
}
