# Live Chat Support

A `/chat` mini-page combining a server-rendered meetings list (TanStack Query on top) with a
resilient WebSocket chat. Built with Next.js (App Router), TypeScript, TanStack Query, Zustand,
and Tailwind CSS, organized with Feature-Sliced Design. See [`PLAN.md`](./PLAN.md) for the full
design and architecture rationale.

## Getting Started

Install dependencies:

```bash
pnpm install
```

Copy the environment example (defaults already point at the local echo server):

```bash
cp .env.example .env.local
```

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
| `pnpm test` | Run the Jest test suite |
| `pnpm test:coverage` | Run tests with coverage (enforces an 80% threshold on all metrics) |

## Architecture

Code lives under `src/`, organized by Feature-Sliced Design layers (`views`, `widgets`,
`features`, `entities`, `shared`); the root `app/` directory is the Next.js App Router / FSD
App layer and stays a thin routing shell. See `PLAN.md` for the full layer map and the reasoning
behind renaming FSD's `pages` layer to `views` (Next.js reserves `pages`/`src/pages` for the
Pages Router).
