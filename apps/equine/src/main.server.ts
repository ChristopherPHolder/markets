import { mergeApplicationConfig, type StaticProvider } from "@angular/core";
import { type BootstrapContext, bootstrapApplication } from "@angular/platform-browser";
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { DEFAULT_LOCALE, localeOfPath } from "../shared/locales";
import type { Preferences } from "../shared/preferences";
import { App } from "./app/app";
import { appConfig } from "./app/app.config";
import { API_FETCH, API_ORIGIN } from "./app/core/api";
import { RESPONSE_STATUS, type ResponseStatus } from "./app/core/response-status";
import { LOCALE, MESSAGES, PREFERENCES } from "./app/i18n/i18n";
import { loadMessages } from "./app/i18n/load";

export interface RenderOptions {
  /** The HTML shell (the built `index.html`). */
  readonly document: string;
  /** Path and query of the page being rendered. */
  readonly url: string;
  readonly origin: string;
  /** In-process fetch used by the API client during SSR. */
  readonly fetch: typeof globalThis.fetch;
  readonly preferences: Preferences;
}

export interface RenderResult {
  readonly html: string;
  readonly status: number;
}

export async function render(options: RenderOptions): Promise<RenderResult> {
  const locale = localeOfPath(new URL(options.url, options.origin).pathname) ?? DEFAULT_LOCALE;
  const messages = await loadMessages(locale);
  const config = mergeApplicationConfig(appConfig, {
    providers: [provideServerRendering(), { provide: MESSAGES, useValue: messages }],
  });
  const status: ResponseStatus = { code: 200 };
  const platformProviders: StaticProvider[] = [
    { provide: API_FETCH, useValue: options.fetch },
    { provide: API_ORIGIN, useValue: options.origin },
    { provide: RESPONSE_STATUS, useValue: status },
    { provide: LOCALE, useValue: locale },
    { provide: PREFERENCES, useValue: options.preferences },
  ];
  const html = await renderApplication(
    (context: BootstrapContext) => bootstrapApplication(App, config, context),
    { document: options.document, url: options.url, platformProviders },
  );
  return { html, status: status.code };
}
