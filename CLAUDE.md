@AGENTS.md

## Commands

- `pnpm dev:all` — Next.js dev server **and** the WebSocket echo server (`server.js`) together; most feature work needs both.
- `pnpm test:coverage` — Jest with coverage; **fails the command** if statements/branches/functions/lines drop below 80% (`jest.config.ts`).
- `pnpm lint:fsd` — Steiger FSD structure/import checks (`steiger.config.ts` overrides the `pages`-layer rule, since this project renames it to `views`).
- `pnpm typecheck` — `next typegen && tsc --noEmit`.

## Architecture

Feature-Sliced Design under `src/` (`views` → `widgets` → `features` → `entities` → `shared`); root `app/` is the FSD **App** layer (Next App Router), kept as a thin routing shell. FSD's `pages` layer is renamed to `views` because Next's router-dir resolver throws if `pages`/`src/pages` and `app`/`src/app` land under different parents. Full layer map and rationale: [`PLAN.md`](./PLAN.md).

## Gotchas

- `src/entities/meeting` has two public entry points: `index.ts` (client-safe) and `server.ts` (server-only, imports `server-only`). Never re-export the server-only source from `index.ts` — it breaks the client build.
- Meeting dates are hardcoded ISO strings; format them via `shared/lib/format` with an explicit `timeZone: "UTC"`. Server-local default formatting causes a hydration mismatch.
