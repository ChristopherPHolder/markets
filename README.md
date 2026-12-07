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
  auth/      Password hashing, sessions and the Authentication middleware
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
- Read resources with `.data()`: Angular's `value()` throws while a resource is in its error state.

## Accounts and the seller panel

- Sessions: a random token in an httpOnly `mm_session` cookie; D1 stores only its SHA-256. Passwords use PBKDF2-SHA256 (Web Crypto).
- Endpoints that need a signed-in user go in a group with `.middleware(Authentication)` (`shared/auth.ts`); handlers read `CurrentUser`.
- `/panel` is guarded by `authGuard`. Photos are resized to WebP in the browser, uploaded to R2 (`MEDIA` binding) and served by the Worker from `/media/*`.
- Buyers' messages from listing pages land in the seller's inbox (`/panel/mensajes`). Seller phone numbers and emails are never rendered publicly; WhatsApp links are fetched on click.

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
2. Implement it in `worker/api.ts` (or a file it imports) with `HttpApiBuilder.group(...)`.
3. Call it from Angular with `apiResource({ params, load: (client, p) => client.<group>.<endpoint>(...) })`.

## Deploy

Once, create the D1 database (`wrangler d1 create markets`, then put its id in `wrangler.jsonc`) and the photo bucket (`wrangler r2 bucket create markets-media`). Then run:

```sh
pnpm deploy      # build, apply remote migrations, wrangler deploy
```

After changing `wrangler.jsonc` (bindings, vars, and so on), run `pnpm cf-typegen` to refresh `Env` types.
