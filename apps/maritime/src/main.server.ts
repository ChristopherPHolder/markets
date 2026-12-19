import { mergeApplicationConfig, type StaticProvider } from "@angular/core";
import { type BootstrapContext, bootstrapApplication } from "@angular/platform-browser";
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { App } from "./app/app";
import { appConfig } from "./app/app.config";
import { API_FETCH, API_ORIGIN } from "./app/core/api";
import { RESPONSE_STATUS, type ResponseStatus } from "./app/core/response-status";

const serverConfig = mergeApplicationConfig(appConfig, {
  providers: [provideServerRendering()],
});

export interface RenderOptions {
  /** The HTML shell (the built `index.html`). */
  readonly document: string;
  /** Path and query of the page being rendered. */
  readonly url: string;
  readonly origin: string;
  /** In-process fetch used by the API client during SSR. */
  readonly fetch: typeof globalThis.fetch;
}

export interface RenderResult {
  readonly html: string;
  readonly status: number;
}

export async function render(options: RenderOptions): Promise<RenderResult> {
  const status: ResponseStatus = { code: 200 };
  const platformProviders: StaticProvider[] = [
    { provide: API_FETCH, useValue: options.fetch },
    { provide: API_ORIGIN, useValue: options.origin },
    { provide: RESPONSE_STATUS, useValue: status },
  ];
  const html = await renderApplication(
    (context: BootstrapContext) => bootstrapApplication(App, serverConfig, context),
    { document: options.document, url: options.url, platformProviders },
  );
  return { html, status: status.code };
}
