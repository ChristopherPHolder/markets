# Markets

The yellow pages for boats in Mexico.

## Stack

- **[Vite+](https://viteplus.dev)** (`vp`) for dev, build, test, lint and format, with **pnpm**.
- **Angular 22** via [`@analogjs/vite-plugin-angular`](https://analogjs.org/docs/packages/vite-plugin-angular/overview), using the experimental **NGP** compiler, with template type-checking by `tsrs`.
- **Cloudflare Workers** via [`@cloudflare/vite-plugin`](https://developers.cloudflare.com/workers/vite-plugin/). One Worker server-renders every page (Angular SSR + hydration) and handles `/api/*`; static assets are served directly.
- **[Effect](https://effect.website)** `HttpApi` for the backend. The API contract lives in `shared/` and is used by both sides.

```
src/         Angular app (rendered in the Worker, hydrated in the browser)
worker/      Cloudflare Worker: SSR + the Effect HttpApi
  repos/     Effect services over D1 (@effect/sql-d1)
shared/      Domain schemas + API contract, imported by src/ and worker/
migrations/  D1 migrations (schema and data import)
```

## Server-side rendering

- `worker/index.ts` routes `/api/*` to the Effect handler and everything else to `worker/ssr.ts`.
- `worker/ssr.ts` renders `src/main.server.ts` with `@angular/platform-server` into the client build's `index.html` shell.
- During SSR the frontend's Effect `HttpApiClient` (`src/app/core/api.ts`) calls the API in-process, forwarding cookies. GET responses go into `TransferState` so the browser doesn't refetch while hydrating.
- Pages load data with `apiResource()` (`src/app/core/api-resource.ts`). SSR waits for it to settle.
- Call `setResponseStatus(404)` from a page to set the HTTP status of the SSR response.

## Develop

```sh
pnpm install     # also generates Worker types (worker-configuration.d.ts)
pnpm db:migrate  # apply D1 migrations to the local database
vp dev           # Angular + Worker (in workerd) with HMR
vp check         # format, lint and type-check
vp test          # unit tests
vp build         # production build into dist/
vp preview       # serve the production build in workerd
```

## Adding an API endpoint

1. Declare it in `shared/api.ts` (add an endpoint to a group, or a new group).
2. Implement it in `worker/index.ts` with `HttpApiBuilder.group(...)`.
3. Call it from Angular with `apiResource({ params, load: (client, p) => client.<group>.<endpoint>(...) })`.

## Deploy

Create the D1 database once with `wrangler d1 create markets` and put its id in `wrangler.jsonc`. Then run:

```sh
pnpm deploy      # build, apply remote migrations, wrangler deploy
```

After changing `wrangler.jsonc` (bindings, vars, and so on), run `pnpm cf-typegen` to refresh `Env` types.
