# Live Chat Support

[![Next.js](https://img.shields.io/badge/Next.js-16.3-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-FF4154?logo=reactquery&logoColor=white)](https://tanstack.com/query)
[![Zustand](https://img.shields.io/badge/Zustand-5-443E38)](https://github.com/pmndrs/zustand)
[![Zod](https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white)](https://zod.dev/)
[![Jest](https://img.shields.io/badge/Jest-30-C21325?logo=jest&logoColor=white)](https://jestjs.io/)
[![Feature-Sliced Design](https://img.shields.io/badge/Architecture-Feature--Sliced%20Design-orange)](https://feature-sliced.design/)
[![Built with Claude Code](https://img.shields.io/badge/Built%20with-Claude%20Code-DA7857?logo=anthropic)](https://claude.ai/code)

A `/chat` mini-page combining a server-rendered meetings list (TanStack Query on top) with a
resilient WebSocket chat. Built with Next.js (App Router), TypeScript, TanStack Query, Zustand,
and Tailwind CSS, organized with Feature-Sliced Design.

The meetings list is present in the initial server-rendered HTML — it's readable with JavaScript
disabled — then hydrates into TanStack Query so an "Update" button can refetch it without a page
reload. The chat half talks to a WebSocket echo server that intentionally drops the connection
every 25–35 seconds; the UI detects that, surfaces it in the connection badge, and recovers
automatically, replaying any queued or failed messages once the socket comes back. Unsent
messages persist to `localStorage`, so they also survive a page reload.

See [`PLAN.md`](./PLAN.md) for the full design and architecture rationale, including the
Feature-Sliced Design layer map and the reasoning behind renaming FSD's `pages` layer to `views`
(Next.js reserves `pages` / `src/pages` for the Pages Router).

## Test Coverage

| Metric | Coverage |
|---|---|
| Statements | 99.51% |
| Branches | 95% |
| Functions | 96.96% |
| Lines | 99.51% |

83 tests across 22 suites (Jest + React Testing Library). `pnpm test:coverage` enforces an 80%
threshold on all four metrics — see [Scripts](#scripts).

## Getting Started

### Prerequisites

- Node.js and [pnpm](https://pnpm.io/) (pinned to `pnpm@10.34.5` via `packageManager`)

### Install dependencies

```bash
pnpm install
```

### Configure environment

Copy the environment example (defaults already point at the local echo server):

```bash
cp .env.example .env.local
```

### Run the app

Run the Next.js app **and** the WebSocket echo server together:

```bash
pnpm dev:all
```

Or run them separately in two terminals:

```bash
pnpm dev   # Next.js dev server on http://localhost:3000
pnpm ws    # WebSocket echo server on ws://localhost:8081
```

Open [http://localhost:3000/chat](http://localhost:3000/chat).

The echo server (`server.js`) replies to every message after a 300ms delay and forcibly
disconnects every 25–35s to simulate flaky connectivity — the chat is built to detect that,
show it, and recover from it automatically.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the Next.js dev server |
| `pnpm ws` | Start the WebSocket echo server |
| `pnpm dev:all` | Start both concurrently |
| `pnpm build` | Production build |
| `pnpm start` | Start the production server |
| `pnpm lint` | ESLint |
| `pnpm lint:fsd` | Feature-Sliced Design structure/import checks (Steiger) |
| `pnpm typecheck` | Generate Next.js route types, then `tsc --noEmit` |
| `pnpm test` | Run the Jest test suite |
| `pnpm test:coverage` | Run tests with coverage (enforces an 80% threshold on all metrics) |

## Architecture

Code lives under `src/`, organized by Feature-Sliced Design layers (`views`, `widgets`,
`features`, `entities`, `shared`); the root `app/` directory is the Next.js App Router / FSD
App layer and stays a thin routing shell.

```
next-light-chat/
├── app/                            # Next.js App Router (FSD App layer)
│   ├── api/meetings/route.ts       # GET /api/meetings
│   ├── chat/page.tsx               # thin wrapper re-exporting the chat view
│   ├── layout.tsx, providers.tsx   # root layout, QueryClientProvider
│   └── page.tsx                    # redirect('/chat')
├── src/
│   ├── views/chat/                 # FSD Pages layer, renamed to avoid clashing
│   │   │                           # with Next's own `pages` directory
│   │   └── ui/chat-page.tsx        # async RSC: prefetch → HydrationBoundary
│   ├── widgets/                    # meetings-board, chat-box
│   ├── features/                   # refresh-meetings, send-message,
│   │   │                           # retry-message, chat-connection
│   ├── entities/                   # meeting, message — models, API, UI
│   └── shared/                     # ws client, query client, format/id libs,
│       │                           # UI primitives (button, panel, status-dot)
├── server.js                       # WebSocket echo server used in development
├── PLAN.md                         # full architecture & design rationale
└── .claude/
    ├── rules/                      # Next.js/TypeScript coding standards
    └── skills/fsd-architect/       # Feature-Sliced Design skill definition
```

Conventions: kebab-case files and directories, PascalCase named component exports, no default
exports from slices, no wildcard re-exports, cross-slice imports only through a slice's
`index.ts`. Full rationale for every architectural decision — including the FSD `pages` → `views`
rename and the `server-only` barrel split in `entities/meeting` — is in [`PLAN.md`](./PLAN.md).

## Reporting Issues

Found a bug or have a suggestion? Open an issue:
[github.com/SashaJarvi/next-light-chat/issues](https://github.com/SashaJarvi/next-light-chat/issues)

## Acknowledgements

Built on top of:

- **[Next.js](https://nextjs.org/)** — App Router, Route Handlers, RSC
- **[TanStack Query](https://tanstack.com/query)** — server-state fetching, caching, hydration
- **[Zustand](https://github.com/pmndrs/zustand)** — chat message store with `persist` middleware
- **[Zod](https://zod.dev/)** — runtime schema validation for API and WebSocket payloads
- **[Tailwind CSS](https://tailwindcss.com/)** — utility-first styling
- **[Feature-Sliced Design](https://feature-sliced.design/)** — frontend architecture methodology
- **[Steiger](https://github.com/feature-sliced/steiger)** — FSD structure/import linter
- **[Jest](https://jestjs.io/)** & **[Testing Library](https://testing-library.com/)** — test suite
- **[Claude Code](https://claude.ai/code)** — used throughout planning and implementation
