import { DOCUMENT } from "@angular/common";
import { inject, Injectable } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { DEFAULT_LOCALE, LOCALES, OG_LOCALES, switchLocale } from "../../../shared/locales";
import { I18n } from "../i18n/i18n";
import { API_ORIGIN } from "./api";

export interface PageMeta {
  /** Page title, without the site name. Omit for the home page. */
  readonly title?: string;
  readonly description?: string;
  readonly image?: string | null;
  readonly type?: "website" | "product";
  /** JSON-LD structured data for the page. */
  readonly jsonLd?: object;
  readonly noindex?: boolean;
}

/**
 * Sets the document title, description, canonical URL, the page's other languages (hreflang),
 * Open Graph tags and JSON-LD.
 */
@Injectable({ providedIn: "root" })
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly origin = inject(API_ORIGIN);
  private readonly i18n = inject(I18n);

  set(page: PageMeta): void {
    const { site } = this.i18n.m;
    const title = page.title ? `${page.title} – ${site.name}` : `${site.name} – ${site.tagline}`;
    const description = (page.description ?? site.description)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 300);
    const path = this.document.location?.pathname ?? `/${this.i18n.locale}`;
    const url = new URL(path, this.origin).toString();

    this.title.setTitle(title);
    this.tag("name", "description", description);
    this.tag("name", "robots", page.noindex ? "noindex, nofollow" : "index, follow");
    this.tag("property", "og:site_name", site.name);
    this.tag("property", "og:locale", OG_LOCALES[this.i18n.locale]);
    this.tag("property", "og:type", page.type ?? "website");
    this.tag("property", "og:title", title);
    this.tag("property", "og:description", description);
    this.tag("property", "og:url", url);
    if (page.image) this.tag("property", "og:image", page.image);
    else this.meta.removeTag('property="og:image"');
    this.tag("name", "twitter:card", page.image ? "summary_large_image" : "summary");

    const head = this.document.head;
    for (const link of Array.from(head.querySelectorAll('link[rel="canonical"], link[hreflang]'))) {
      link.remove();
    }
    this.link({ rel: "canonical", href: url });
    // The same page in every language, and the English one for everyone else.
    if (!page.noindex) {
      for (const locale of LOCALES) {
        this.link({
          rel: "alternate",
          hreflang: locale,
          href: new URL(switchLocale(path, locale), this.origin).toString(),
        });
      }
      this.link({
        rel: "alternate",
        hreflang: "x-default",
        href: new URL(switchLocale(path, DEFAULT_LOCALE), this.origin).toString(),
      });
    }

    head.querySelector('script[data-seo="jsonld"]')?.remove();
    if (page.jsonLd) {
      const script = this.document.createElement("script");
      script.setAttribute("type", "application/ld+json");
      script.setAttribute("data-seo", "jsonld");
      script.textContent = JSON.stringify(page.jsonLd).replace(/</g, "\\u003c");
      head.appendChild(script);
    }
  }

  private link(attributes: Readonly<Record<string, string>>): void {
    const link = this.document.createElement("link");
    for (const [name, value] of Object.entries(attributes)) link.setAttribute(name, value);
    this.document.head.appendChild(link);
  }

  private tag(attr: "name" | "property", key: string, content: string): void {
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }
}
