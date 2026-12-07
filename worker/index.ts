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

// Build once at module scope and reuse across requests.
const { handler } = HttpRouter.toWebHandler(ApiLive);

export default {
  fetch(request) {
    return handler(request);
  },
} satisfies ExportedHandler<Env>;
