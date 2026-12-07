import { inject, resource, type ResourceRef } from "@angular/core";
import type { Effect } from "effect";
import { Api, type ApiClient } from "./api";

/**
 * A signal-based `resource()` whose loader is an Effect built from the typed API client.
 * Re-runs whenever `params` changes; `undefined` params leave the resource idle.
 */
export function apiResource<P, A, E>(options: {
  params: () => P | undefined;
  load: (client: ApiClient, params: P) => Effect.Effect<A, E>;
}): ResourceRef<A | undefined> {
  const api = inject(Api);
  return resource({
    params: options.params,
    loader: ({ params, abortSignal }) =>
      api.run((client) => options.load(client, params), abortSignal),
  });
}
