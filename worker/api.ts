import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { MarketsApi } from "../shared/api";

const SystemLive = HttpApiBuilder.group(MarketsApi, "system", (handlers) =>
  handlers.handle("health", () =>
    Effect.sync(() => ({ status: "ok" as const, timestamp: new Date().toISOString() })),
  ),
);

const ApiLive = HttpApiBuilder.layer(MarketsApi).pipe(
  Layer.provide(SystemLive),
  Layer.provide(HttpServer.layerServices),
);

// Built once per isolate and reused across requests.
const { handler } = HttpRouter.toWebHandler(ApiLive, { disableLogger: true });

/** Handle an `/api/*` request with the Effect HttpApi. */
export function handleApi(request: Request, _env: Env): Promise<Response> {
  return handler(request);
}
