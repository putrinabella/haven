# Haven

Next.js (App Router) + Neon Postgres (Drizzle) + Neon Auth + TanStack Query + Tailwind 4 / DaisyUI.

## Setup

```bash
bun install
cp .env.example .env.local      # fill in real values (see below)
bun run db:migrate              # apply migrations to your Neon database
bun run dev
```

Package manager: **bun** (`bun.lock` is the lockfile). Tests use Node's built-in runner, so Node >= 22.18 is also required.

## Environment

Validated at startup by `src/server/env.ts` (fails with a readable list of problems).
Required: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` (>= 32 chars, `openssl rand -base64 32`).
Everything else in `.env.example` is optional until the feature is wired up.

### Secrets
`.env*` is git-ignored except `.env.example`. An `env.txt` containing live credentials was committed in the
initial commit and has been untracked, but **it is still in git history: rotate those credentials** (Neon DB
password, S3 keys, realtime secret) and, if the repo is or becomes public, rewrite history.

## Scripts

| Script | Purpose |
| --- | --- |
| `bun run dev` / `build` / `start` | Next.js lifecycle |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run lint` | ESLint (next core-web-vitals + typescript) |
| `bun run test` | Node's built-in test runner on `src/**/*.test.ts` |
| `bun run check` | typecheck + lint + test |
| `bun run db:generate` / `db:migrate` / `db:studio` | Drizzle Kit |

## Architecture

```
src/
  app/            Routes only. (auth) = public login/register, (dashboard) = server-guarded.
  db/             Drizzle schema, client (server-only), migrations.
  lib/            Cross-cutting infra: auth client/server, query provider, query keys, url-state.
  server/         Server-only code: env, auth helpers (getUser/requirePageUser), defineRoute (auth + rate limit + zod + safe errors).
  shared/         UI components, generic hooks (use-base-*), services, utils, types. Must stay feature-agnostic.
  features/       One folder per module: <resource>/{service, types, hooks}, components, constants, server, schema.
```

Rules of thumb:
- Authorization is enforced on the server: pages via `requirePageUser()` (see `(dashboard)/layout.tsx`),
  API routes via `defineRoute` (`src/server/route.ts`). Never trust client checks.
- Layout guards do not re-run on every client-side navigation, so they are a UX gate, not the security boundary.
  Every data read/write must independently verify the user (`defineRoute` / `requirePageUser()`) and scope queries by household.
- Everything under `src/server` and `src/db/index.ts` imports `server-only`; client code cannot import it.
- `shared/` never imports from `features/` (ESLint-enforced). Features pass behavior in through props.
- Validate every external input with zod; return generic errors to clients and log details server-side.

## Database notes
- The app uses `drizzle-orm/neon-http` (stateless, serverless-friendly). It does not support interactive
  transactions; switch to `neon-serverless` with `DATABASE_URL_POOLED` when you need them.
- `notes` in `src/db/schema.ts` is a scaffold table; replace it with the real domain schema.

## API modules
REST under `/api/v1`, household scoped. Home, Calendar, Cycle, Finance (accounts, pockets, private money, bills,
income plans, "our money" overview, goals), Beauty, Food (logs, places, recipes, pantry, meal plan), Life (tasks,
buy list, events, notes, memories, chores), Assets (QR label codes, warranty, services), reminders, search and
activity feed. Endpoints, privacy rules and known gaps: [docs/architecture.md](docs/architecture.md). Every endpoint by screen: [docs/api-reference.html](docs/api-reference.html) (open in a browser).
Date-dependent endpoints take the client's `today` (YYYY-MM-DD) and `tz` (IANA zone).

Migration `0002_feature_modules` creates all feature tables. Run it on a fresh database; one that was set up with
`drizzle-kit push` already has some tables and must be reconciled first.

## Security & rollout
See [docs/security.md](docs/security.md): credential rotation checklist, CSP design/rollout, rate-limiting details.

There are no Server Actions: every write is a REST route wrapped in `defineRoute` (auth -> rate limit -> validation),
and `src/server/action-guard.test.ts` fails if a `"use server"` file appears. Rate limiting needs migration
`0001_rate_limits` applied (`bun run db:migrate`).

After the first `bun install`, run `bun run db:generate`: it must report no schema changes. If it generates anything,
delete `src/db/migrations/0001_*` and `meta/0001_snapshot.json`, remove the 0001 entry from `meta/_journal.json`,
and re-run it so drizzle-kit produces the canonical files.

## List pages: filters that survive navigation
Filters live in the URL, not component state, so opening a detail page and coming back keeps them.
- `useDataFilters(initial, { searchKey })` (`src/shared/hooks/use-data-filters.ts`): search (debounced), page and custom
  string filters. Defaults are dropped from the URL; Back leaves the list rather than undoing filters.
- Used by Finance → Transactions (`?kind=income&search=…&page=2`).
- Components that read search params must sit inside a `<Suspense>` boundary (required by `cacheComponents`).
- Include the filter values in the TanStack Query `queryKey`, or the cache can return data for a different filter.

## Auth routes
Custom `/login` and `/register` (Neon `authClient`) are the single auth UI. `/auth/*` redirects to them.
Not built yet: forgot/reset password and email verification screens.

## Known gaps (intentional, tracked)
- `script-src` CSP is Report-Only until verified in a browser.
- Optional hardening: `proxy.ts` with `auth.middleware({ loginUrl: "/login", publicRoutes: ["/login", "/register"] })`
  for early redirects (documented API; not added because it could not be run here). The layout guard stays the source of truth.

## Architecture

Tenancy, soft/hard delete, the `/api/v1` envelope and how to add a feature: see [docs/architecture.md](docs/architecture.md).

## Front end, PWA and push notifications

Mobile first: phones get the bottom tab bar from the design prototype, tablets (`md`) an icon rail, desktops
(`lg`) a full sidebar with every module. The shell lives in `src/shared/layout/` (AppShell, Sheet, SubTabs,
Toast); each screen is a feature component (`src/features/<feature>/components/`) mounted by a thin page in
`src/app/(dashboard)/`. Sub tabs are kept in `?tab=` so they can be linked (push notifications use that).

**Install (PWA).** `src/app/manifest.ts` + `public/icons/` + `public/sw.js` (offline page, push). Android and
desktop Chrome/Edge show an "Install" button in Settings and on Home; on iPhone use Share > Add to Home Screen.
The service worker only registers in production builds (set `NEXT_PUBLIC_ENABLE_SW_DEV=1` to test it in dev).

**Offline (read-only).** The service worker keeps the app's code and the pages you opened; TanStack Query keeps
the last-loaded data in localStorage (`src/lib/query/offline.ts`, 3 days). Without signal the app opens with that
copy and an offline banner; writes are refused at once with a clear message (`apiFetch`). Both copies are wiped
on sign-out and whenever the login page opens. Test offline behaviour on a production build (`next start`): the
dev server loads code differently.

**Push notifications** (one-time setup):

```bash
bunx web-push generate-vapid-keys
```

Put the keys in `.env.local` and your hosting env vars as `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
plus `VAPID_SUBJECT` (mailto: contact) and `CRON_SECRET` (random, 16+ chars), then apply migration `0003`
(`bun run db:migrate`). Each device turns push on in Settings > Notifikasi push. What gets sent:

- a daily reminder digest from `GET /api/v1/push/dispatch` (bills, events, cycle, pantry, beauty, chores...),
  at most once per device per local day. `vercel.json` runs it at 23:00 UTC (07:00 WITA, 06:00 WIB); any scheduler works
  with `Authorization: Bearer $CRON_SECRET`;
- the cycle heads-up, instantly to the partner's devices.

Push needs HTTPS (`next dev --experimental-https` locally). On iPhone it works only after installing to the
Home Screen (iOS 16.4+).
