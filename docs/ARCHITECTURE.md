# Architecture

A single-page React app, built by Vite and served as static files by Vercel.
It talks directly to Supabase (Postgres and Google sign-in). There is no
server of its own: the database enforces the rules.

## Folders

| Path | What lives there |
| --- | --- |
| `src/main.tsx` | Checks the environment variables, then loads the app |
| `src/App.tsx` | Providers and every route |
| `src/features/<domain>/` | One domain each: `api.ts`, and where needed `hooks.ts`, `components/`, `pages/`, `__tests__/` |
| `src/components/` | Shared UI: `ui/` primitives, `app/` tables, dialogs and fields, `layout/` shell |
| `src/contexts/` | Auth, Business and Theme providers |
| `src/hooks/`, `src/lib/`, `src/types/` | Shared hooks, helpers and types |
| `src/test/` | Test harness and repo-wide guard tests |

## Data flow

`api.ts` → hooks → pages and components.

- Only `api.ts` files use the client in `src/lib/supabase.ts`; a test enforces
  it.
- Hooks wrap the API calls in TanStack Query. Query keys come from
  `src/lib/queryKeys.ts` and carry the business id. A few one-off reads (for
  example exports) call the API from the page.
- One query client (`src/lib/queryClient.ts`): no automatic retries, no refetch
  on window focus. A "forbidden" error refetches the memberships, so a changed
  role takes effect. A change made while offline is refused at once.
- Mutations that depend on a role call `assertCan` (`src/lib/permissions.ts`), so a known
  disallowed role fails before any request.

## Routing

- Every path is in `src/lib/paths.ts`; a test rejects path strings elsewhere.
- `/b/:businessId/…` holds the business pages. The URL says which business is
  shown, and `BusinessGuard` blocks one the user is not a member of.
- `/` is the landing resolver: your business, My businesses, or onboarding.
- Signed-in pages sit behind `ProtectedRoute`, which remembers the deep link.
- `AppShell` draws the sidebar and top bar and sets the tab title.
- Any unknown address shows the "Page not found" page.
- Pages load on demand. `vite.config.ts` splits only a few large vendor
  packages; page chunks are left to Rollup. The developer component gallery
  (`/__ui`) exists only in development.

## Contexts

- **Theme:** light, dark or system, remembered in `localStorage`.
- **Auth:** the Supabase session.
- **Business:** the user's own business and role, built from the memberships
  query. It clears the query cache on sign-out.

## Database rules

- Migrations in `supabase/migrations/` are applied in filename order and are
  never edited afterwards. A change is a new file.
- Row-level security decides who reads and writes what ([RLS.md](RLS.md)).
  Triggers record authors, times and entry history; limits and guards reject
  invalid values.
- Operations that must be all or nothing (delete and restore, bulk actions,
  ownership transfer, import) are database functions.
- Balances come from the `customer_balances` view and database functions.

## Signing out offline

Online, sign-out goes to Supabase. Offline, or if that fails, the stored
session is removed from the browser and the sign-out stays on that device; the
server is not told (`src/features/auth/api.ts`). The sign-in page's code is
fetched while the user is signed in, so it can still be shown without a
connection.
