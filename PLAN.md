# Live Chat Support — Implementation Plan (Feature-Sliced Design)

> On approval, this file is committed verbatim to the repo root as `PLAN.md` (first commit of branch 1).

## Context

`next-light-chat` is a bare `create-next-app` scaffold — **Next 16.3.0** (App Router, Turbopack by default), React 19.2, Tailwind v4, pnpm, TypeScript strict. Only `app/layout.tsx` and `app/page.tsx` exist; no data layer, no state library, no tests.

We're building a `/chat` mini-page with two halves:

1. **Meetings list** — must be in the server-rendered HTML (readable with JS disabled), then handed to TanStack Query so an "Update" button refetches without a page reload.
2. **WebSocket chat** against the provided echo server (`node server.js`, port 8081), which echoes each message after 300ms and hard-terminates the socket every 25–35s. The disconnects are the point: the UI has to survive them visibly and without losing messages.

Constraints from the brief: App Router only (no Pages Router, no pure CSR), TypeScript, TanStack Query, Tailwind, Zustand preferred, feature branches with atomic commits. Architecture: **Feature-Sliced Design**, per `.claude/skills/fsd-architect/SKILL.md`.

Decisions confirmed with the user:
- The echo is **both** a delivery ack (matched by message id → `✓✓`) **and** a reply bubble from "Support".
- Tests: Jest + RTL (per `.claude/rules/`), **≥80% coverage on every metric**, enforced by config.
- Three sequential feature branches, each merged to `main` before the next starts.
- Unsent messages **persist to `localStorage`** — they survive a page reload, not just a reconnect.
- FSD's Pages layer is renamed to **`src/views/`** (rationale below).

---

## Two architectural decisions worth stating up front

### 1. FSD Pages layer → `src/views/`

Next 16 resolves router directories in `node_modules/next/dist/lib/find-pages-dir.js:38`: it looks for `./pages` then `./src/pages`, and `./app` then `./src/app`, and **throws** if the two land in different parents. So FSD's `src/pages/` + Next's root `app/` fails the build outright, and relocating Next to `src/app/` makes Next compile every FSD file under `src/pages/` into a route.

We rename the layer to `src/views/` — the standard Next.js workaround. Import direction, slicing, segments, and public APIs are unchanged; only the directory name differs. No Pages Router directory exists anywhere, which is what the brief asked for.

### 2. Root `app/` **is** the FSD App layer

Rather than having both a Next `app/` and an FSD `src/app/`, the root `app/` directory serves the App layer's job as the skill defines it — routing, providers, global styles, entrypoint. Route files stay thin wrappers (`export { ChatPage as default } from "@/views/chat"`). This avoids two directories named `app` meaning different things.

`@/*` is repointed from `./*` to `./src/*` in `tsconfig.json`. Root `app/` reaches into `src/` through `@/`; nothing in `src/` ever imports from `app/`.

---

## Layer map

```
app/                                   # FSD App layer (Next App Router)
  layout.tsx                           # <Providers>, metadata, globals.css
  providers.tsx                        # 'use client' QueryClientProvider
  globals.css
  page.tsx                             # redirect('/chat')
  chat/page.tsx                        # export { ChatPage as default } from "@/views/chat"
  api/meetings/route.ts                # GET → Response.json(await getMeetings())

src/
  views/chat/                          # Pages layer (renamed)
    ui/chat-page.tsx                   # async RSC: prefetch → HydrationBoundary → 2-col grid
    index.ts

  widgets/
    meetings-board/                    # panel: header + refresh action + card list + states
    chat-box/                          # panel: connection badge + feed + composer + retry-all

  features/
    refresh-meetings/                  # ui/refresh-meetings-button.tsx
    send-message/                      # ui/message-composer.tsx
    retry-message/                     # ui/retry-message-button.tsx, ui/retry-all-button.tsx
    chat-connection/                   # model/use-chat-connection.ts, ui/connection-badge.tsx

  entities/
    meeting/
      model/types.ts                   # zod schema + Meeting type
      api/meeting-queries.ts           # meetingsQueryKey, fetchMeetings() (browser)
      api/get-meetings.server.ts       # 'server-only' + hardcoded mock source
      ui/meeting-card.tsx, ui/meeting-status-badge.tsx
      index.ts                         # client-safe public API
      server.ts                        # server-only public API  ← see note
    message/
      model/types.ts                   # ChatMessage, MessageStatus, wire schema
      model/chat-store.ts              # zustand + persist(localStorage)
      ui/message-bubble.tsx, ui/message-status-icon.tsx
      index.ts

  shared/
    api/query-client.ts                # getQueryClient() — per-request server / browser singleton
    lib/ws/create-reconnecting-socket.ts   # generic WS client, backoff, injectable factory
    lib/id/create-id.ts
    lib/format/format-date-time.ts
    config/env.ts                      # WS_URL from NEXT_PUBLIC_WS_URL
    ui/button/, ui/panel/, ui/status-dot/

server.js                              # echo server, verbatim from the brief + one startup log
```

Conventions: kebab-case files and directories, PascalCase named component exports, no default exports from slices, no wildcard re-exports, cross-slice imports only through a slice's `index.ts`.

### Where the shared state lives, and why

`send-message`, `retry-message`, and `chat-connection` all touch the same message collection. Features cannot import each other sideways, so the store cannot live in any one of them. It sits in **`entities/message/model/chat-store.ts`** — the entity owns its own data model, and all three features import downward from it. No sideways edge, no duplicated state.

Same reasoning for `refresh-meetings`: the button never receives the list via props. It calls `refetch`/`invalidateQueries` on `meetingsQueryKey` from `entities/meeting`, and reads pending state via TanStack's `useIsFetching`. The widget and the feature stay independent.

### The `server-only` barrel hazard

`entities/meeting` holds both browser code (`fetchMeetings`) and server-only code (the mock source read by the route handler and the RSC prefetch). If `get-meetings.server.ts` carried `import "server-only"` and were re-exported from `index.ts`, any client component importing the slice would break the build.

So the slice gets **two public entry points**: `index.ts` (client-safe) and `server.ts` (server-only, not referenced by `index.ts`). Only `app/api/meetings/route.ts` and `views/chat` import `@/entities/meeting/server`.

---

## Behaviour

### Meetings

`get-meetings.server.ts` is the single source consumed by both the route handler and the RSC prefetch — the page calls it directly rather than making an HTTP round-trip to our own server. The browser calls `fetchMeetings()` → `GET /api/meetings` → zod-parsed. Same query key `['meetings']` on both sides, so hydration connects them.

The RSC **awaits** `prefetchQuery` so the list is in the initial HTML. (Next's documented pattern at `node_modules/next/dist/docs/01-app/02-guides/single-page-applications.md:414` deliberately does *not* await, streaming into a Suspense fallback — which would be blank with JS disabled, so we diverge here on purpose.)

Route Handlers are uncached by default in Next 16 (`01-app/01-getting-started/15-route-handlers.md`), so Update always gets fresh data with no config. `getMeetings()` carries a ~200ms delay so the pending state is observable.

The client uses `useQuery` (not `useSuspenseQuery`) with a `staleTime`, so hydrated data renders immediately and doesn't self-refetch on mount.

**Hydration hazard:** meeting dates are hardcoded ISO strings, formatted through `shared/lib/format` with an explicit locale and `timeZone: "UTC"`. Server-local default formatting would produce a server/client text mismatch.

### Chat

Wire format: `JSON.stringify({ id, text, sentAt })`. The echo returns the identical string, so `id` correlates the reply to the optimistic message.

Statuses: `queued` → `sending` → `delivered`, or `failed`.

| Event | Store transition |
|---|---|
| User submits | append `{ id: createId(), author: "me", status: "queued" }` **immediately** |
| Socket open + queue non-empty | drain in order: `queued` → `sending`, write to socket |
| `send` returns false / throws | → `failed` |
| No echo within 5s | → `failed` (covers "socket was OPEN but the server terminated mid-flight") |
| Echo arrives, id known | original → `delivered`, **plus** append `{ id: id + ":echo", author: "support" }` |
| Echo arrives, id unknown | ignored |
| Retry / Retry all | `failed` → `queued` (re-enters the drain) |
| Rehydrate from localStorage | any `sending` → `queued` (it was in flight when the page died) |

`shared/lib/ws/create-reconnecting-socket.ts` is generic and business-free — the right home for it is Shared. It takes an injectable `createWebSocket` factory (the seam that makes it unit-testable) and exposes `connect / close / send / getStatus`. Reconnect is exponential backoff: 300ms base, ×2, 5s cap, ±25% jitter, reset on successful open. `close()` is intentional teardown — clears timers, suppresses reconnect (React StrictMode double-mount, navigating away). A `window` `online` event triggers an immediate reconnect with backoff reset.

`features/chat-connection/model/use-chat-connection.ts` holds the **single** `useEffect` that owns the socket lifecycle and the drain loop, satisfying the project rule to minimize `useEffect`.

Persistence uses zustand `persist` with `partialize` (messages only, never connection status) and a `hasHydrated` flag from `onRehydrateStorage`. The feed renders empty on the server and swaps in persisted messages after mount, gated by a flag that starts `false` on both sides — no hydration mismatch.

### UI

Mobile-first: stacked on small screens, two columns (`lg:grid-cols-[360px_1fr]`) on desktop. Tailwind v4 auto-detects sources, so `src/` needs no config; if it misses, add `@source "../src"` to `globals.css`.

Accessibility: `role="log"` + `aria-live="polite"` on the feed, connection status announced, real `<form>` semantics (Enter submits), `aria-label` on icon-only controls, per-message status exposed as text rather than emoji alone.

---

## Testing & the 80% bar

Jest via `next/jest`, `coverageProvider: "v8"`, `testEnvironment: "jsdom"`, RTL 16 + `@testing-library/jest-dom`. Tests are colocated inside their slice segments.

`jest.config.ts` sets `coverageThreshold.global` to **80 for statements, branches, functions, and lines** — the bar is enforced by `pnpm test:coverage` failing, not by reading a report.

`collectCoverageFrom`: `src/**/*.{ts,tsx}` and `app/**/*.{ts,tsx}`, excluding `*.d.ts`, `**/index.ts` (pure re-export barrels), and `app/layout.tsx` (font/metadata boilerplate).

| Spec | What it pins down |
|---|---|
| `shared/lib/ws/create-reconnecting-socket.test.ts` | open→`online`; close→`offline` + reconnect; backoff doubling and 5s cap (fake timers); `send()` false when not OPEN; `close()` suppresses reconnect; `online` fast-path. Hand-rolled `MockWebSocket` (no extra dep) so every branch is drivable. |
| `entities/message/model/chat-store.test.ts` | optimistic append; each status transition; echo matched by id appends the support bubble; unknown echo ignored; retry / retry-all; rehydrate demotes `sending`→`queued`; localStorage round-trip |
| `features/chat-connection/model/use-chat-connection.test.tsx` | drains queue on `online`; marks failed on send failure; marks failed on delivery timeout; closes socket on unmount |
| `app/api/meetings/route.test.ts` | 200; body parses against the schema; 3–5 items |
| `entities/meeting/api/meeting-queries.test.ts` | success; non-2xx throws; malformed payload rejected by zod |
| `entities/meeting/ui/*.test.tsx`, `widgets/meetings-board/**` | card rendering; hydrated list; Update refetches; disabled + spinner while fetching; error state |
| `features/send-message`, `features/retry-message`, `entities/message/ui/*` | composer submits/clears/blocks empty; bubble renders status + Retry; badge text per connection status |
| `views/chat/ui/chat-page.test.tsx` | `render(await ChatPage())` smoke test |

**Known risk, stated up front:** the last spec exercises an async Server Component, which `01-app/02-guides/testing/jest.md:11` says Jest does not support. Our page only calls plain JS (`getQueryClient`, `prefetchQuery`, `dehydrate`) with no server-only request APIs, so it should render — but if it doesn't, the fallback is to keep `chat-page.tsx` thin and add it to `coveragePathIgnorePatterns` with a comment. That exclusion is small enough that the 80% global threshold still holds on real code. I'll report which path was taken rather than quietly excluding it.

**FSD linting:** `steiger` + `@feature-sliced/steiger-plugin` as dev deps, wired to `pnpm lint:fsd`. Steiger expects the layer to be named `pages`; if it can't be pointed at `views`, I'll disable that single rule in `steiger.config.ts` and leave a comment, keeping the rest of the ruleset active.

---

## Branches & commits

Each branch is cut from `main`, merged back with `--no-ff`, then the next is cut. `.claude/` stays untracked.

**1. `chore/project-setup`**
1. `PLAN.md` at repo root
2. deps: `@tanstack/react-query@5`, `zustand@5`, `zod@4`, `ws@8` + `@types/ws`, `concurrently@10`, jest/RTL toolchain, `steiger`; scripts `test`, `test:coverage`, `lint:fsd`, `ws`, `dev:all`
3. FSD skeleton under `src/` (`views`/`widgets`/`features`/`entities`/`shared`) + `tsconfig` `@/*` → `./src/*` + `steiger.config.ts`
4. `jest.config.ts`, `jest.setup.ts`, coverage thresholds
5. `shared/api/query-client.ts`, `shared/config/env.ts`, `app/providers.tsx`, wired into `layout.tsx`
6. `server.js`, `.env.example` (needs `!.env.example` in `.gitignore` — the current `.env*` rule would swallow it), README run instructions

**Verify before merging:** `pnpm build` succeeds — this is where the `src/views` rename gets proven against Next's resolver.

**2. `feat/meetings-list`**
1. `entities/meeting` model (zod schema + type)
2. `entities/meeting/api/get-meetings.server.ts` + `server.ts` entry
3. `app/api/meetings/route.ts` + test
4. `entities/meeting/api/meeting-queries.ts` + test
5. `entities/meeting/ui/*` + `shared/ui` primitives + tests
6. `features/refresh-meetings`
7. `widgets/meetings-board` + tests
8. `views/chat` with awaited prefetch + `HydrationBoundary`; `app/chat/page.tsx` wrapper; `app/page.tsx` → redirect

**3. `feat/ws-chat`**
1. `shared/lib/id`, `shared/lib/ws/create-reconnecting-socket.ts` + tests
2. `entities/message` model + zustand store with persist + tests
3. `entities/message/ui/*` + tests
4. `features/chat-connection` + tests
5. `features/send-message`, `features/retry-message` + tests
6. `widgets/chat-box`, mounted in `views/chat`; responsive layout
7. README + coverage verification pass

---

## Verification

Run `pnpm dev:all` (Next + echo server), then:

1. **SSR / no-JS** — `curl -s localhost:3000/chat | grep -c "Design review"` returns non-zero: the meetings are in the raw HTML. Confirm in-browser with JS disabled in DevTools.
2. **Update without reload** — click Update; Network shows a fresh `/api/meetings` XHR, no document request, no scroll reset.
3. **Optimistic send** — the bubble appears on submit before any network activity; flips to `✓✓` ~300ms later, followed by a Support echo bubble.
4. **Disconnect visible** — kill `server.js`; the badge switches to "No network" within a second (the server also self-terminates every ~25–35s, so this happens unprompted too).
5. **Nothing lost** — send 2–3 messages while down; they show as queued/failed. Restart `server.js`; they flush automatically in order and go `✓✓`. Also exercise the manual Retry button.
6. **Survives reload** — with the server down, send messages, reload the page; they're still listed as unsent and flush once the server is back.
7. **Auto-reconnect** — leave the tab open ~90s; the badge cycles offline→connecting→online across several server-side terminations, no reload, chat stays usable.
8. `pnpm test:coverage` — passes with ≥80% on all four metrics (threshold failure = command failure).
9. `pnpm lint`, `pnpm lint:fsd`, and `pnpm build` clean.

I'll report the actual coverage numbers, the outcome of the async-RSC test question, and the Steiger `views` rename outcome rather than asserting they passed.
