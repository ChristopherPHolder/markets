import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { EquineApi } from "../../../shared/api";

export type ApiClient = HttpApiClient.ForApi<typeof EquineApi>;

export type Runner = <A, E>(
  f: (client: ApiClient) => Effect.Effect<A, E>,
  signal?: AbortSignal,
) => Promise<A>;

/**
 * The typed client for the Effect `HttpApi` in `shared/api.ts`, with its HTTP layer. It is
 * the only module of the app that runs Effect, so it sits in its own chunk: `Api` loads it on
 * first use, and Effect stays out of the main bundle.
 */
export function runner(baseUrl: string, fetch: typeof globalThis.fetch): Runner {
  const client = HttpApiClient.make(EquineApi, { baseUrl }).pipe(
    Effect.provide(FetchHttpClient.layer),
    Effect.provideService(FetchHttpClient.Fetch, fetch),
  );
  return (f, signal) => Effect.runPromise(Effect.flatMap(client, f), { signal });
}
