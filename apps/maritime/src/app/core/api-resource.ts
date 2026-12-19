import { computed, inject, resource, type ResourceRef, type Signal } from "@angular/core";
import type { Effect } from "effect";
import { Api, type ApiClient } from "./api";

export interface ApiResource<A> extends ResourceRef<A | undefined> {
  /**
   * The loaded value, or undefined while idle, loading or failed. Unlike `value()`, it never
   * throws: Angular's `value()` throws while the resource is in an error state.
   */
  readonly data: Signal<A | undefined>;
}

/**
 * A signal-based `resource()` whose loader is an Effect built from the typed API client.
 * Re-runs whenever `params` changes; `undefined` params leave the resource idle.
 */
export function apiResource<P, A, E>(options: {
  params: () => P | undefined;
  load: (client: ApiClient, params: P) => Effect.Effect<A, E>;
}): ApiResource<A> {
  const api = inject(Api);
  const ref = resource({
    params: options.params,
    loader: ({ params, abortSignal }) =>
      api.run((client) => options.load(client, params), abortSignal),
  });
  const data = computed(() => (ref.hasValue() ? ref.value() : undefined));
  return Object.assign(ref, { data });
}
