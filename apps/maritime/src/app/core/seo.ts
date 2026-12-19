import { DOCUMENT } from "@angular/common";
import { inject, Injectable } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { API_ORIGIN } from "./api";
import { SITE } from "./site";

export interface PageMeta {
  /** Page title, without the site name. Omit for the home page. */
  readonly title?: string;
  readonly description?: string;
  readonly image?: string | null;
  /** Path of the canonical URL (defaults to the current path, without query). */
  readonly path?: string;
  readonly type?: "website" | "article" | "product";
  /** JSON-LD structured data for the page. */
  readonly jsonLd?: object;
  readonly noindex?: boolean;
}

/** Sets the document title, description, canonical URL, Open Graph tags and JSON-LD. */
@Injectable({ providedIn: "root" })
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly origin = inject(API_ORIGIN);

  set(page: PageMeta): void {
    const title = page.title ? `${page.title} – ${SITE.name}` : `${SITE.name} – ${SITE.tagline}`;
    const description = (page.description ?? SITE.description)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 300);
    const path = page.path ?? this.document.location?.pathname ?? "/";
    const url = new URL(path, this.origin).toString();
    const image = page.image ?? new URL("/images/hero-cancun.webp", this.origin).toString();

    this.title.setTitle(title);
    this.tag("name", "description", description);
    this.tag("name", "robots", page.noindex ? "noindex, nofollow" : "index, follow");
    this.tag("property", "og:site_name", SITE.name);
    this.tag("property", "og:locale", "es_MX");
    this.tag("property", "og:type", page.type ?? "website");
    this.tag("property", "og:title", title);
    this.tag("property", "og:description", description);
    this.tag("property", "og:url", url);
    this.tag("property", "og:image", image);
    this.tag("name", "twitter:card", "summary_large_image");

    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      this.document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", url);

    this.document.head.querySelector('script[data-seo="jsonld"]')?.remove();
    if (page.jsonLd) {
      const script = this.document.createElement("script");
      script.setAttribute("type", "application/ld+json");
      script.setAttribute("data-seo", "jsonld");
      script.textContent = JSON.stringify(page.jsonLd).replace(/</g, "\\u003c");
      this.document.head.appendChild(script);
    }
  }

  private tag(attr: "name" | "property", key: string, content: string): void {
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }
}
