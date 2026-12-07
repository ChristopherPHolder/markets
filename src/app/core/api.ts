import { isPlatformServer } from "@angular/common";
import {
  ApplicationRef,
  inject,
  Injectable,
  InjectionToken,
  makeStateKey,
  PLATFORM_ID,
  TransferState,
} from "@angular/core";
import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { MarketsApi } from "../../../shared/api";

export type ApiClient = HttpApiClient.ForApi<typeof MarketsApi>;

/**
 * The `fetch` used by the API client. In the browser this is the global fetch; during SSR
 * the Worker provides one that calls the Effect handler in-process (no network hop) and
 * forwards the incoming request's cookies.
 */
export const API_FETCH = new InjectionToken<typeof globalThis.fetch>("API_FETCH", {
  providedIn: "platform",
  factory: () => globalThis.fetch.bind(globalThis),
});

/** Origin the API is served from. Defaults to the page origin in the browser. */
export const API_ORIGIN = new InjectionToken<string>("API_ORIGIN", {
  providedIn: "platform",
  factory: () =>
    (globalThis as { location?: { origin: string } }).location?.origin ?? "http://localhost",
});

interface CachedResponse {
  readonly status: number;
  readonly contentType: string | null;
  readonly body: string;
}

/**
 * Typed client for the Effect `HttpApi` declared in `shared/api.ts`.
 *
 * GET responses (OK or 404) made during SSR are serialized into `TransferState`, and replayed once in the
 * browser while the app hydrates, so the client does not refetch what the server just rendered.
 */
@Injectable({ providedIn: "root" })
export class Api {
  private readonly baseFetch = inject(API_FETCH);
  private readonly origin = inject(API_ORIGIN);
  private readonly transferState = inject(TransferState);
  private readonly isServer = isPlatformServer(inject(PLATFORM_ID));
  private hydrating = !this.isServer;

  constructor() {
    if (this.hydrating) {
      void inject(ApplicationRef)
        .whenStable()
        .then(() => (this.hydrating = false));
    }
  }

  private readonly fetch: typeof globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    if (request.method !== "GET") return this.baseFetch(request);
    const key = makeStateKey<CachedResponse>(
      `api:${new URL(request.url).pathname}${new URL(request.url).search}`,
    );

    if (this.hydrating && this.transferState.hasKey(key)) {
      const cached = this.transferState.get(key, null)!;
      this.transferState.remove(key);
      return new Response(cached.body, {
        status: cached.status,
        headers: cached.contentType ? { "content-type": cached.contentType } : {},
      });
    }

    const response = await this.baseFetch(request);
    // 404s are cached too, so a not-found page does not refetch while it hydrates.
    if (this.isServer && (response.ok || response.status === 404)) {
      const body = await response.clone().text();
      this.transferState.set(key, {
        status: response.status,
        contentType: response.headers.get("content-type"),
        body,
      });
    }
    return response;
  };

  private readonly client = HttpApiClient.make(MarketsApi, { baseUrl: this.origin }).pipe(
    Effect.provide(FetchHttpClient.layer),
    Effect.provideService(FetchHttpClient.Fetch, this.fetch),
  );

  /** Build an Effect from the typed client, with the HTTP layer provided. */
  effect<A, E>(f: (client: ApiClient) => Effect.Effect<A, E>): Effect.Effect<A, E> {
    return Effect.flatMap(this.client, f);
  }

  /** Run a client call as a Promise, e.g. from a `resource()` loader. */
  run<A, E>(f: (client: ApiClient) => Effect.Effect<A, E>, signal?: AbortSignal): Promise<A> {
    return Effect.runPromise(this.effect(f), { signal });
  }
}
