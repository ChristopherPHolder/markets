# Markets

The yellow pages for boats in Mexico.

## Stack

- **[Vite+](https://viteplus.dev)** (`vp`) for dev, build, test, lint and format, with **pnpm**.
- **Angular 22** via [`@analogjs/vite-plugin-angular`](https://analogjs.org/docs/packages/vite-plugin-angular/overview), using the experimental **NGP** compiler, with template type-checking by `tsrs`.
- **Cloudflare Workers** via [`@cloudflare/vite-plugin`](https://developers.cloudflare.com/workers/vite-plugin/). One Worker serves the SPA as static assets and handles `/api/*`.
- **[Effect](https://effect.website)** `HttpApi` for the backend. The API contract lives in `shared/` and is used by both sides.

```
src/      Angular app (browser)
worker/   Cloudflare Worker entry, implementing the Effect HttpApi
shared/   API contract (Effect Schema + HttpApi), imported by src/ and worker/
```

## Develop

```sh
pnpm install     # also generates Worker types (worker-configuration.d.ts)
vp dev           # Angular + Worker (in workerd) with HMR
vp check         # format, lint and type-check
vp test          # unit tests
vp build         # production build into dist/
vp preview       # serve the production build in workerd
```

## Adding an API endpoint

1. Declare it in `shared/api.ts` (add an endpoint to a group, or a new group).
2. Implement it in `worker/index.ts` with `HttpApiBuilder.group(...)`.
3. Call it from Angular, typed with the schemas from `shared/api.ts`.

## Deploy

```sh
pnpm deploy      # vp build && wrangler deploy
```

After changing `wrangler.jsonc` (bindings, vars, and so on), run `pnpm cf-typegen` to refresh `Env` types.
