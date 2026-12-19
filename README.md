# Markets

Online marketplaces built on one stack: Angular with server-side rendering, on a Cloudflare Worker with an Effect API and a D1 database.

| App                                        | What it is                                             |
| ------------------------------------------ | ------------------------------------------------------ |
| [`apps/maritime`](apps/maritime/README.md) | Boats in Mexico (Mexico Marino)                        |
| [`apps/equine`](apps/equine/README.md)     | Horses and equestrian goods, worldwide, in 9 languages |

## Layout

```
apps/<name>/          One marketplace: Angular app (src/), Worker (worker/), API contract (shared/), D1 migrations
packages/platform/    Plumbing every app shares: password hashing, sessions, D1, the HTML shell, email, Vite setup
docs/                 Research and decisions
```

Workspace-wide settings live at the root: the pnpm workspace, `tsconfig.base.json`, and the format and lint rules in `vite.config.ts`. Each app has its own `vite.config.ts` (Angular and Cloudflare plugins), `wrangler.jsonc` and `package.json`.

## Commands

```sh
pnpm install              # every app; also generates each Worker's types
vp check                  # format, lint and type-check the whole workspace
vp run -r test            # every app's tests
vp -C apps/maritime dev   # run one app
```

Deploy an app from its folder with `pnpm run deploy` (see its README).
