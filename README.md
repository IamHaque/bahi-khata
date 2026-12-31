# BahiKhata

A credit-ledger web app for small businesses that extend informal credit to
customers: goods go out, payment comes later, often in partial installments.
It replaces a paper notebook with a customer directory, a per-customer
transaction ledger (charges and payments), dashboard roll-ups, CSV import and
export, printable statements, and multi-user access with roles.

Sign-in is Google through Supabase; all data lives in Postgres with row-level
security. Internal operational tool, no marketing site.

## Stack

| Layer | Choice |
| --- | --- |
| UI | React 19 + TypeScript 5.8, Vite 7 (Node 22+) |
| Routing | React Router 7 (`/b/:businessId/...` scoped routes) |
| Data | TanStack Query 5 over `@supabase/supabase-js` 2 (API calls only from `src/**/api.ts`) |
| Forms | react-hook-form 7 + zod 4 (`@hookform/resolvers`) |
| Styling | Tailwind CSS 4 (semantic OKLCH tokens in `src/index.css`), shadcn-style components on `@base-ui/react`, lucide icons, sonner toasts, recharts, light/dark/system theme; two fonts: Public Sans (text and money) and Bricolage Grotesque (headings and figures) |
| Database | Supabase (Postgres): eight migrations in `supabase/migrations/`, SQL tests in `supabase/tests/` (25 sections) |
| Quality | ESLint 9 (flat config), `tsc -b`, Vitest 5 + Testing Library + jsdom, axe-core, CI via GitHub Actions |

## Environment variables

Copy the template, then fill in your Supabase project:

```bash
cp .env.example .env
```

| Variable | Meaning |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | The **anon/publishable** key: safe for browsers, the only key this app ever ships |
| `VITE_SENTRY_DSN` | Optional. A Sentry project DSN; turns on [error reporting](docs/SECURITY.md#error-reporting) |

Never put a service-role key anywhere in this repo; a test
(`src/lib/__tests__/clientHygiene.test.tsx`) fails if one appears. See
[docs/SECURITY.md](docs/SECURITY.md).

## Supabase setup

1. Create a Supabase project (a scratch one first; never run experiments
   against production).
2. Apply the migrations in `supabase/migrations/` in filename order. See
   [docs/MANUAL_STEPS.md](docs/MANUAL_STEPS.md) for new projects, updates and
   rollback.
3. Run the SQL tests against an empty scratch Postgres, never a real project:
   `DATABASE_URL=postgresql://…/scratch npm run test:sql` (see
   [supabase/tests/README.md](supabase/tests/README.md)).

## Google OAuth setup

1. **Google Cloud Console** → APIs & Services → Credentials → OAuth client
   (Web application). Add the authorized redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`
2. **Supabase Dashboard** → Authentication → Providers → Google → paste the
   client ID and secret, enable the provider.
3. **Supabase Dashboard** → Authentication → URL Configuration → set the
   Site URL to `http://localhost:5173/` and add `http://localhost:5173/*`
   to Redirect URLs (production gets its own origin added the same way).
4. The app starts the flow with `redirectTo: window.location.origin + "/"`
   (`src/features/auth/api.ts`), so after consent Google returns through
   Supabase to the app root; the landing resolver then picks the right
   route (your business, `/businesses`, or onboarding).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server (http://localhost:5173) |
| `npm run build` | Type check + production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run verify` | lint + type check + full test suite + build, the gate every commit must pass |
| `npm run lint` | ESLint over the whole repo |
| `npm run typecheck` | `tsc -b tsconfig.json tsconfig.node.json` over the app and the Vite/Vitest configs |
| `npm test` | Full Vitest suite (jsdom) |
| `npm run audit:contrast` | WCAG AA contrast audit of the semantic token pairs, both themes |
| `npm run audit:tokens` | Checks that `src/index.css` matches the values the contrast audit checks |
| `npm run audit:bundle` | Bundle-size budget guard over the built chunks |
| `npm run test:sql` | Runs every migration and the SQL suite against an empty scratch Postgres (`DATABASE_URL` required; Supabase hosts are refused) |
| `node scripts/responsive-audit.cjs` | Headless-Chrome audit of routes and states at 360 to 1440 px, both themes; needs the dev server running |

## Running the tests

```bash
npm test                                                  # everything
npx vitest run src/features/__tests__                     # one directory
npx vitest run src/lib/__tests__/clientHygiene.test.tsx   # security hygiene
```

Database-level proofs live in `supabase/tests/` and run against a real
Postgres.

## Project structure

```
docs/                architecture, security, database permissions, UI rules,
                     manual steps, backlog
public/              static files (site icon)
scripts/             contrast, token, bundle and responsive audits; SQL runners
supabase/            migrations and SQL tests
src/
  components/        shared UI (ui/ primitives, app/ tables and dialogs, layout/ shell)
  contexts/          Auth, Business and Theme providers
  features/          one folder per domain: auth, business, customers, dashboard,
                     deleted-items, dev (UI gallery), import-export, members,
                     transactions
  hooks/             shared hooks
  lib/               paths, query keys, formatting, permissions, Supabase client
  test/              test harness, accessibility helper, repo-wide guards
  types/             shared types
```

Routes: `/login`, `/` (landing resolver), `/businesses`,
`/onboarding/business`, then everything business-scoped under
`/b/:businessId/…`. Any other address shows "Page not found".

## Roles

Three roles per business, enforced by Postgres row-level security first and
mirrored in the UI:

| Role | Can |
| --- | --- |
| **Owner** | Everything: edit and delete the business, invite and remove members, change roles, delete customers and transactions (logged and restorable from **Recently deleted**), CSV import, backup |
| **Editor** | Read and write customers, transactions and imports; no member management, no deletes (Void instead), no business deletion |
| **Viewer** | Read-only; write controls are hidden, and the database refuses writes regardless |

## Where to start reading

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code is put together
- [docs/SECURITY.md](docs/SECURITY.md): threats, controls, how to re-run the proofs
- [docs/RLS.md](docs/RLS.md): row-level security per table and role
- [docs/UI-CONTRACT.md](docs/UI-CONTRACT.md): the visual and interaction rules
- [docs/MANUAL_STEPS.md](docs/MANUAL_STEPS.md): what a person has to run by hand
- [CHANGELOG.md](CHANGELOG.md): what changed in each version
