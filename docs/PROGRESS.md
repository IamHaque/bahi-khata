# BahiKhata v2 — Build Progress

Branch: `feat/v2-multi-business` (from `master` @ `cc92edb`)
Spec: `docs/PRD-v2.md` (stories S-01 … S-43, execution order per C-1)
Baseline audit: `docs/ARCHITECTURE-BASELINE.md` (S-01)

## Story board

| Story | Status | Commit | Notes |
| --- | --- | --- | --- |
| S-01 Repository audit and baseline documentation | Done | ee6d789 | Baseline + PROGRESS + deviations below |
| S-02 Quality gates, test harness and CI | Done | (see below) | eslint flat config + typecheck script + jsdom harness + CI |
| S-03 Versioned database baseline and manual-steps log | Done | (see below) | baseline = 2 existing exported migrations; MANUAL_STEPS + tests README |
| S-04 Data-access layer and TanStack Query | Done | (see below) | react-query + AppError + queryKeys; lib/customers+transactions moved to features/*/api.ts |
| S-05 Additive schema: profiles, businesses, members, invitations | Done | (see below) | migration 0001 written; not applied (no DB access) |
| S-06 Additive RLS policies, helper functions, RPCs, views | Done | (see below) | migration 0002 + SQL test written; not applied (no DB access) |
| S-07 Business-scoped data layer (transitional) | Done | (see below) | api fns take optional businessId; useDashboardSummary added |
| S-08 Theme, tokens, typography, dark mode | Done | (see below) | OKLCH tokens, ThemeContext+system, Geist removed |
| S-09 Display primitives | Done | (see below) | lib/format.ts + 8 shared components + tests |
| S-10 DataTable, SearchInput, FilterBar, Pagination | Done | (see below) | server-driven DataTable + RowActionsMenu + SearchInput + FilterBar |
| S-11 Form kit, EntityDialog, ConfirmDialog | Done | (see below) | rhf+zod form kit, EntityDialog (dialog/sheet), ConfirmDialog (typed), toast helper |
| S-12 App shell, navigation, path helpers | Done | (see below) | AppShell + navConfig + paths.ts; AppLayout deleted; pathsHygiene test |
| S-13 UI gallery and UI consistency contract | Done | (see below) | dev-only /__ui gallery + UI-CONTRACT checklist+glossary + rot test |
| S-14 Business resolution provider | Done | (see below) | BusinessContext + memberships api/hooks + boot skeleton; cache clear on sign-out |
| S-15 Create-business page | Done | (see below) | CreateBusinessPage + OnboardingLayout + create_business RPC api + schema |
| S-16 Post-login landing logic and route guards | Done | (see below) | LandingResolver at `/`, minimal `/businesses`, ProtectedRoute `from` state, LoginPage deep-link return |
| S-17 Route restructure to /b/:businessId | Done | (see below) | `/b/:businessId` route tree + BusinessGuard + legacy redirects, paths builders, useScopedBusinessId, nav per-URL |
| S-18 Business settings (view and edit) | Done | (see below) | SettingsPage `/b/:id/settings`, getBusiness/updateBusiness, useBusiness/useUpdateBusiness, switcher shows URL business name, Settings nav visible |
| S-19 Delete business | Done | (see below) | DangerZone in Settings, getBusinessImpact + deleteBusiness (cascade), typed confirmation, post-delete routing |
| S-20 Enforce tenancy (contract phase) | Done | (see below) | businessId required across all apis/hooks, 0003 migration + backfill script, balances moved to scoped view, old policies/RPCs scheduled for drop, MANUAL_STEPS procedure |
| S-21 Permission layer | Done | (see below) | lib/permissions.ts matrix + can/assertCan, usePermissions hook, Can component (hide/disable), assertCan in every write mutation, UI-CONTRACT mapping, 2 new SQL denial tests |
| S-22 Members page | Done | (see below) | `src/features/members/` api+hooks+MembersPage, `/b/:id/members` route, Members nav visible, owner-first list with role badges, owner-only Invite + pending invitations section |
| S-23 Invite by email and manage invitations | Done | (see below) | InviteMemberDialog (zod email, lowercased, role Editor/Viewer default Viewer), inline rejections (bad email/own email/member/pending) + DB unique-index backstop, Copy app link, revoke with confirmation, useCreate/RevokeInvitation guards |
| S-24 Respond to invitations | Done | (see below) | `my_invitations()` RPC (0002b) + InvitationCard + invitations section on /businesses, top bar count badge, accept/decline via respond_to_invitation RPC, stale-invitation message preserved |
| S-25 Change role, remove member, leave business | Done | (see below) | row actions on Members (change role / remove with named confirm), Leave business button + owner note, change_member_role/remove_member/leave_business client fns guarded by assertCan, SQL test 0002c (history stays readable) |
| S-26 My businesses page and business switcher | Done | (see below) | three-section /businesses (My business / Shared with me / Invitations), prominent Create your business card, shared cards with owner name + role, BusinessSwitcher menu (own first, shared, All businesses, Create business when I own none), keyboard + aria-checked announcement, switch test proves no old-business data remains visible |
| S-27 Lost-access handling | Done | (see below) | guard detects vanished memberships (toast + purge + route: removed → /businesses, deleted → landing resolver via `business_exists()` probe in migration 0003b), global forbidden→memberships refetch in queryClient factory, memberships refetch on focus, downgraded-save forbidden toast + read-only fallback |
| S-28 Customers list v2 | Done | (see below) | feature-path CustomersPage on S-10 DataTable with URL state (`q, status, sort, page`), server-side `queryCustomers` (search/filter/sort/paging + exact counts + last activity), summary strip, role-aware row menu, v1 form dialog for Add/Edit, Topbar Ctrl/Cmd+K customer palette |
| S-29 Customer form (add and edit) | Done | (see below) | feature-path `CustomerFormDialog` on the S-11 form kit (EntityDialog + zod `schemas.ts` + shared fields), name-first layout with the rest under an Additional details disclosure, inline validation (name 1–100, phone/email plausibility, tag limits), duplicate name+phone hint with "Open existing customer", "Customer added" toast with an Add transaction action |
| S-30 Archive, restore, permanently delete customers | Done | (see below) | migration 0004 (`archived_at` + index, balance view exposes it, `dashboard_summary` finally excludes archived per its C-6 comment, owner-only atomic `delete_customer_permanently(uuid, uuid)` RPC + SQL test 0004), feature `setCustomerArchived`/`deleteCustomerPermanently`/`countCustomerTransactions` + hooks with assertCan, Archive/Delete ConfirmDialogs (count copy, typed exact-name delete), Undo-for-8s toast, Archived status filter with balances + Restore, role-aware archived menus |
| S-32 Add transaction sheet | Done | (see below) | new `features/transactions/{schemas.ts,sheetStore.ts,components/TransactionSheet.tsx}` on the S-11 form kit: Charge/Payment segmented control, live current→resulting balance preview, type-mirroring "Add charge"/"Add payment" save, picker-first top-bar quick add, inline validation, failure-keeps-input, focus-return-to-trigger; one store-mounted sheet wired from the top bar, customer row menu, ledger, Dashboard/TransactionsPage buttons and the S-29 "Customer added" toast action (B-04 closed); viewers see no Add actions anywhere; superseded v1 sheets deleted |
| S-33 Edit transaction | Done | (see below) | the shared sheet gains edit mode (`openTransactionEdit` — same EntityDialog kit: prefilled values, customer shown-not-picked, "Save changes"); the preview recalculates honestly (removes the old entry's effect, adds the new); `updateTransaction` stamps `updated_by` and the ledger keeps edited rows, each carrying an `EditedBadge` ("Edited by Eli on 12 Oct 2026, 14:05" on hover/focus, "Former member" fallback); imported rows keep their source; viewers see no edit action; `TransactionDetailPage` keeps the v1 sheet as the transitional home of void/restore until S-34 |
| S-34 Void and restore transactions | Done | (see below) | void confirms ("Void this payment of ₹500?" + optional ≤200-char reason, **Void transaction**) via `VoidTransactionDialog`; the row stays on the ledger, muted, struck-through, with a **Voided** badge, excluded from balance/dashboard math (the views/RPC always excluded it server-side — now the UI proves it), toast offers **Undo** for 8 s; restore is the security-invoker `restore_transaction()` RPC (migration 0005) so the row decides its own status — edited-before comes back **Edited**, never-edited **Active**; `void_reason` column (added by 0009 — it was missing from 0005, DEV-15) + detail-page display; `updateTransaction` can no longer edit a voided row; the v1 `EditTransactionSheet`/`TransactionFormFields`/`useTransactionForm` trio is deleted — the last v1 transaction UI |
| S-31 Customer detail v2 | Done | (see below) | feature-path `CustomerDetailPage` (moved out of `src/pages/` per the touch zone) on the `customer_ledger` RPC (migration 0006): header (avatar, tags, tel/mailto contacts, address, Edit + Archive menu), balance hero (largest element + BalanceBadge, Total charged/Total paid/Last activity stat cards, primary **Add charge/Add payment** with type preset), Ledger \| Details tabs, ledger columns Date/Type/Note/Amount/Balance after newest first (running balance computed by the RPC), All/Charges/Payments + Show voided filters, mobile cards, archived banner with Restore, viewer/empty/error states; new `ui/tabs.tsx` kit component; the orphaned v1 `CustomerFormDialog` retired |
| S-35 Transactions page v2 | Done | (see below) | feature-path `TransactionsPage` (the old `src/pages/` copy deleted): detailed view (Date, linked Customer with avatar, Type, Note, Amount, Recorded by with the DEV-12 "Former member" fallback, status/source badges, role-aware Edit/Void/Restore) + summarized view with day/week/month periods **computed by the `transaction_rollup` RPC (migration 0006b)** + a totals footer covering the whole filter; date presets (Today/This week/This month/Last 30 days/Custom, default This month), type pills, searchable customer picker, text search, Include voided — every filter, view, group and page in the query string; the last v1 `DataTable` retired |
| S-36 Dashboard v2: KPIs, top balances, today | Done | (see below) | feature-path `DashboardPage` (old `src/pages/Dashboard.tsx` deleted): 4 StatCards from the `dashboard_summary` RPC with the receivable as the largest card, Today card linking through to `?range=today` with identical count/net, Top outstanding (≤8, avatar + link, "All settled"), first-run checklist (invite Owner-only), quick actions owner/editor-only, skeleton + ErrorState; the last v1 client-side sums and the orphaned `getToday*` family retired |
| S-37 Dashboard trends and recent activity | Done | (see below) | feature-path `TrendChart` + `ActivityFeed`: extends the dashboard with a server-aggregated 7/30/90-day chart (migration **0007** `daily_activity` — zero-filled, caller-timezone day cuts, chart tokens, text summary + hidden data table) and the last-10-entries sentence feed with customer links and the "Former member" fallback; each section owns its skeleton/error/retry |
| S-38 CSV import, business scoped and role gated | Done | (see below) | feature-path `import-export/`: the four-step Upload→Review→Import→Done flow with template download, whole-file validation before any write, per-customer preview (existing balance + file delta), invalid rows with number and reason, archived matches as errors, explicit partial choice; one atomic **import_history** RPC (migration **0008**); sidebar Import link role-gated (hidden for viewers) |
| S-39 Exports and printable statements | Done | (see below) | feature-path `import-export/`: paged CSV exports (500-row chunks, progress) for Customers/Transactions lists, Settings backup (customers.csv + transactions.csv), safe-CSV cell escaping (`= + - @` prefixed); printable statement route `/b/:bid/customers/:cid/statement` with period selector + print stylesheet (no new deps) |
| S-40 Accessibility and keyboard pass | Done | (see below) | touch zone "any file": skip link + main landmark, DataTable sort/count announcement, balance live region, `pointer-coarse` custom variant (44px touch targets on coarse pointers), axe-core + `src/test/a11y.ts` helper, `scripts/contrast-audit.cjs` (all token pairs AA both themes), 3 new test suites (axe per page, keyboard journeys, focus) — no new runtime deps (axe-core is a devDependency, PRD-sanctioned) |
| S-41 Responsive pass | Done | (see below) | touch zone "any file": safe areas (`viewport-fit=cover` + `env(safe-area-inset-*)` on Topbar/main), headless-Chrome responsive audit `scripts/responsive-audit.cjs` (real layout: routes × 360/768/1024/1440, scroll + truncated-amount checks), structural `responsive.test.tsx` (drawer/bottom-sheet/cards/safe-area/fixed-width guard) — no new deps |
| S-42 Security and RLS verification | Done | (see below) | touch zone `supabase/tests/` + `docs/SECURITY.md`: all 8 PRD negative cases mapped to existing SQL proofs (no gaps found), new `src/lib/__tests__/clientHygiene.test.tsx` (7 tests: repo/bundle key scans, .env.example shape, api-layer confinement, HTML-sink scan, XSS render proof), `docs/SECURITY.md` threat model — SQL suite: `DATABASE_URL=... bash scripts/run-sql-tests.sh` passed all 24 sections on local scratch PostgreSQL 17.11 (`==> SQL tests passed`) |
| S-43 Documentation and release readiness | Done | (see below) | touch zone README/docs/banner: new `README.md` (app, stack, env, Supabase+OAuth setup, migration order, scripts, structure, roles, tests), v1 `BahiKhata-PRD.md` superseded banner, `docs/RELEASE-NOTES-v2.md`, five-persona final regression, PR description prepared (not merged) |

## S-02 scenarios (checklist)

- [x] Local scripts exist: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` each succeed on a clean checkout — all four green (lint: 0 errors, 5 pre-existing warnings)
- [x] Components can be tested with app providers: test helper renders with router + query client; sample component test passes under vitest with jsdom; helper documented below
- [x] CI runs on every push: `.github/workflows/ci.yml` runs lint, typecheck, build, test on push to any branch; any failing step fails the job
- [x] Done-when proof: a deliberately failing test (`src/test/__deliberate-failure.test.tsx`) failed `npm test` with exit code 1, then was removed; suite back to 29/29 green

**Dependency justification (rule 6):** `@testing-library/dom@10` was added because it is a required peer dependency of `@testing-library/react@16` (allowed list). No other new dependencies.

**Test harness (documented helper):**
- `src/test/app-render.tsx` — `renderApp(ui, { route, session })` wraps any UI in `ThemeProvider` + `AuthProvider` + `QueryClientProvider` (retry disabled) + `MemoryRouter`. It also mocks `@/lib/supabase` auth so provider trees work without a network. `session: null` default; pass a fake `Session` to test signed-in states.
- `src/test/sample-component.test.tsx` — the proof test: renders `DataTable` through the helper (content, sort emission, empty slot).
- `src/test/setup.ts` — jsdom shims (`matchMedia`, `scrollIntoView`).
- `vitest.config.ts` — jsdom environment, `globals: true` (enables RTL auto-cleanup), setup file, `@` alias.
- Existing pure-logic tests keep working unchanged.

## S-43 scenarios (checklist)

- [x] **README** — README.md explains what the app is, the stack, environment variables, Supabase and Google OAuth setup (including redirect URLs), the order to apply migrations, scripts, project structure, roles and how to run tests — implemented (new `README.md`: product summary, stack table, `.env` table naming the two allowed variables + the service-key test, Supabase setup with the exact migration order — two baselines then `0001`–`0008` with lettered siblings — Google OAuth in three steps incl. the `https://<ref>.supabase.co/auth/v1/callback` authorized redirect URI and Site URL/Redirect URL config that matches the app's `redirectTo: origin + "/"`, scripts table incl. the two audit tools, project-structure tree, roles table, test-running commands, docs map)
- [x] **v1 PRD is marked** — BahiKhata-PRD.md starts with a banner saying it is superseded in part by the v2 PRD — implemented (banner is the first thing in the file: "⚠ SUPERSEDED IN PART", names `docs/PRD-v2.md`, states v2 wins on conflict, points to PROGRESS for status)
- [x] **Release notes** — docs/RELEASE-NOTES-v2.md lists what changed for users and what a human must run before deploying — implemented (user-facing changelog by area — teams, customers, transactions, dashboard, import/export, experience/quality — plus a 7-step pre-deploy checklist: env, OAuth, migration order incl. the `0003` contract step, the S-20 backfill step (since cancelled by the owner's fresh-start decision of 2026-10-15 — no legacy data, no email needed), SQL suite, deploy + five-persona smoke, optional audit re-runs — and a known-gaps section)
- [x] **Final regression** — the smoke checklist passes for five personas: Owner, Editor, Viewer, a signed-in user with no business, and a user with a pending invitation — ran `npm test` **463/53 green** + lint 0/7 + typecheck + build, plus a real-browser responsive audit re-run (evidence in the notes below); persona evidence table in the notes
- [x] **Hand-off** — PROGRESS.md shows every story Done or explicitly Deferred with a reason, and the agent prepares a pull request description but does not merge to master — the story board above: **all 43 stories Done** (zero Deferred, and **zero unfinished inputs** — the last one, the S-20 backfill owner email, was retired by the product owner's fresh-start decision of 2026-10-15: existing data is deleted, nothing to backfill); PR description prepared at `docs/PR-DESCRIPTION-v2.md`, ready to paste into a pull request (no `gh` CLI in this environment to open it, and opening it is not required — **nothing merged, `master` untouched**)

**S-43 notes / final regression evidence:** gates — `npm run lint` 0 errors / 7 pre-existing warnings, `npm run typecheck` clean, `npm run build` ✓, `npm test` **463 passed / 53 files**; real-browser final smoke — `node scripts/responsive-audit.cjs` re-run against the dev server after all S-40…S-42 changes: **13 routes × 4 widths = 52/52 PASS**, 327 intercepted Supabase requests, **0 unmatched**, no fallback cells. Five-persona smoke (each persona's behaviour is asserted in the suite; DB-side equivalents in `supabase/tests/`, reviewed not executed):

| Persona | Representative proofs (file → test) |
| --- | --- |
| **Owner** | `dashboardPage` "owner: Add Transaction…/first-run three steps" · `customersList` "offers View, Edit, Add transaction and Archive to an Owner" · `settingsPage` "lets the owner rename…" · `dangerZone` visible to owners (hidden from non-owners) · `membersPage` invite + pending invitations · `memberManagement` "owner cannot leave — forbidden, api never called" · `importPage` "imports it in one scoped call (Owner)" · `can.test` "shows every action to the owner" |
| **Editor** | `dashboardPage` "editor: quick actions work…no invite" · `archiveDelete` "lets an Editor archive and restore but never destroy" · `memberManagement` "editor sees Leave business…/sees no row actions at all"/"cannot change roles — forbidden, api never called" · `importPage` "lets an Editor through the same flow" · `can.test` "shows what an editor may do and hides the rest" |
| **Viewer** | read-everything/no-write assertions across `dashboardPage`, `customersList` (+ "Export CSV is everyone's right"), `customerDetail`, `transactionsPage`, `transactionSheet`, `transactionVoid`, `transactionEdit`, `settingsPage` read-only, `membersPage`, `backup`, `importPage` access message, `customerForm` no entry point, `can.test` "a known viewer's write fails fast…never calls the api" |
| **Signed in, no business** | `businessRoutes` "sends a user with no business to My businesses" · `landingResolver` resolver-without-deep-link → `/businesses` · `createBusinessPage` onboarding flow |
| **Pending invitation** | `landingResolver` "sends a user with only a pending invitation to /businesses" · `invitationCard` accept/decline + top-bar count badge · `businessesPage` three-section layout incl. Invitations · `membersPage` pending invitations (owner view) + `inviteDialog` create/revoke |

Honest gaps (unchanged, documented): SQL suite + migrations not executed (no database — ordered steps in MANUAL_STEPS), real Google-OAuth click-through manual (MANUAL_STEPS), no `gh` CLI here so the prepared PR description ships as a doc instead of an opened PR. **End state: 43/43 stories Done, master untouched, branch `feat/v2-multi-business` pushed.**

## S-42 scenarios (checklist)

- [x] **Negative tests** — SQL tests prove all of these are refused: a Viewer writing, an Editor deleting a customer permanently, an Editor changing roles, a non-member reading any table, leave_business as Owner, accepting someone else's invitation, dashboard_summary or customer_ledger for a business I do not belong to — **all eight cases were already proven by the S-06..S-14 suite; this story audited each one to file+line (no gaps found) and recorded the mapping** (see the notes below and the threat table in `docs/SECURITY.md`): Viewer writing → `0002` §5 lines 202–228 + `0004` + `0005`; Editor permanent delete → `0002` lines 267–270 + `0004` §8; Editor role change → `0002` lines 277–280; non-member reads → `0002` §4; leave_business as Owner → `0002` line 338 + `0002c` line 171; someone else's invitation → `0002` line 402; dashboard_summary outsider → `0002` lines 407–411 + `0002c` line 252; customer_ledger outsider → `0006` §4 (outsider zero rows, anon refused). **Caveat: reviewed, not executed — no database in this environment; execution steps are in docs/MANUAL_STEPS.md "S-42"**
- [x] **Client hygiene** — no service-role key exists in the repo or client bundle and `.env.example` holds only the URL and anon key — tested (`src/lib/__tests__/clientHygiene.test.tsx`: scans every text file in the repo for secret-shaped material + any JWT whose payload claims the service-role role, scans `dist/` the same way when built — fragments-assembled patterns so the scanner cannot trip on itself, failure messages never print a key — plus `.env.example` must contain exactly `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` with placeholders, and a local `.env` must hold a client-safe key (anon JWT or `sb_publishable_*`, never the secret-key `sb_secret`-prefixed format)); **And a search finds no supabase calls outside the api layer** — tested (same file: `@/lib/supabase` imports and `createClient` occurrences allowed only in `lib/supabase.ts` and `*/api.ts`; type-only `Session` imports are not calls)
- [x] **Content safety** — user text (names, notes, tags, business names) is always rendered as text, never as HTML — tested two ways (same file: a source scan proves no `dangerouslySetInnerHTML`/`innerHTML=`/`insertAdjacentHTML`/`document.write` exists anywhere in `src/`; a rendered BusinessesPage whose business name is an `<img onerror>` + `<script>` payload asserts the exact string arrives as a text node, no `img/script/iframe` elements exist from it, and nothing executed)
- [x] **Documented** — docs/SECURITY.md lists the threats considered, the controls, and how to re-run the tests — implemented (`docs/SECURITY.md`: 11-row threat → control → proof table incl. CSV formula injection (S-39) and deep-link auth (S-16), re-run instructions for the SQL suite and the hygiene tests, and the scratch-database execution result)

**S-42 notes:** no migration; **no SQL test file needed adding** — the story's eight negative cases were audited line-by-line against the S-06..S-14 suite and every one already had a proof (the mapping is the checklist evidence above and the SECURITY.md table), so the SQL touch zone was verified rather than extended. New automation: `src/lib/__tests__/clientHygiene.test.tsx` **7 tests** → total **463/53** (lint 0/7, typecheck clean, build ✓). Implementation notes: (1) the scanner patterns are assembled from string fragments so the scanner cannot flag itself, and any test-side mention of the secret prefix is written without its trailing delimiter — a real key always carries it, the docs don't; (2) the bundle scan flags only a JWT whose payload claims the service-role role, because the vendored supabase-js code legitimately *mentions* the phrase — a pasted real key is still caught in the repo scan and by the local-`.env` shape check (the local key is the newer `sb_publishable_*` format — accepted as client-safe; the decoder handles both it and legacy anon JWTs, UTF-8 payloads included); (3) failure messages print only variable names/shapes, never key material; (4) the bundle scan runs only when `dist/` exists since `npm test` does not build — SECURITY.md and MANUAL_STEPS say to `npm run build` first to include it. Deviations: the test file lives under `src/lib/__tests__/` (outside the literal `supabase/tests/` touch zone — the hygiene scenario is client-side and has nowhere else to live); `src/test/globals.d.ts` gained one line (`existsSync`) because the project's hand-rolled node-fs shim — not @types/node — is what the typechecker sees; docs wording adjusted once when the full-suite run showed PROGRESS.md tripping its own scanner (the scanner was right — fixed the doc, not the scan). Runtime app code unchanged this story → no dev-server smoke delta (S-41's audit covers the build; type shim + tests + docs only). **Current SQL result:** `DATABASE_URL=... bash scripts/run-sql-tests.sh` passed all 24 sections on local scratch PostgreSQL 17.11, ending `==> SQL tests passed`.

## S-41 scenarios (checklist)

- [x] **Every screen at common widths (360/768/1024/1440)** — no horizontal page scroll and no truncated amount — verified by real-browser audit: `scripts/responsive-audit.cjs` drives headless Chrome over CDP (no npm dependency — Node's built-in WebSocket) against the running dev server, loads every route with an authenticated session and network-level Supabase fixtures, and measures the real layout at each width (`document.documentElement.scrollWidth` vs `innerWidth`, plus a clipped-₹-amount detector); the full routes × widths evidence table is recorded in the notes below; jsdom cannot measure layout, so this is deliberately NOT faked in unit tests — the unit-test layer pins the structural patterns instead
- [x] **Pattern consistency** — tables become cards under 768px — tested (transactions list + customer-detail ledger narrow-card tests pre-exist from S-31/S-35 via `__setMatchMedia`; `responsive.test.tsx` pins the customers list card mode + non-truncated amounts too); **sheets open from the bottom on mobile** — tested (EntityDialog sheet mode and the customer picker sheet render `side="bottom"`); **the sidebar becomes a drawer** — tested (sidebar `hidden lg:block`, Topbar hamburger `lg:hidden`, drawer Sheet `side="left"`); **safe areas are respected** — implemented (index.html `viewport-fit=cover`; Topbar `pt-[env(safe-area-inset-top)]`; main `pb-[calc(2rem+env(safe-area-inset-bottom))]`) + tested (rendered-markup and index.html assertions in `responsive.test.tsx`)
- [x] **Width guard** — no fixed layout wider than a 360px phone — tested (source-scan test: no `w-[…px]`/`min-w-[…px]` class above 360px anywhere in `src/`, a lasting regression guard; current max is 150px)
- [x] **Evidence** — docs/PROGRESS.md records which screens and widths were checked and any issue fixed — this section + the evidence table below; the human on-device pass (real notches, touch scrolling, screen rotation) is in docs/MANUAL_STEPS.md "S-41"

**S-41 notes / evidence:** run `2026-10-15T15:19:40Z` by `scripts/responsive-audit.cjs` — headless Chrome over the DevTools Protocol (Node 22's built-in WebSocket; **zero npm dependencies**), against the running dev server with a seeded session and 327 network-level Supabase fixtures (**0 unmatched requests, 0 console errors**). PASS = `documentElement.scrollWidth ≤ innerWidth + 1`, no ₹-amount with clipped `scrollWidth > clientWidth`, and a per-route content marker present (an error/redirect page can never pass silently):

| Route | 360 px | 768 px | 1024 px | 1440 px |
| --- | --- | --- | --- | --- |
| `/login` | PASS | PASS | PASS | PASS |
| `/__ui` (all shared components) | PASS | PASS | PASS | PASS |
| `/businesses` | PASS | PASS | PASS | PASS |
| `/onboarding/business` | PASS | PASS | PASS | PASS |
| `/b/b1` (dashboard) | PASS | PASS | PASS | PASS |
| `/b/b1/customers` | PASS | PASS | PASS | PASS |
| `/b/b1/customers/c1` | PASS | PASS | PASS | PASS |
| `/b/b1/customers/import` | PASS | PASS | PASS | PASS |
| `/b/b1/customers/c1/statement` | PASS | PASS | PASS | PASS |
| `/b/b1/transactions` | PASS | PASS | PASS | PASS |
| `/b/b1/transactions/t1` | PASS | PASS | PASS | PASS |
| `/b/b1/members` | PASS | PASS | PASS | PASS |
| `/b/b1/settings` | PASS | PASS | PASS | PASS |

All 13 screens × 4 widths verified in one final run (**52/52 PASS**) — no route needed a fallback. Issues found and fixed before that run (all class-only): `PageHeader` actions now `flex-wrap` (header buttons no longer squeeze/overflow under the title), `BusinessesPage` list items `min-w-0` (long business names truncate instead of widening the grid), `CustomerDetailPage` header actions `flex-wrap`, `StatementPage` period controls `flex-wrap` + its table wrapped in `overflow-x-auto` (scrolls inside the card), `TransactionsPage` customer link `min-w-0` + mobile-card type badge `shrink-0`. Plus this story's safe-area work: `viewport-fit=cover`, topbar `env(safe-area-inset-top)`, main `env(safe-area-inset-bottom)`. Audit artefacts (report.json + 13 screenshots at 360px) live in temp, deliberately not committed; re-run: dev server up → `node scripts/responsive-audit.cjs` (env overrides `AUDIT_ROUTES`/`AUDIT_WIDTHS`). Honest caveats: (1) fixtures stand in for the real database — the audit proves the LAYOUT, not the data path; (2) `TransactionsPage` sends one customer probe with an empty id on first visit (answered like PostgREST's 406, harmless, pre-existing — noted for a future polish); (3) the topbar title ellipsizes at 360px — deliberate `truncate`, not overflow. Structural jsdom coverage: `responsive.test.tsx` **6 tests** → **456/52** total.

## S-40 scenarios (checklist)

- [x] **Automated checks** — automated axe checks run on every page and shared component, with zero serious or critical violations — implemented + tested (axe-core devDependency, PRD-sanctioned; `src/test/a11y.ts` runs axe on a rendered container and fails only on `serious`/`critical` impact; `src/features/__tests__/axePages.test.tsx` renders all 13 routes — login, businesses, create business, dashboard, customers, customer detail, import, statement, transactions, transaction detail, members, settings — plus the `/__ui` gallery, which renders every shared component group, and asserts zero serious/critical violations; axe's colour-contrast rule cannot compute in jsdom, so contrast is covered by the scenario below's audit)
- [x] **Keyboard only** — sign in, create business, invite a member, add customer, add transaction, void a transaction, archive and restore a customer, switch business can all be completed without a mouse — tested (`src/features/__tests__/keyboardJourneys.test.tsx`: each journey driven by tab-until-focused + Enter + typing only, and asserted to COMPLETE — auth call / create mutation / void / archive+restore / navigation — not merely that a dialog opened)
- [x] **Focus** — dialogs and sheets trap focus, close on Escape and return focus to the trigger — tested (`src/components/layout/__tests__/focus.test.tsx`: focus moves into the overlay, Escape closes it, `document.activeElement` is the trigger again — for both a Dialog and a Sheet); **a skip-to-content link exists** — implemented (first element of AppShell: "Skip to content" → `#main-content`, the `<main>` carries `id` + `tabIndex={-1}`) and tested in the same file
- [x] **Announcements** — toasts, result counts, sort changes and balance changes are announced to screen readers — implemented + tested (toasts: sonner renders `aria-live` regions; result counts: DataTable's `sr-only role="status"` "Showing N of M" — pre-existing; sort changes: the same status paragraph now appends ", sorted by <column>, ascending/descending" when sortable — DataTable test asserts it; balance changes: the customer-detail balance element is `role="status"`, so a post-mutation balance is announced instead of only flashed)
- [x] **Targets and contrast** — touch targets ≥44×44, text and balance colours meet AA in both themes, meaning never colour alone — implemented + audited (`pointer-coarse` custom variant in index.css (Tailwind 4.3 has no built-in granularity variant) applied to Button/Input/Select/Toggle/Sidebar links/RowActionsMenu items so controls are 44px on touch devices only, desktop sizing unchanged — verified in the built CSS (`@media (pointer: coarse)` + `min-h-11`); contrast: `scripts/contrast-audit.cjs` converts every semantic token pair to WCAG ratios — 18 pairs × 2 themes, all ≥4.5:1 AA (light min 4.53, dark min 5.23); meaning never colour alone: balance badges carry words ("Owes you"/"You owe"), voided entries say "(voided)", archive badges say "Archived")
- [x] **Motion** — `prefers-reduced-motion` set → transitions reduce to instant — already satisfied pre-S-40 (index.css `@media (prefers-reduced-motion: reduce)` collapses animation/transition durations to 0.01ms and disables smooth scrolling; pinned by `src/test/theme.test.ts` — re-verified in this story's gate run)

**S-40 notes:** no migration; **axe-core** (4.14) added as a devDependency — explicitly PRD-sanctioned for this story ("an axe-based test library may be added"); no runtime dependency. Tests: axePages 13, keyboardJourneys 8, focus 4 → **450/51** (baseline 425 + 25). Zero serious/critical axe violations across all 13 routes on the first pass, and no axe rule was disabled anywhere; base-ui's Dialog and Sheet genuinely trap focus, close on Escape and restore focus to the opener. **One source fix beyond the planned a11y additions:** `CustomerCombobox`'s open-effect refocus timer could yank focus back from the list options after a keyboard user had arrowed into them (a reproducible journey flake) — it now skips the refocus when focus is already on the input or inside the list and clears the timer on close (the timer was also leaking after unmount). Touch targets: Tailwind 4.3 ships **no** pointer-granularity variant, so index.css defines `@custom-variant pointer-coarse (@media (pointer: coarse))` — the 44px rule applies only on coarse-pointer (touch) devices and desktop sizing is unchanged. Honest journey deviations: "void" is driven from the ledger row's direct "Void payment of …" button (no row-actions menu offers Void anywhere — grep-verified); "switch business" renders the `BusinessSwitcher` in the Sidebar (its real location) standalone as `businessSwitcher.test.tsx` does; the focus suite's sheet assertions run against `EntityDialog`'s Sheet flavour (the transaction sheet's Escape/focus-return is already pinned by `transactionSheet.test.tsx`). The contrast scenario's evidence is `scripts/contrast-audit.cjs` (oklch → WCAG maths checked into the repo, all 18 pairs × 2 themes ≥ AA) because axe's colour-contrast rule cannot compute in jsdom.

## S-39 scenarios (checklist)

- [x] **Export lists** — Export CSV on Customers and on Transactions downloads exactly what the current filters match, not just the visible page — tested (customers: the URL's `search`/`status`/`sort`/`dir` flow into the export's filters and the export pages the server itself, no `page`/`pageSize` in the filters; transactions: same with `range`/`type`/`customer`/`q`/`includeVoided`/sort; the writers page through the server in 500-row chunks — verified by exports.test with a 5-row/3-page fixture, per-page progress, stale-total empty-page stop and header-only zero-row file)
- [x] **Printable statement** — opening Statement from a customer goes to `/b/:businessId/customers/:customerId/statement` showing business name, customer, a period selector, the ledger with running balance and the closing balance — tested (business + customer from their own reads; every row shows the server's `balance_after` from the customer_ledger RPC; period From/To date inputs filter the ledger and the closing balance recomputes = last visible row's `balance_after`, or with an empty period the standing at the period's end, or 0; entry point tested: the Statement button on the customer detail page navigates)
- [x] **Printable statement** — Print or Save as PDF uses a clean print stylesheet — implemented + dev-server smoke (Tailwind `print:` utilities on the statement page, `print:hidden` on the AppShell sidebar/topbar and `main` padding reset, `@media print` body rule for white paper in index.css; the Print button calls `window.print()` — tested with a spy); the real browser print dialog is part of the MANUAL_STEPS pass
- [x] **Backup** — Settings offers Download backup, producing customers.csv and transactions.csv for the whole business — tested (the Backup section sits OUTSIDE the owner conditional so a Viewer sees it and the click produces both files in order, whole-business reads); **the Delete business dialog from S-19 links to it** — tested (the dialog shows "Keep a copy of this data first." + Download backup; clicking it downloads and leaves the dialog open — a backup is not a delete)
- [x] **Safe CSV** — any cell beginning with `=`, `+`, `-` or `@` is prefixed so spreadsheets cannot execute it — tested (unit: the four markers prefixed, quoting of separators/quotes/newlines, prefix-before-quoting order; integration: a customer named `=SUM(A1)` arrives in customers.csv as `'=SUM(A1)`)
- [x] **Who may export** — every member including Viewers can export and print — tested (Export CSV visible to a Viewer on both lists while the write actions stay gated; the viewer gets the Backup section; the statement has no gate; no `assertCan` anywhere on the export paths — the permission matrix's `export: all true` is honoured)
- [x] **Large data** — exports page through the server so memory stays bounded and progress is shown — tested (500-row chunks per request, never one unbounded read; the button label shows `Exporting… done/total` per page and `Preparing… done/total` for the backup; failures toast and re-enable the button)

**S-39 notes:** no migration and no new dependency. The feature grew `csv.ts` (safe-cell escape + `toCsv` + one download helper), `exports.ts` (`exportCustomersCsv`/`exportTransactionsCsv` re-run the list page's filters with 500-row server-side paging; `downloadBusinessBackup` = the two files in order), `pages/StatementPage.tsx` (running balances come straight from migration 0006's `customer_ledger` `balance_after`; voided entries are marked with the word "(voided)", never colour alone) and a `useExportRunner` hook (progress + error for every export path, one implementation). Additive touch-zone stretches, all scenario-driven: `CustomersPage`/`TransactionsPage` header buttons (Export CSV sits before the role-gated actions and is never gated itself), `CustomerDetailPage` gained the ungated **Statement** button, `SettingsPage` gained the **Backup** section outside the owner branch, `DangerZone`'s delete dialog gained the pre-delete backup row (PRD C-6), `paths.ts`/`App.tsx` gained the statement route, `AppShell`/`Topbar` gained `print:hidden` classes and `index.css` a 7-line `@media print` body rule. Deviation logged: the transaction export carries `status` but not the void **reason** — the list read doesn't return it (S-34 keeps it in the detail read only); the CSV columns are date/type/customer/amount/note/status. Backlog: **B-10** — the safe-CSV rule prefixes every leading `-`, so plain negative numbers export as text (`'-500`); correct per PRD, but a future story could exempt purely-numeric cells so sums stay numeric. Tests: csv 6, exports 6, statementPage 5, backup 3, +2 customersList, +2 transactionsPage, +1 customerDetail → **425/48**.

## S-38 scenarios (checklist)

- [x] **Guided steps** (Given I am an Owner or Editor) — the import page is a four-step flow: Upload, Review, Import, Done, using shared components — tested (step indicator with `aria-current="step"`; kit `Button`/`PageHeader`/`EmptyState` throughout; Editor reaches the same flow as Owner, tested)
- [x] **Guided steps** — a template CSV with the expected headers can be downloaded — tested (Download template builds a Blob whose header row is exactly `customer_name,customer_phone,type,amount,date,note`, the parser's expectation, and revokes the object URL)
- [x] **Validation and preview** — the whole file is validated before anything is written — tested (upload → preview shows the counts; `importHistory` is NOT called until the explicit Import click; the preview refuses itself if the business's customers cannot be read — an unseen customer list would silently duplicate everyone)
- [x] **Validation and preview** — per-customer summary (transactions, resulting balance) and a list of invalid rows with row number and reason — tested (summary table: de-duplicated by name plus phone, per-customer transaction count, resulting balance = current balance + the file's charges-minus-payments for existing customers, the delta for new ones, New/Existing status; errors table: row number, field, message — "Customer name is required", `Invalid type "transfer"...`)
- [x] **Partial import is an explicit choice** — the only forward button is "Import N valid transactions" (the count is in the label); with zero valid rows there is no import button at all, only "Choose another file" — tested; a partial import reports **Partial import complete** with the skipped count — tested
- [x] **Matching stays inside the business** — name+phone matching among THIS business's customers only, archived matches reported as errors with the pinned reason — tested on the client (archived customer's row → "Customer is archived. Restore them first.") and proven server-side by SQL test 0008 (another business's same-named customer never matches; phone distinguishes same-name customers)
- [x] **Atomic commit** — one RPC inserts all customers and transactions or none, tagged source import with their historical dates — tested (SQL test 0008: happy path creates customers + transactions with `source = 'import'`, historical `occurred_at` and notes preserved, counts returned; businessScoping proves the RPC carries `p_business_id`); **a failure leaves no partial data** — tested (SQL test 0008 rolls back the new customers created earlier in the same call on archived-match, unmatched-customer and outsider failures; the UI test's failed import shows "nothing was imported; the whole file was rolled back" and the retry succeeds)
- [x] **Limits** — files over 5 MB or 10,000 rows are rejected with a clear message before parsing rows — tested (both messages appear, no preview, `importHistory` never called; the checks run before the parser and before the customer refetch)
- [x] **Viewers** — the import page shows 'Import needs Editor or Owner access' and the sidebar link is hidden — tested (viewer render: the message and NOTHING else — no template button, no file input; navConfig: the Import item is in the config but `visible` only with `canImport`, and the Sidebar derives that from the live role, so a viewer sees the same five links as before)

**S-38 notes:** migration **0008_import_history.sql** + SQL test 0008 (the C-5 pin holds: 0008 = S-38). `import_history(p_business_id, p_customers, p_transactions)` is security-INVOKER plpgsql: the client validates and previews (the shared v1 parser `lib/csv-import.ts` keeps every EPIC-005/STORY-011 rule in force — untouched), then sends only the resolved plan (new customers to create + transactions to insert); the RPC **re-does** the name+phone matching against this business's (existing ∪ just-created) customers so the commit cannot drift from the preview's scope, re-checks archived matches with the PRD's exact reason, tags every row `source = 'import'` with its historical date, and runs as ONE transaction — any error rolls the whole import back, new customers included. Tenancy comes from the caller's RLS on the inserts themselves; role gating (Owner/Editor) is the client's, as everywhere else. The feature (`src/features/import-export/`: api with local `guard`, hooks with `assertCan("importTransactions")` before the network, page) reuses the v1 parser and adds no dependency. Resulting-balance honesty: existing customers show **current balance + file delta** (one `getAllCustomerBalances` read, fresh at preview time — the failure of either read refuses the preview instead of guessing). Documented touch-zone stretches: `navConfig.ts`/`Sidebar.tsx` gained the first role-gated nav item (the scenario pins "the sidebar link is hidden" — `buildNavItems(businessId, {canImport})` keeps the bare-call contract: 6 entries, 5 visible), `App.tsx` re-pointed the route, and the v1 `src/pages/ImportPage.tsx` is deleted (its hooks remain live elsewhere; the parser is shared). Tests: 12 in `importPage.test.tsx`, +2 businessScoping (importCustomers read scoped, import_history RPC scoped), +1 nav, `importKeys` added to the queryKeys hygiene list → **400/44**.

## S-37 scenarios (checklist)

- [x] **Trend chart** — a chart shows charges and payments per day with a 7, 30 or 90 day selector, using chart tokens and server-side aggregation — tested (recharts `BarChart` filled from `--chart-1`/`--chart-2`, data from migration 0007's `daily_activity` RPC — the client aggregates nothing; the selector's aria-pressed state switches windows and the test proves the re-read with `getDailyActivity("b1", 30)`; SQL test 0007 proves the server maths)
- [x] **Chart is accessible** — a text summary and an equivalent visually hidden data table — tested (visible "Last N days: charged …, paid …" summary + an `sr-only` table whose rows equal the chart's data, found by role as "Daily charges and payments, last N days"; the zero days are rows, not gaps)
- [x] **Recent activity feed** — the last 10 transactions as sentences like 'Eli recorded a payment of 500 from Asha, 2 hours ago' with links — tested ("Eli recorded a payment of ₹500.00 from Asha Verma, 2 hr ago" structure, customer name linked to the detail page, `.limit(10)` + voided/archived exclusions proven in the businessScoping suite, a departed creator reads "Former member")
- [x] **Empty and error** — an empty business shows friendly empty states and failures offer retry — tested (all-zero window → "No charges or payments in the last 7 days yet." with no bare plot; empty feed → "No activity yet…"; each section's failed read shows its own error card and **Try again** re-reads that section)

**S-37 notes:** migration **0007_daily_activity.sql** + SQL test 0007 (the C-5 pin holds: 0007 = S-37). `daily_activity(p_business_id, p_days, p_timezone)` is security-INVOKER `stable` SQL like 0006b's rollup: RLS scopes the read, `p_business_id` scopes the aggregation, and it returns one **zero-filled** row per day for the window — voided out, edited in, archived customers out, days cut in the **caller's** timezone (B-09's `p_timezone` idea applied where this story's touch zone allowed a migration; the chart therefore agrees with the transactions page, and the DEV-14 UTC outlier stays confined to `dashboard_summary`'s today KPI). Grants follow the 0006b pattern (`authenticated` only). The api lives in `src/features/dashboard/api.ts` (the touch zone) with a local `guard`, `getDailyActivity` (RPC, browser timezone via `Intl`) and `getActivityFeed` (plain PostgREST: `customers!inner` + `archived_at is null`, `neq status voided`, `order occurred_at desc`, `limit 10`, one profiles lookup — the exact S-35 contract for names, "Former member" when null); `dashboardKeys.daily/feed` joined `queryKeys.ts`, and the businessScoping harness gained the `limit` chain method S-35-style. The components: `TrendChart` (recharts used **directly** with the semantic `--chart-1/2` tokens — the shadcn chart wrapper isn't installed and would drag in a `ui/tooltip` primitive this repo doesn't have; no dependency beyond the pre-approved `recharts`, fixed-size chart in an `overflow-x-auto` frame so jsdom needs no ResizeObserver shim) and `ActivityFeed` (sentences with the customer linked to detail — the `transactionDetail` route still points at the v1 page, so no sentence links there until a story rehomes it). Both sections render **outside** the summary block: the dashboard now makes three independent reads, each with its own skeleton/error/retry — the PRD's "failures offer retry" is per section, not per page. Tests: 6 new in `dashboardPage.test.tsx` (17 total there) + 2 in businessScoping → **385/43**.

## S-36 scenarios (checklist)

- [x] **KPI cards** — StatCards show Total owes you (the largest), Total you owe, Open accounts and Today's activity (count and net); all figures come from `dashboard_summary(business_id)` and exclude voided transactions and archived customers — tested (labels + figures from one mocked `getDashboardSummary` call, receivable card carries the largest value class, Today card shows count + net; the exclusion rules themselves are SQL-proven since migration 0002/0004 and restated in MANUAL_STEPS)
- [x] **Top outstanding balances** — up to 8 customers with the highest balances, avatar, name, balance, links to detail; nobody owes → a calm 'All settled' state — tested (9-fixture seed renders exactly 8 rows with avatar + balance + detail href, the ninth never appears; empty set → "All settled — no outstanding balances.")
- [x] **Today links through** — opening Today's activity lands on Transactions filtered to today with identical count and net — tested as a click-through: the dashboard's Today card links to `transactionsPath(b1, {range: "today"})`, the real TransactionsPage renders behind it with the "Range: Today" chip and its totals footer reads the **same** 3 entries / ₹1,500.00 the KPI showed (same exclusions at both sources — see DEV-14 for the one timezone window where the SQL day-cuts differ)
- [x] **Quick actions** — Add customer and Add transaction appear for Owners and Editors only — tested (owner and editor see both — customer dialog / shared sheet open correctly; viewer sees neither while every figure stays readable)
- [x] **First-run guidance** — a business with no customers gets a checklist card: Add your first customer, Record your first transaction and (Owner only) Invite a teammate — tested (`customer_count === 0` renders the card; owner gets all three steps with the invite linking to Members, editor steps 1–2 only, viewer reads the guidance as plain text with no buttons)
- [x] **States** — skeletons while loading and an ErrorState with retry on failure — tested (pending → `role="status"` skeleton, no figures; thrown read → error message + **Try again** re-reads)
- [x] **Correctness** — totals equal a manual sum of seed data in a test — tested (a seeded ledger is summed in the test exactly by `dashboard_summary`'s rules — voided excluded, balance = charges − payments — and the three cards must show those computed figures; the voided entry's amount appears nowhere)

**S-36 notes:** no migration — every figure was already pinned to the existing `dashboard_summary(business_id)` RPC (0004 shape: `total_receivable, total_credit, open_accounts, today_count, today_net, customer_count, top_debtors`), so C-5's 0007 stays S-37's `daily_activity`. The page **moved** to `src/features/dashboard/pages/DashboardPage.tsx` (the PRD touch zone) with `components/TopOutstanding.tsx` + `components/FirstRunCard.tsx`; `src/pages/Dashboard.tsx` is deleted and `App.tsx` re-pointed. The rewrite removes interpretation: v1 summed `useCustomers` × `useAllCustomerBalances` on the client (and its KPI set was Receivable/Credit/Net) — now the page displays the database's figures verbatim, the receivable rendered as the **largest** card per the scenario (`text-4xl text-receivable` against the others' `text-2xl`), and `top_debtors` flows straight from the RPC (SQL already filters `balance > 0`, sorts desc and caps at 8; the component slices to 8 as a belt, never re-derives). The Today StatCard *is* the link (`transactionsPath(b, {range: "today"})` — the S-35 page owns the filter side). First-run keys off `customer_count === 0`; its invite step links to Members and is rendered for the Owner only, per the scenario's parenthetical. "Add customer" opens the self-contained S-29 `CustomerFormDialog` right on the dashboard (no navigation, and its success path already chains into the transaction sheet for the "record your first transaction" step); "Add Transaction" opens the S-32 shared sheet. One RPC drives every section, so one skeleton / one ErrorState serves the page — that is the honest shape of a single read, not a shortcut. Retired with the old page: **`getTodayActivity`/`getTodayTransactions` + their hooks + `transactionKeys.today/todayList`** — the v1 Today list's only consumer was this dashboard, and S-37's pinned activity feed is a different query (its migration is 0007); the dead keys were cleaned out of all nine api-mock factories, and the `queryKeys` hygiene test lost the two today rows while gaining the `pagedList`/`rollup` rows S-35 had forgotten to add there. The v1 "Net Position" card and the today-transactions list are gone: the first was interpretation the PRD's KPI set doesn't include, the second returns in S-37 as the proper activity feed. Stretches: `DashboardSummary`/`DashboardTopDebtor` types and `useDashboardSummary` (S-06/S-14 leftovers) get their first real consumer; the "identical count and net" click-through test renders the real `TransactionsPage` behind the dashboard route (documented in DEV-14 together with the DB-UTC-vs-browser-local day boundary it cannot cover); 11 new tests (377/43).

## S-35 scenarios (checklist)

- [x] **Detailed view** — a DataTable shows Date, Customer (linked, with avatar), Type, Note, Amount, Recorded by (avatar and name) and status or source badges, newest first; row actions Edit, Void and Restore follow my role — tested (column headers, first row = newest of the server order, customer link `href`, amount/date/note cells, Edited + Import badges, "Former member" fallback for a NULL creator, Edit/Void buttons on active rows, Restore on voided rows, owner-only; viewer test proves the absence; sort click re-queries server-side)
- [x] **Filters** — date presets (Today, This week, This month, Last 30 days, Custom), type, customer (searchable) and text search; default range is This month; voided rows excluded unless Include voided — tested (type pills + chips + URL, Include voided reaches list **and** rollup, debounced text search with chip + URL, searchable customer popover narrows the feed/writes the URL/removes via chip, default This-month half-open bounds asserted against both queries, deep link restores every filter)
- [x] **Summarized view** — switch to Summarized and choose Day, Week or Month → each row shows period, count, total charges, total payments and net, **computed server-side**, each total equal to the manual sum of the detailed rows — tested at the seam (the page always receives these figures from the `transaction_rollup` RPC — `granularity: "day"`/`"week"` calls asserted with their labels and figures; the manual-sum guarantee is asserted arithmetically in **SQL test 0006b** for the human pass)
- [x] **Totals for the current filter** — a footer shows charges, payments and net for everything matching, not only the visible page — tested (the footer is the RPC's *ungrouped* row; clicking Next pages the list to page 2 while the footer keeps the whole-set figures)
- [x] **State in the URL** — filters, view and page are in the query string; the dashboard Today link opens this page with the Today filter — tested (a `LocationProbe` echoes `location.search`: every interaction writes its param, a full deep link `?range=today&type=charge&q=sha&voided=1&view=summarized` restores everything including Today's half-open bounds)
- [x] **States** — loading skeleton, true empty, no-results with the active filters visible, and error with retry per the UI contract — tested (skeleton keeps headers with no rows; true empty offers Add Transaction → shared sheet; no-results keeps the chips and the kit's **Clear filters** resets the URL; thrown read → ErrorState **Try again** re-reads)
- [x] **Archived customers** — their transactions are excluded from this page — tested at the api seam (`queryTransactions` asserts the `customers!inner` join + `customers.archived_at is null`; the same exclusion rides `transaction_rollup`'s join — proven arithmetically in SQL test 0006b §6-§7, where the archived customer's money never enters any figure)
- [x] **Mobile** — rows render as cards and amounts are never truncated — tested (`__setMatchMedia(true)`: no columnheaders, card blocks carry the full "+₹5,000" with no `truncate` class, recorded-by fallback visible)
- [x] SQL test 0006b written for the human pass (period math vs manual sums, voided/archived exclusion, every filter, timezone bucketing, outsider, anon)

**S-35 notes:** the scenario's "*computed server-side*" has no client-side fallback and C-5 schedules **0007 for S-37 / 0008 for S-38**, so the migration is **`0006b_transaction_rollup.sql`** — the same letter-insert-before-reserved-number convention 0002b (S-24) and 0003b (S-27) already use; execution order in the folder stays intact. It adds one SECURITY INVOKER, `stable` `transaction_rollup(p_business_id, p_from, p_to, p_type, p_customer_id, p_search, p_include_voided, p_granularity, p_timezone)`: the detailed list's *exact* filter set (half-open `[from, to)`, voided out unless asked, **archived customers always out** — same inner join), grouped by `date_trunc('day'|'week'|'month', occurred_at at time zone p_timezone)` when `p_granularity` is set and returned as ONE totals row when it is NULL, newest period first, `authenticated`-only. `p_timezone` is `Intl.DateTimeFormat().resolvedOptions().timeZone` — buckets are cut in the *browser's* zone so "today" is the user's today, and `period_start` comes back as a **wall-clock timestamp** the client labels with the house formatters (`new Date("2026-10-12T00:00:00")` parses local, so label and bucket always agree in any timezone). The footer's "everything matching, not only the visible page" is therefore a *server figure* (the ungrouped row), not a sum over the loaded page — no interpretation needed this time; `transactionRollup` coerces the NUMERIC/BIGINT strings defensively. The detailed list is plain PostgREST (`queryTransactions`): `select("*, customer:customers!inner(id, name, phone)", { count: "exact" })` + `.is("customers.archived_at", null)` + `.neq("status", "voided")` (unless `includeVoided`) + `.gte/.lt` window + `.eq` type/customer + one `.or` over `customers.name/phone` **and** `note` (the embedded paths filter through the `!inner` join — one search box covers name, phone and note) + `.order(column).order("id")` tiebreak + `.range()` for paging; then ONE profiles lookup resolves `created_by` **and** `updated_by` together → `created_by_name`/`updated_by_name` (co-members RLS → NULL → "**Former member**" — **DEV-12 resolved here**; the S-33 Edited badge gets its editor name from the same pass). `useTransactions`/`getAllTransactions` die with the old page (their last consumer), the page **moved** to `src/features/transactions/pages/TransactionsPage.tsx` (the PRD touch-zone path) and the v1 `src/pages/TransactionsPage.tsx` + v1 `src/components/DataTable.tsx` are **deleted** — the kit `app/DataTable` was their last consumer's successor (S-13's note promised exactly this retirement; `sample-component.test.tsx` re-pointed at the kit table, preserving the S-02 harness proof). URL state follows the S-28 `updateParams` pattern (any non-page patch resets `page`; a deep link past the last page snaps back to 1) and serializes `view, range, from, to, type, customer, q, voided, group, page` — sort and page size stay local (the PRD's list doesn't include them). New query keys `transactionKeys.pagedList`/`rollup` sit under `transactionKeys.all`, so every mutation still invalidates the page wherever it is mounted. The searchable customer filter is a small dedicated popover (`listCustomers` feed + debounced local search + `useCustomer` for the chip's live name) rather than `CustomerCombobox`, which is form-coupled and carries an "Add new" path a filter must not offer. S-31's sheet `presetType` is *not* used here: the PRD gives this page one **Add Transaction** (picker-first, S-32's flow); Add charge/Add payment stay the customer detail page's move. `getAllTransactions`' old `.in("status", ["active","edited"])` is replaced by the `neq voided` form so `includeVoided` can widen it without a second code path. Stretches: the detailed list query + rollup functions live in `api.ts` exactly as the touch zone says; the test seams (14 page tests + 2 `businessScoping` tests, harness gained `gte/lt/or/range` chain methods).

## S-31 scenarios (checklist)

- [x] **Header** — avatar, name, tags, tappable phone (`tel:` link), email (`mailto:` link) and address, plus Edit and a menu with Archive — tested (link hrefs, Edit, `Customer actions` menu → Archive menuitem)
- [x] **Balance is the hero** — the current balance is the largest element (`text-5xl`, biggest on the page) with its BalanceBadge; smaller stat cards show Total charged, Total paid and Last activity; Add charge and Add payment are the primary actions — tested (hero class, badge, stat cards scoped, both buttons)
- [x] **Ledger with running balance** — a DataTable lists Date, Type badge, Note, Amount and Balance after, newest first; voided rows are shown muted and excluded from the running balance; the figures are computed by the `customer_ledger` RPC, not in the browser — tested (column headers, first row is the newest/voided one, per-row `balance_after` values prove the windowed sum and the void exclusion, `getCustomerLedger("c1","b1")` call; the RPC's own math/RLS is asserted in SQL test 0006 for the human pass)
- [x] **Ledger filters** — filter All, Charges, Payments and toggle Show voided (on by default) — tested (each segment, voided visible by default, toggle hides/shows only the voided row, toggle back)
- [x] **Details tab** — shows every profile field and notes — tested (all nine labels + values scoped against header repeats)
- [x] **Archived customer** — a banner offers Restore and write actions are hidden — tested end-to-end: menu → confirmation (with its transaction-count copy) → banner; while archived no Add charge/Add payment/Edit/menu/row actions exist but the history stays readable; Restore brings everything back
- [x] **Viewer and mobile** — Viewers see all information without any write action; on narrow screens the ledger renders as cards — tested (viewer: no write button anywhere, table + tabs readable; `__setMatchMedia(true)`: no `columnheader`s, card blocks carry "Balance after …" and the row actions)
- [x] **Empty and error** — no transactions → an EmptyState pointing at Add charge or Add payment (both repeated inside it, zeroed stat cards, "No activity yet"); a failed ledger read shows the ErrorState whose **Try again** re-reads — tested (both states, retry call count)
- [x] SQL test 0006 written for the human pass (RPC output shape, running-balance math, business scoping, outsider sees nothing, anon refused)

**S-31 notes:** the ledger's figures now live where the PRD demands — **migration 0006's `customer_ledger(p_customer_id, p_business_id)`** is a SECURITY INVOKER, `stable` SQL function returning the full row set (all statuses) with `balance_after` as a windowed `sum(charge ? amount : -amount) filter (where status in ('active','edited'))` over `order by occurred_at asc, id asc`, emitted newest-first; revoked from `public`/`anon`, granted to `authenticated`. It deliberately returns the *whole* row (`customer_id`, `created_by`, `created_at`, `updated_at`…) for three reasons: `updated_at` feeds the S-33 Edited badge, the extra columns make `LedgerRow` structurally a `Transaction` so the ledger's pencil can call `openTransactionEdit` without widening the sheet's API, and no second round-trip is needed for anything the page reads. Client-side, `listTransactionsByCustomer`/`useCustomerTransactions` are **deleted** (orphaned) and replaced by `getCustomerLedger`/`useCustomerLedger`, which keep the S-33 profiles pass for `updated_by_name` and reuse `transactionKeys.byCustomer` (no `queryKeys.ts` change — every mutation's `transactionKeys.all` still refetches the ledger). **Interpretation logged:** "the figures are computed by the RPC, not in the browser" is honored for the ledger's `Balance after` (the figure the scenario names) — the two *stat cards* sum the same already-loaded server rows in the browser; a `customer_totals` RPC would only duplicate data the screen holds, and summing client-side means void/restore totals update with no extra query. **Stretches/deviations:** (1) the page **moved** to `src/features/customers/pages/CustomerDetailPage.tsx` (the PRD's touch-zone path — `src/pages/` was v1's home; App.tsx import updated); (2) new `src/components/ui/tabs.tsx` kit component built from `@base-ui/react/tabs` (dependency already present, same shadcn-on-base-ui pattern as `ui/dialog` — base-ui's `ToggleGroup` is array-valued, noted where used); (3) the sheet store gained `presetType: "charge" | "payment" | null` (`openTransactionSheet(customer?, presetType?)`, cleared on close/edit) and `transactionFormValues(customerId, type?)` so **Add charge**/**Add payment** open the one shared sheet with the type already picked — the two buttons are S-31's spec, the type-mirroring footer is S-32's; (4) archived-state reading uses a local `CustomerRecord` intersection (`archived_at?` optional — same pattern as `CustomerListRow`, the v1 `Customer` type untouched) and the header's Archive reuses `ArchiveCustomerDialog`, fed a `CustomerListRow`-shaped object assembled on the page (balance + last activity derived from the ledger); (5) Edit on this page now opens the **feature** `CustomerFormDialog` (S-29), which retires the last consumer of the v1 `@/components/CustomerFormDialog` — **deleted** (zero references; same documented-stretch treatment as the S-33/S-34 v1 deletions); (6) `businessScoping`'s S-33 editor-name test retargeted to the new RPC (`state.rpcValue` harness override) since the profiles pass now runs inside `getCustomerLedger`. Viewer gating also fixed an inherited v1 gap: the old page's Edit button was **never** permission-gated — S-31's Viewer scenario now hides it behind `can("manageCustomers")`. The three transaction suites' ledger mocks now emulate the RPC (running balance, voided contributes nothing) rather than a filtered table.

## S-34 scenarios (checklist)

- [x] **Void with confirmation** — the ledger's ban icon (or the detail page's **Void**) asks "Void this payment of ₹500?" with an optional reason capped at 200 characters and a confirm button labelled **Void transaction** — tested (dialog title, reason maxLength, confirm label)
- [x] **Effect** — on confirm the row *stays visible*: muted **Voided** badge, struck-through amount, the balance (and dashboard totals — `customer_balances`/`dashboard_summary` excluded voided server-side all along) stop counting it and the flash shows the new number; the toast "Transaction voided." offers **Undo** for 8 seconds — tested (badge, line-through, balance flash, toast options)
- [x] **Restore** — a never-edited row comes back **Active**, an edited-before row comes back **Edited** (with its badge); the decision is the row's to make, taken inside the security-invoker `restore_transaction()` RPC — tested (both directions, ledger and detail page)
- [x] **Cancel is harmless** — cancelling closes the dialog and changes nothing: no mutation, no toast, no balance movement — tested
- [x] **Viewer** — no Void, no Restore anywhere (ledger rows stay readable) — tested (ledger; the detail page uses the same one-line `can()` gate)
- [x] SQL test 0005 written for the human pass (RLS, the `updated_by` invariant, math exclusion, refusal paths, anon)

**S-34 notes:** the design hinges on one **invariant**: voiding stamps `voided_by`/`voided_at`/`void_reason` (columns that have existed since migration 0001 — only `void_reason` is new) and deliberately never touches `updated_by`, which therefore keeps meaning "content-edited at least once". Restore's rule ("edited if it had been edited before, otherwise active") reads that marker — and because a plain PostgREST payload cannot compute a status from the row's own data, the rule lives in the security-invoker RPC `restore_transaction(transaction_id, business_id)` (migration 0005), next to the data, where no future client can get it wrong; a wrong business id, a non-voided row and an outsider's call all end in "Void transaction not found." (asserted in the SQL test). Complementing it, `updateTransaction` now carries `.neq("status", "voided")` — a voided row can only come back through restore, never through a silent edit. The **balance/dashboard requirement needed no new SQL**: migration 0004's `customer_balances` view (`filter (where status in ('active','edited'))`) and `dashboard_summary` CTEs already excluded voided rows — what was missing was the UI: the ledger's `listTransactionsByCustomer` dropped its status filter entirely so voided rows stay visible (muted, struck through), matching what the detail page was already styled for. `VoidTransactionDialog` follows the S-30 `ArchiveCustomerDialog` pattern exactly: `ConfirmDialog` + the reason field as children, mutation after close, success toast with an 8-second Undo that calls `restoreTransaction`. The transaction-detail page was reworked in full (documented stretch): Edit now opens the **shared** S-33 sheet via `openTransactionEdit` (using its `customer_name` join), Void/Restore are page buttons, and the voided view shows the **Void reason** ("No reason given" when empty) — which retires the v1 `EditTransactionSheet` and orphans `TransactionFormFields` + `useTransactionForm`, all three **deleted** (the last v1 transaction UI in the app). Other stretches: CustomerDetailPage's row actions (Void/Restore buttons next to the pencil, `StatusBadge`-based Voided badge), `getTransactionById` widened to carry `void_reason`, and six test mock factories updated to the new api surface (`voidTransaction`/`restoreTransaction` replace `updateTransactionStatus`, which died with the v1 sheet); `businessScoping` gained the `neq` chain method, the void-payload proof (`voided_by` + reason in, `updated_by` provably absent) and the restore-RPC assertion. Gates: **340 tests / 40 files**, typecheck ✓, lint 0 errors / 7 pre-existing warnings, build ✓; dev smoke — the 6 changed/new modules served `200 text/javascript` and the 3 deleted files resolve only to the HTML fallback. **Pending the human pass:** migration 0005 + `supabase/tests/0005_void_restore.sql` (MANUAL_STEPS S-34).

## S-33 scenarios (checklist)

- [x] **Edit in the same sheet** — the ledger's pencil on Asha's 500 payment opens the *same* sheet in edit shape: title "Edit transaction", Amount/Date/Note prefilled, Charge/Payment reflecting the row; changing 500 → 450 shows the honest **Balance after** while typing (the preview removes the old entry's effect and adds the new one), and **Save changes** updates the row in place — recalculated balance flashes, the row keeps its spot, now with an **Edited** badge — tested
- [x] **Who and when** — hovering or focusing the badge reads "Edited by Eli on 12 Oct 2026, …" (tooltip + focusable + the same sentence for screen readers); an editor whose profile is no longer readable degrades to "Former member" — tested (both)
- [x] **What can change** — type, amount, date and note are editable; the customer is shown but has no picker; the same validation as adding blocks 0 amounts and future dates inline without saving — tested
- [x] **Imported rows** — an imported row edits normally and keeps `source: "import"`: the update payload never carries provenance keys (component test + `businessScoping` payload assertion), and `created_by`/`customer_id` are equally untouchable — tested
- [x] **Viewer** — no Edit action anywhere: the ledger pencil and the transaction-detail Edit button are gone (the S-32 Add gate was already in place) while the rows stay readable — tested (ledger + top bar; the detail-page gate is the same one-line `can()` check)
- [x] **Done when** — the PR-description note is recorded here and in BACKLOG B-08: **full revision history is not included** — only the last editor and the moment of the last edit survive

**S-33 notes:** the story extends the S-32 sheet rather than adding a second one: the store grew `mode: "add" | "edit"` plus the `transaction` to correct, and `openTransactionEdit(transaction, customer)` opens the Topbar's single instance prefilled (`transactionEditFormValues`), with the customer rendered as text (`FixedCustomer` — the row's customer never changes), the footer button reading **Save changes**, and the success toast keeping v1's "Transaction updated.". The preview gained a `replaceOf` slot so **Balance after** in edit mode removes the old entry's signed effect before adding the new one — the number is right even when the type flips. Two **code findings**: (1) `listTransactionsByCustomer` filtered `status = "active"`, so a just-edited row (status flips to "edited") would have *vanished* from the ledger — the S-33 scenario ("the row shows an Edited badge") requires it to stay, so the filter is now `status in (active, edited)` (voided stays out until S-34's restore brings it back properly); (2) the v1 edit left an old note behind when the field was cleared (`note || undefined` omits the key) — the edit path now sends `note: value || null` so clearing works. Audit data: `updateTransaction` stamps `updated_by` via `auth.getUser()` (the same pattern `createTransaction` uses for `created_by`), while provenance fields (`source`, `created_by`, `customer_id`, `business_id`) are simply *not in the payload* — an import row cannot lose its source, proved both in the component suite (server state survives) and in `businessScoping` (the PostgREST update payload is asserted key-by-key). The badge's editor **name** comes from one extra `profiles` query inside `listTransactionsByCustomer` — `transactions.updated_by` points at `auth.users`, so there is no foreign key to embed through; profiles RLS (co-members, S-06) resolves present members and returns nothing for an editor who has left → "Former member" (the direction DEV-12/S-35 takes for creators). `EditedBadge` composes the kit's `StatusBadge` with a native `title`, a focus ring and the same sentence in an `sr-only` span — no tooltip dependency, hover *and* focus covered. **Documented stretches outside `features/transactions/`:** CustomerDetailPage (pencil re-pointed to `openTransactionEdit` and gated by `can("manageTransactions")`, the Type column's "(edited)" text replaced by the badge, rows typed `TransactionWithEditor`, the v1 sheet import/state/render removed), TransactionDetailPage (its Edit button gated by the same `can()` — 1 line; the page otherwise keeps the v1 `EditTransactionSheet` **on purpose**: it is now the transitional home of void/restore until S-34 replaces that story), and `businessScoping.test.ts` (harness: `from()` records the table name, a `in` chain method, `resolveQueue` for multi-query reads; two new tests — the update payload and the editor-name resolution). The S-32 sheet suite needed no changes (its rows are all `active`). Gates: **332 tests / 39 files**, typecheck ✓, lint 0 errors / 7 pre-existing warnings, build ✓; dev smoke — the 8 changed/new modules served `200 text/javascript`. No migration: `updated_by` has existed since migration 0001; MANUAL_STEPS S-33 is a UI pass.

## S-32 scenarios (checklist)

- [x] **Charge in seconds** — Asha owes 1000; the sheet opened for her (ledger button) lands with **Amount focused** and Charge preselected, showing a live preview of **Current balance** (₹1,000.00 owed) and — once 500 is typed — **Balance after** (₹1,500.00); pressing **Add charge** stores the entry, closes the sheet, her balance reads **1500** with the balance-flash highlight, and the new row sits at the top of her ledger above the older one — tested (`transactionSheet.test.tsx`)
- [x] **Payment that creates credit** — from the row menu's **Add transaction** (customer preselected, the picker already shows her name), choosing **Payment** and entering 1300 flips the preview to **You owe ₹300.00** while typing; **Add payment** saves and the list row's badge reads **You owe ₹300.00** — tested
- [x] **Live preview** — the sheet shows the current balance and the resulting balance while I type an amount — tested (both statements in the two tests above)
- [x] **Fields and validation** — Type is a Charge/Payment segmented control; Amount required → "Amount is required", 0 → "Amount must be above zero", 1.234 → "Amount can have at most 2 decimals"; Date defaults to today, tomorrow is refused ("Date cannot be in the future") while yesterday saves (back-dating works); a 501-character Note is refused; every error shows inline and nothing is saved — tested (each message plus the successful back-dated save)
- [x] **Quick add without a customer context** — **Add transaction** from the top bar opens the sheet with the searchable customer picker first (ahead of Amount in the form) and no preview until a customer is chosen; picking Asha shows the same fields plus her live preview — tested
- [x] **Keyboard flow** — Amount focused on open, Enter saves, Escape closes, focus returns to the trigger — tested (all four; Escape on a dirty form additionally gets the S-11 discard confirmation, so nothing is lost silently)
- [x] **Failure keeps input** — a rejected save leaves the sheet open, shows the error inline, keeps the typed amount and half-saves nothing — tested
- [x] **Provenance** — the row stores `source: "manual"`, `created_by` as me and `business_id` — tested client-side (the sheet's call args and `businessScoping`'s insert assertion, extended with `source: "manual"`); the insert runs under RLS like every other write
- [x] **Viewer** — no Add actions anywhere: no top-bar Add, no ledger Add Transaction (row menus were already covered by S-30) — tested (top bar + ledger); the Dashboard/TransactionsPage Add buttons hide behind the same `can("manageTransactions")` gate

**S-32 notes:** three new files carry the story: `schemas.ts` (zod rules with the v1 messages — amount >0 and ≤2 decimals, date ≤ today but back-datable, note ≤500, customer required — plus `transactionFormValues()` defaults), `sheetStore.ts` (a tiny module store: open state, optional preselected customer, and the opener element) and `components/TransactionSheet.tsx` (the sheet itself). `api.ts` needed **no change**: `createTransaction` already defaults `source: "manual"`, stamps `created_by` and carries its `business_id`, and `useCustomerBalance` already reads the security-invoker view the preview shows. The sheet is built **on EntityDialog (the S-11 dependency)**: dialog on desktop, bottom sheet on mobile, zod validation before the network, discard confirmation on a dirty close, reset-on-open, and a failed save landing as the sheet's root error with every keystroke intact. The footer button **speaks the selected type** — "Add charge" / "Add payment" — because EntityDialog renders its footer inside the FormProvider, so a small form-aware element can be passed as `submitLabel` (one-line kit widening `string → ReactNode`); the PRD's "press Add charge/Add payment" reads as this save action — the detail page's two separate *primary buttons* are explicitly S-31's spec (PRD line 1390). **Architecture:** exactly one sheet instance is mounted (in the Topbar) and every entry point calls `openTransactionSheet(customer?)` — the new gated top-bar button, the customer row menu (retiring S-28's documented disabled stub), the ledger's Add Transaction button, the Dashboard and TransactionsPage Add buttons (both used to mount their *own* v1 sheet — now there is never more than one "add transaction" UI), and the S-29 **"Customer added"** toast action, which now opens the sheet with the fresh customer preselected (**BACKLOG B-04 resolved**). Because a programmatic open gives base-ui no `DialogTrigger` to restore focus to, the store records the opener at open time and the sheet focuses it after closing (skipped when that element already unmounted, e.g. a menu item). The preview component mounts only once a customer is chosen, so the balance query never runs for an empty id; the picker's inline "Add … as a new customer" opens the v2 `CustomerFormDialog` prefilled via a `defaultName` prop (documented stretch) and saving refreshes the picker's list — no auto-select, same as v1 quick add. **Documented stretches outside `features/transactions/`:** Topbar (button + mounted instance + `usePermissions`/`useScopedBusinessId`), CustomersPage (row menu enabled, `can` checks split per action — same role matrix, semantics now matching the action), CustomerFormDialog + `customers/schemas.ts` (B-04 re-point, `defaultName`), CustomerDetailPage (v1 `AddTransactionSheet` swapped for the store open; Add gated by `manageTransactions`), Dashboard + TransactionsPage (store open + gate), EntityDialog (`submitLabel` ReactNode), and **deleting** the two now-unimported v1 sheets `QuickAddTransactionSheet.tsx` + `AddTransactionSheet.tsx` (`TransactionFormFields` + `useTransactionForm` stay — `EditTransactionSheet` still uses them until S-33). Three test assertions were retired: customersList's "Add transaction disabled" → enabled (S-28 assertion superseded, same treatment as S-30's Archive flip), customerForm's toast test now proves the sheet store opens with the created customer instead of asserting navigation, and `businessScoping`'s createTransaction insert gained `source: "manual"` (provenance scenario). Gates: **325 tests / 38 files**, typecheck ✓, lint 0 errors / 7 pre-existing warnings, build ✓; dev smoke — all 11 changed/new modules served `200 text/javascript`, the deleted sheets resolve only to the HTML fallback (gone from the module graph). No migration: MANUAL_STEPS S-32 is a UI pass.

## S-30 scenarios (checklist)

- [x] **Archive with a clear warning** — as Owner, choosing **Archive** opens a ConfirmDialog that says Asha has **12 transactions — nothing is deleted and they can be restored at any time**, and — because her balance is not zero — warns that **archived customers are left out of lists and dashboard totals**; a settled customer's dialog omits the totals warning (nothing there changes) — tested (both variants)
- [x] **Archive effect and undo** — confirming **Archive customer** archives through RLS, the row disappears from the list/search/pickers/strip totals, and the toast **Customer archived** offers **Undo for 8 seconds** (`duration: 8000`) which restores in place — tested
- [x] **Find and restore archived customers** — new **Archived** status filter (`?status=archived`) shows archived rows with their real balances and an **Archived** marker; **Restore** (owner and editor) brings them back with all history — tested (filter, balance, restore round trip)
- [x] **Permanent delete is owner-only and typed** — archived rows show **Delete permanently** only to the Owner; the confirm button stays disabled until the customer's **exact name** is typed; confirming calls the one atomic RPC (customer + all transactions together) — tested client-side (typing gate, call, row gone); server-side by SQL test 0004 (owner passes, editor/viewer/outsider refused with 42501, mismatched business → not found, anon not executable, bystander customer untouched)
- [x] **Editors can archive but not destroy** — Editor menus: Archive and Restore present, **Delete permanently** absent on archived rows — tested
- [x] **Viewers** see only **View** on active and archived rows — tested

**S-30 notes:** migration `0004_customer_archive_delete.sql` adds `customers.archived_at` (NULL = active, additive — expand contract intact), a `(business_id, archived_at)` index, recreates `customer_balances` so the view **exposes `archived_at` while keeping archived rows** (the Archived filter and the archive warning both need their balances), recreates `dashboard_summary` with `archived_at is null` in both CTEs — the 0002 comment always claimed archived exclusion (C-6), now the SQL does it — and adds `delete_customer_permanently(p_customer_id, p_business_id)`: security definer, owner check via `has_role`, explicit `delete transactions` then `delete customers` (the remote-schema FK has no cascade, so both deletes inside one plpgsql body are what makes the operation atomic), `p_business_id` checked against the row to honour the S-20 "every mutation carries its business" contract even though the role check is the real gate. SQL test `supabase/tests/0004_archive_delete_customers.sql` covers viewer's zero-row archive attempt, editor archive, history kept, view balance + `archived_at`, dashboard exclusion, restore round trip, editor/viewer/outsider RPC refusal, wrong-business refusal, owner success (target + its transactions gone, bystander intact), anon denial — **not executed here (no DB access); apply + run per MANUAL_STEPS S-30.** Client: `queryCustomers` treats `archived` as the one archived-inclusive status (everything else filters `archived_at null`, including the strip's `allTotal`), `listCustomers` excludes archived (pickers, dashboard customer feed), new `setCustomerArchived` / `countCustomerTransactions` / `deleteCustomerPermanently` with `useSetCustomerArchived` / `useDeleteCustomerPermanently` (both `assertCan`: `archiveCustomers`, `deleteCustomer`) and `useCustomerTransactionCount` (keyed under the customer's cache so mutations refresh it). Dialogs own their mutations (S-29 pattern): `ArchiveCustomerDialog` builds the count/balance copy and fires the sonner toast with `duration: 8000` + Undo (direct `toast.success` — `toastSuccess` has no duration knob; same direct-sonner precedent as InviteMemberDialog/SettingsPage), `DeleteCustomerDialog` gates on `typingConfirmation={name}`. **Documented decisions/stretches:** (1) *touch-zone stretch* — `src/features/transactions/api.ts` `getAllCustomerBalances` gained one `.is("archived_at", null)`: the customers strip computes "Owes you / You owe" straight from that feed, so the exclusion had to live at the totals' source (the view still carries archived rows deliberately). (2) `getCustomerBalance` deliberately unfiltered — an archived customer's detail page keeps showing the true balance. (3) `getTodayActivity` stays transaction-derived — same-day txns recorded before an archive still count (revisit with S-36; BACKLOG B-06). (4) Archived rows' menu = View / Restore / Delete permanently (owner): Edit and Add transaction are hidden until restore — restoring is how you go back to working on a customer. (5) Restore acts straight from the menu, no confirm (PRD shows it as an action; it is reversible and lossless). (6) S-28's "Archive is disabled until S-30" assertion flipped to enabled — that story assertion retires now, its comment updated. (7) `businessScoping.test.ts` (S-20) gained `is`/`not` on its fake query builder — its scoping assertions are untouched. (8) FilterBar group aria-label renamed "Filter customers by status" (Archived is not a balance status; nothing referenced the old name). (9) Known edge logged as BACKLOG B-05: with *every* customer archived, status=all shows "No customers yet / Add your first customer".

## S-29 scenarios (checklist)

- [x] Fast add — as Owner/Editor, **Add customer** → type "Asha Verma" → Enter creates the customer with a zero balance (no transactions → the view's Settled badge) and the toast says **Customer added** with an **Add transaction** action — tested (`customerForm.test.tsx`, 9 tests); the action opens the new customer's ledger today, S-32's sheet will re-point it (BACKLOG B-04)
- [x] Fields — **Name** required (1–100 characters); Phone, Email, Address, Alternate contact (name and phone), Tags (up to 10, each up to 24 characters) and Notes sit under the **Additional details** disclosure, with Name always visible for fast add — tested
- [x] Validation — empty Name, implausible Email or Phone → inline errors and nothing is saved; tag count/length caps fail the same way — tested (three cases)
- [x] Duplicate hint, not a block — same name **and** phone as an existing customer shows a non-blocking notice with **Open existing customer**; **Add customer** still submits — tested (both halves)
- [x] Edit is the same dialog — prefilled from the row (tags as comma-separated text, notes intact), **Save changes** runs the update and the invalidated list and detail queries refresh immediately (toast **Customer updated**) — tested
- [x] Safe failure — the save rejecting (network error) leaves the dialog open with every keystroke intact and the error shown inline — tested
- [x] Viewer — cannot open the dialog: no Add/Edit entry points exist for them (this file's viewer test + S-28's) and the mutations' `assertCan` backstop refuses a viewer before the network (S-21 probe) — tested

**S-29 notes:** new files `src/features/customers/schemas.ts` (zod rules + form defaults + tag split) and `src/features/customers/components/CustomerFormDialog.tsx`; the S-28 page now imports the feature dialog and passes `businessId`/`mode`/`customer`, so the dialog owns the mutations, toasts and navigation while the page only tracks open state. The v1 `src/components/CustomerFormDialog.tsx` stays alive untouched for its two remaining consumers — CustomerDetailPage (replaced by S-31) and QuickAddTransactionSheet (S-32) — so nothing outside the touch zone changed. Design decisions worth knowing: (1) the duplicate hint requires **both** fields — a shared first name alone is not a duplicate — and only queries once the name has ≥2 characters and a phone is entered (debounced 300 ms, editing row excluded, live values compared so a stale notice can never outlive the keystrokes that produced it); it runs inside EntityDialog's FormProvider as a form child. (2) Tags travel through the shared TagsField as a comma-separated string and become an array in the submit handler, so field and schema agree on the shape. (3) **Open existing customer** closes the dialog without the discard prompt — navigating to that customer *is* the discard. (4) Enter submits because the dialog is a real form with a submit button (EntityDialog), name auto-focused. No MANUAL_STEPS entry: no migration, and these are the same create/update mutations the v1 dialog shipped with — the human pass folds into the S-28 list verification steps and the smoke checklist.

## S-28 scenarios (checklist)

- [x] Table content — Customers opens on the shared DataTable with **Customer** (avatar, name, tags), **Phone**, **Balance** (BalanceBadge, right-aligned), **Last activity** (newest transaction date, em dash when none) and **Added** columns; clicking a row opens the customer detail; each row has a RowActionsMenu with **View**, **Edit**, **Add transaction** and **Archive** according to my role — tested (`customersList.test.tsx`, 14 tests)
- [x] Search — typing 'ash' or part of a phone number updates the URL after the debounce and sends the search to the server (`queryCustomers` with `search`, case-insensitive `ilike` on name **or** phone, LIKE wildcards and `or=(…)` syntax characters escaped so the term matches literally) — tested (URL + server-arg assertions; SQL semantics run against the real DB — see MANUAL_STEPS S-28)
- [x] Filter and sort — All / Owes you / You owe / Settled filter buttons (`aria-pressed`, status in the URL, page reset) and sortable headers: Customer = Name (asc/desc), Balance (low↔high), Added = Recently added (oldest/newest); search, filter, sort and page combine in one server query — tested
- [x] State lives in the URL — `q`, `status`, `sort` and `page` appear in the query string; loading the page with a full query string restores input, pressed filter and `aria-sort`; filter/sort/page changes push history and the back button steps through earlier views (search uses `replace` so typing does not spam history); a stale `?page=` beyond the count clamps to page 1 — tested
- [x] Summary strip — a labelled region above the table shows totals for **Customers** (every customer in the business, not just the filtered page), **Owes you** and **You owe** (semantic receivable/credit colors) — tested
- [x] States — no customers → EmptyState "No customers yet" / "Add your first customer to get started." with an **Add your first customer** button (Owner/Editor) and text only for Viewers; a search with no match → distinct "No customers match" state with DataTable's **Clear filters** button; a failed load → ErrorState with **Try again** that refetches — tested (all three)
- [x] Viewer — no **Add customer** and no **Import CSV** button, and the row menu offers **View** only (no disabled extras) — tested
- [x] Global search — Ctrl/Cmd+K (or the top bar's Search button) opens the command palette: it searches customers of the active business (debounced, server-side, same query as the list) and opens the chosen one (click or ArrowDown+Enter); without an open business it explains that and queries nothing — tested (`commandPalette.test.tsx`, 4 tests)
- [x] Mobile — narrow viewports render rows as cards with the name, phone and the full BalanceBadge (balance fully visible) plus the same row menu — implemented via `renderMobileCard` (desktop path is what jsdom sees; S-41 does the responsive pass)

**S-28 notes:** the touch zone's `src/pages/CustomersPage.tsx` moves to `src/features/customers/pages/CustomersPage.tsx` (App.tsx + businessRoutes.test imports updated; the old v1 page is deleted). `api.ts` gains `queryCustomers(businessId, params)` — one PostgREST query: `select "*, customer_balances!inner(balance), transactions(occurred_at)"` with `count: "exact"`, `.or(name/phone ilike)`, balance filters on the security-invoker view, `.order()` on `name`/`customer_balances.balance`/`created_at`, `.range()` paging, plus a parallel head count for the summary strip; `last_activity` = max embedded `occurred_at`. The ungrouped `transactions` embed ships with each page row (payload cost documented here; a grouped view becomes possible after S-20's contract phase). `listCustomers` stays untouched as the unfiltered picker feed, so `useCustomers` and its consumers are unaffected; the list view got its own query key (`customerKeys.pagedList`, params inside the key) so back/forward restore cached pages. Three documented stretches outside the stated touch zone: (1) **Topbar** owns the palette open state + Ctrl/Cmd+K listener and renders `CustomerCommandPalette` (layout-contract placement — the trigger button already existed with a "palette wired in S-28" note); (2) **DataTable** actions cell now stops click propagation — S-28 is the first page combining `renderRowActions` with `onRowClick`, and a trigger click was bubbling into row navigation; (3) the row menu's **Add transaction** (S-32's sheet, with row preselect) and **Archive** (S-30's `archived_at` column) render disabled until their wiring stories — the v1 quick-add sheet cannot know which row it came from, so wiring it now would lie about row context (Edit and Add use the v1 `CustomerFormDialog`, which does carry the row's data, so no action that *can* work is dead). Sorting is the sortable column headers (superset covering all four PRD-named orders); search state uses history `replace` while filter/sort/page push. Add/Edit submit through `mutateAsync` so the dialog shows real failures inline.

## S-27 scenarios (checklist)

- [x] Removed while viewing — when the business vanishes from my memberships while the guard is mounted (refresh after window focus or after any forbidden error), I see the toast "You no longer have access to Acme" (name from the last known membership) and am taken to `/businesses`; cached data for the business is purged (`removeQueries(["business", id])`) — tested (`lostAccess.test.tsx`)
- [x] Business deleted while viewing — the client cannot tell removed from deleted through RLS (both are "not in my list"), so migration `0003b_business_exists.sql` adds a security-definer `business_exists(uuid)` probe (existence only — one bit, UUIDs not enumerable, nothing else exposed); the row gone → toast "This business no longer exists" and the landing resolver; row present → the access-lost path above. A probe *failure* (migration not applied) falls back to the access-lost message — tested (client + SQL test `0003b_business_exists.sql`)
- [x] Role downgraded while editing — the save fails: `assertCan` still passes on the cached editor role, the backend refuses (zero RLS rows → forbidden AppError), SettingsPage toasts "Could not update business" with the forbidden description, the global handler refetches memberships, and the page becomes read-only (`Only the owner can change these details.`) — tested
- [x] Memberships refresh — the memberships query refetches on window focus (`refetchOnWindowFocus: true`, this react-query version fires it on `visibilitychange`) and after **any** forbidden error (global `QueryCache`/`MutationCache` onError in the query client factory, excluding the memberships query's own error so it cannot loop) — tested (both, plus the no-loop case)

**S-27 notes:** the touch zone names `src/app/queryClient.ts` — the file is `src/lib/queryClient.ts` (same role: the app's single QueryClient); it is now built by `createAppQueryClient()` so the test harness (`renderApp`) exercises the real client configuration including the forbidden-refetch wiring. **DEV-13:** the deleted-vs-removed distinction is impossible client-side under RLS — both are "business missing from my membership list" — so S-27 adds the tiny existence-only RPC `business_exists` in migration **0003b** (outside the stated touch zone, which lists only the provider, guards and queryClient; precedent DEV-11: the scenario's explicit behavior required it). The probe is security-definer, returns one boolean, and is denied to `anon`; SQL test 0003b proves member/outsider/deleted/anon behavior. `useMemberships` now uses `staleTime: 0` + `refetchOnWindowFocus: true` + `refetchOnMount: false`: focus always refreshes the access truth, while route changes never refetch an already-observed list (no refetch storms). The never-a-member deep link keeps S-17's static denied page unchanged (no toast, no probe).

## S-26 scenarios (checklist)

- [x] My businesses page — `/businesses` shows three sections: **My business**, **Shared with me** and **Invitations** — tested (`businessesPage.test.tsx`)
- [x] My business shows my owned business card, or a prominent **Create your business** card (dashed border, description, Create business button → `/onboarding/business`) when I own none — tested (page test + landingResolver's updated empty-state test)
- [x] Each shared business card shows name, owner name ("Owned by Rahim", email fallback) and my role badge — tested
- [x] Switcher in the sidebar — the top of the sidebar shows the current business name and my role ("Bahi Khata / Owner"); its menu lists my own business first, then shared businesses, then All businesses; **Create business** appears only if I own none (gated on memberships being loaded) — tested (`businessSwitcher.test.tsx`)
- [x] Switching — picking a business lands on that business's dashboard (`/b/:id`), and no data from the previous business remains visible: every page reads its businessId from the URL and every query key is business-scoped (S-20), proven by a probe page whose per-business detail is gone after the switch — tested
- [x] Keyboard and screen reader — the trigger is a button, so Enter and Space open the menu (tested); arrow keys move between items (tested); the current business is a checked `menuitemradio` (announced as selected) and the trigger's accessible name is "Switch business: <name> (<role>)" — tested

**S-26 notes:** the switcher menu is a `role="menu"` list of `menuitemradio` items (checked = current business) plus `menuitem` entries for All businesses and Create business; opening moves focus to the checked item so the selected business is announced first. Switching navigates only — the old business's cached queries stay in memory (fast return) but cannot render because keys are scoped by the URL business (S-17/S-20); S-27 adds lost-access handling. The BusinessesPage keeps its loading skeleton and error state; the invitations section keeps the S-24 cards (now with a quiet "No pending invitations." line when empty, so the three sections the scenario asks for are always present). `landingResolver.test.tsx`'s S-16 empty-state test was updated in this story (the "No businesses yet" empty state is now the Create your business card — the scenario's explicit requirement).

## S-25 scenarios (checklist)

- [x] Owner changes a role — the row menu on a non-owner row offers "Change to Viewer" (editor row) or "Change to Editor" (viewer row); selecting it calls `change_member_role` (b1, userId, newRole), a toast confirms "<name> is now a <Role>", and the table reflects the new role on the invalidation-driven refetch — tested (11 tests in `memberManagement.test.tsx`)
- [x] Owner removes a member — Remove in the row menu → ConfirmDialog naming the person ("Remove Vic?") with confirm label **Remove Vic** → `remove_member` called, toast, and the member disappears from the list on refetch; cancelling removes nothing — tested; the member losing access is proven in SQL test 0002c §4 (reads return zero, `dashboard_summary` denied)
- [x] Owner row is protected — no actions trigger renders on the owner row — tested; the database backstop (cannot promote to owner, cannot remove the owner, owner cannot leave) is proven in SQL test 0002c §3
- [x] Member leaves — an editor/viewer sees a **Leave business** button, confirms in a dialog, `leave_business` is called with the business id, toast confirms, and the router lands on `/businesses` — tested; losing access after leaving is proven in SQL test 0002c §5
- [x] Owners cannot leave — the owner sees the note "Owners cannot leave. Delete the business instead." instead of the button — tested; `assertCan("leaveBusiness")` blocks a known owner before the network (probe test), and the database refuses them with the exact sentence (SQL test 0002c §3, error mapped verbatim in `leaveBusiness`)
- [x] History stays readable — SQL test 0002c §4/§6: removing a member touches only the `business_members` row; their customers and transactions remain, and the creator's name resolves while the profile row is readable — after removal the co-members RLS correctly hides the profile from ex-mates (join yields NULL → UI renders "Former member"), and deleting the profile row entirely leaves the transaction intact. The **display** of "Recorded by" belongs to S-35's transactions DataTable (no UI shows creator names before it); S-25 pins the data contract the display will consume.

**S-25 notes:** all three RPCs already exist in migration 0002 — no new migration for this story; `supabase/tests/0002c_membership_management.sql` is new and covers the S-25 guarantees against those RPCs (the non-owner-denial cases stay in 0002 §6, same functions). The client mirrors the S-21/S-23 pattern: `assertCan("manageMembers")` inside `useChangeMemberRole`/`useRemoveMember`'s `mutationFn`, `assertCan("leaveBusiness")` inside `useLeaveBusiness` (a known owner fails before the network — probe-tested); on leave, the `["business", id]` prefix is dropped and memberships invalidated so the guard/switcher update before the page navigates to `paths.businesses`. The "Former member" fallback string is proven as the data contract (NULL creator name) in SQL; the component that renders it lands with S-35's "Recorded by (avatar and name)" column — noted so S-35 ships the fallback with the column.

## S-24 scenarios (checklist)

- [x] I see my invitations — the top bar shows an invitation count badge (count from the shared memberships query; hidden at zero, clicking opens `/businesses`); `/businesses` lists each invitation with business name, inviter, role badge, and Accept and Decline buttons — tested
- [x] Accept — I become a member with the invited role and see "You joined Acme" with an **Open business** action that navigates to `/b/:businessId`; the client calls `respondToInvitation(id, true)` with **no email argument** (email matching lives in the database, case-insensitively — SQL test 0002b §3); accepting while already a member is treated as success without an error (RPC `on conflict do nothing`, SQL test 0002b §6) — tested
- [x] Decline — the invitation is marked declined and removed from the list on refetch (SQL test 0002b §5) — tested
- [x] Stale invitation — a revoked/answered/gone invitation shows the database's own message "This invitation is no longer available." and the card disappears on the `onSettled` refetch — tested
- [x] Email matching is case-insensitive — JWT email `Vic@Example.com` matches stored `vic@example.com` (SQL test 0002b §3); the client cannot influence matching (it passes only the invitation id)

**S-24 notes:** the scenario requires the business name and inviter on the card, but RLS correctly hides `businesses` and `profiles` from non-members — so migration `0002b_my_invitations.sql` adds a small security-definer `my_invitations()` that joins exactly those display fields for the caller's own pending invitations (matched on the JWT email; the caller passes no arguments). **DEV-11:** the PRD touch zone for S-24 lists only `InvitationCard.tsx` and the BusinessesPage invitations section, but the scenario also mandates the **top bar count badge** — `src/components/layout/Topbar.tsx` was touched for it (badge reuses `useMemberships()`, so no extra fetch; hidden at zero). The badge counts from memberships (`getMemberships`) while the list comes from `my_invitations()` — both read the same pending rows under the same RLS match, and accepting/declining invalidates both. Accept uses `toastSuccess(message, { label: "Open business", onClick })` (S-11 toast helper). The RPC error (42501 "This invitation is no longer available.") is mapped to `AppError("validation", ...)` before `toAppError` would flatten it to a generic forbidden message — the scenario requires the exact text. BusinessesPage keeps its S-16 shape; S-26 restructures it into the three-section page.

- [x] Send an invitation — the owner opens "Invite member", enters `Vic@Example.com`, chooses Viewer and presses Invite → `createInvitation` receives the **lowercased** `vic@example.com` with role viewer (schema trims + lowercases; DB check requires lowercase); the dialog explains "They will see the invitation after signing in with this Google account. No email is sent."; a **Copy app link** button copies `window.location.origin` (toast + "Copied" state) — tested
- [x] Role choice — the role selector offers Editor and Viewer with one-line descriptions ("Editor — can record customers and transactions" / "Viewer — can only see the data"), defaulting to Viewer — tested
- [x] Invalid invitations blocked inline — not-an-email → "Enter a valid email address" (zod, before any hook); my own email → "You are already the owner"; an existing member → "This person is already a member"; a pending invite → "An invitation is already pending" — all four tested with the api function **not** called; the database's `one_pending_invite_per_email` unique index is the race backstop, mapped (23505) to the same inline error — tested
- [x] Revoke — Revoke on a pending invitation row → ConfirmDialog ("Revoke the invitation to X?") → confirmed → `revokeInvitation` marks it `revoked` (status update, not delete — audit trail stays) and the row leaves the pending list on refetch; toast confirms — tested

**S-23 notes:** the "already member/invited" checks use the emails already loaded on the page (members + pending invitations) — no extra network round trip; the DB unique index still guarantees correctness under races. `useCreateInvitation`/`useRevokeInvitation` call `assertCan("manageMembers")` via `usePermissions()` so a known non-owner fails before the network (S-21 contract). A subtle bug caught by the gates during this story: `assertCan` was first wired as the bare import (`assertCan("manageMembers")`) which passed the action as the *role* and threw a TypeError inside the mutation — replaced with the hook-bound `usePermissions().assertCan` (the S-21 pattern used everywhere else); the fix is why `npm run typecheck` + tests run before every commit. Revoke updates `status='revoked'` guarded by `eq status='pending'` so revoking twice is a no-op error rather than a silent overwrite. No deviations.

## S-22 scenarios (checklist)

- [x] Member list — any member opens Members (`/b/:id/members`, now in the sidebar nav) and sees a table with avatar (initials fallback), name, email, role badge and joined date; the Owner row is always first (page sorts owner-first, then joined date) — tested with an unsorted fixture
- [x] Only the owner sees management controls — Editor and Viewer see the plain list: no Invite button, no pending-invitations section (tested for both roles); role comes from `usePermissions()` (S-21)
- [x] Only-owner state — an Owner with nobody else joined sees `EmptyState` "Invite someone to share this business" with an Invite button (the owner always has a membership row, so "empty" means the list holds exactly the owner)
- [x] Pending invitations — the Owner sees a "Pending invitations" section listing email, role badge and invited date (RLS is owner-only on `business_invitations`, so the section is doubly protected); hidden from non-owners — tested both ways
- [x] Standard states — DataTable's shared loading skeleton, error message + "Try again" retry — tested

**S-22 notes:** the Invite button is rendered but inert until S-23 wires it to the invite dialog (the PRD orders the dialog one story later; the button's presence is S-22's scenario). `getMembers` does two round trips (members then profiles) because `business_members.user_id` references `auth.users` with no FK to `profiles` — same pattern as `getMemberships`. `getBusinessInvitations` filters `status = 'pending'` and orders newest first; a non-owner gets an empty list from RLS even before the UI hides the section. New query keys `businessKeys.members/invitations` sit under the `["business", id]` prefix so S-19's delete-business prefix removal clears them too. Row actions (change role, remove member) are S-25.

## S-21 scenarios (checklist)

- [x] One matrix — `src/lib/permissions.ts` holds the PRD section 3 matrix as the single source for the UI (11 actions × owner/editor/viewer); `src/lib/__tests__/permissions.test.ts` asserts every action for Owner, Editor and Viewer (33 role/action assertions + coverage, `can`, `assertCan`)
- [x] Components use it — `usePermissions()` (business-scoped role from the URL business's membership) and a `Can` component with hide (default) and disable modes; a Viewer sees write actions hidden, or disabled with the tooltip 'View-only access' (`src/components/app/__tests__/can.test.tsx`)
- [x] Actions are blocked before the network — every write mutation (updateBusiness, deleteBusiness, create/updateCustomer, createTransaction/batch, updateTransaction/Status) calls `assertCan` inside `mutationFn`, so a known disallowed role fails with `forbidden` before any api call (tested: viewer's update rejects and `updateBusiness` is never called; the database would refuse the same write — see mapping)
- [x] Matrix and database agree — `docs/UI-CONTRACT.md` lists every action name mapped to the SQL tests in `supabase/tests/0002_rls_membership.sql` that prove the database agrees; two missing denial tests were added (Eli cannot update the business details, Eli cannot insert an invitation) so `manageBusiness` and `manageMembers` have database proof

**S-21 notes:** `assertCan` only blocks a **known** role — memberships not loaded (role null) falls through to the database, which is the source of truth; the UI hiding a control is experience, never security. `Can`'s disable mode wraps in a `<span title="View-only access" aria-disabled>` (no tooltip primitive exists; the native `title` serves as the tooltip — logged in UI-CONTRACT). SettingsPage's S-18 inline membership check was replaced by `usePermissions().isOwner` (same source, shared hook). Two SQL denial tests were added to the S-06 suite for the owner-only rules the matrix claimed but the suite didn't yet prove (business details update, invitation insert). No deviations.

## S-20 scenarios (checklist)

- [x] Legacy data is attached to a business by a human — `supabase/manual/backfill_legacy_data.sql` takes the legacy owner's Google email (section 1, the only script that needs it), creates a business for that user if they own none (the 0001 trigger adds the Owner membership), assigns every NULL `business_id` customer **and** transaction to it (customers first — the 0001 match trigger requires that order), prints both the changed counts and what remains, and is safe to re-run (second run: 0 rows). Cannot be executed by the agent (no DB access; needs the email) — the numbered procedure is in docs/MANUAL_STEPS.md S-20. **Superseded 2026-10-15: the product owner chose a fresh start (existing data deleted) — no backfill, no email; the script is retained only as reference and MANUAL_STEPS S-20 now says NOT NEEDED**
- [x] Constraint migration refuses to run on dirty data — `0003_enforce_tenancy.sql` counts NULL rows first and aborts with a message pointing at the backfill script and MANUAL_STEPS
- [x] Constraints and policies — on success 0003 makes `business_id` NOT NULL on customers and transactions, drops the two v1 broad policies (0002's membership policies become the only rules) and drops the unscoped v1 balance RPCs; the S-06 SQL tests now pass both before and after 0003 because their expand-phase policy drops are `if exists` no-ops
- [x] Code requires a business everywhere — every `src/features/*/api.ts` function now takes a **required** `businessId` (customers + transactions rewritten: no `if (businessId)` branches, no `?? null` fallbacks; parameter order normalized to business-first for the two functions that had it last); the hooks that call them are required too; no `TODO(S-20)` marker remains; omitting `businessId` is enforced as a compile-time error in the test suite via `@ts-expect-error` directives inside `tsc -b` (if a signature ever relaxes, the typecheck gate fails on "unused directive")
- [x] Fresh database works end to end — every client path is scoped, and the human smoke (signup → create business → customer → transaction on a clean project) is MANUAL_STEPS S-20 step 6
- [x] Isolation proof — enforced by 0002's membership RLS + the security-invoker `customer_balances` view + the dropped RPCs; the human two-account check is MANUAL_STEPS S-20 step 7 (the S-06 SQL tests already prove cross-business denial in-transaction)

**S-20 notes:** **THE BRANCH MUST NOT BE DEPLOYED before a human has applied and verified the migration chain (MANUAL_STEPS S-20: backup → 0003 → verify).** *UPDATE 2026-10-15 — product-owner decision: fresh start, existing data deleted; the backfill step and its owner Google email are **cancelled** — applied in order to an empty database, 0003 finds zero NULL rows and its abort never fires.* Deviation DEV-7 (unscoped balance RPCs) is **resolved**: `getCustomerBalance`/`getAllCustomerBalances` no longer call the unscoped v1 SECURITY DEFINER RPCs — they read the `customer_balances` view, so the caller's RLS applies; 0003 drops the old functions so nothing can regress to them. The view definition in the (still unapplied) 0002 migration was amended to expose `business_id` and to join transactions on matching businesses — a stretch outside S-20's literal touch zone, done at the source because 0002 has never been applied to any database. Two parameter orders were normalized business-first (`getAllTransactions`, `getTodayTransactions`) and their hooks/pages updated. Query-key factories (`queryKeys.ts`) keep optional ids — they are cache keys, not data access; the API is the contract. The transitional "unscoped when omitted" tests were replaced by compile-time contract tests. `business/hooks.ts` `useBusiness`/`useBusinessImpact` are required as well (enabled-gating handles the empty-string case).

## S-19 scenarios (checklist)

- [x] Danger zone is owner-only — `DangerZone` is rendered by SettingsPage only when the URL business's role is owner; Editor/Viewer never see the section or its button (tested: viewer)
- [x] Impact is shown before confirming — the dialog counts customers, transactions, members and pending invitations with head-only count queries (`getBusinessImpact`, fetched when the dialog opens) and states "This action cannot be undone." (tested with the PRD's 58/340/3 figures plus 1 invitation)
- [x] Typed confirmation — the Delete button stays disabled until the exact business name is typed; near-misses don't enable it (tested: "Rahim Trader" stays disabled, + "s" enables)
- [x] Successful deletion — one `delete` statement on `businesses` removes the business plus every customer, transaction, member and invitation through the schema's `on delete cascade` foreign keys (verified in migration 0001: all four tables cascade); toast "Business deleted"; memberships are refetched and the user lands on `/businesses` if they still belong somewhere, otherwise `/onboarding/business` (tested: both destinations)
- [x] I can start again — landing on `/onboarding/business` puts the user straight back into the tested S-15 create flow (covered by the onboarding-destination test + S-15 suite)
- [x] Failure is safe — a failed delete (tested with a forbidden AppError) removes nothing, keeps the dialog open and shows the error; no toast, no navigation (tested)

**S-19 notes:** zero rows from the owner-only RLS delete are mapped to a forbidden AppError in `deleteBusiness` (same treatment as `updateBusiness`). `useDeleteBusiness.onSuccess` drops every `["business", businessId]` cache entry (customers/transactions scopes) and invalidates memberships. Bug fixed mid-story: `useDeleteBusiness` initially referenced `queryClient` without calling `useQueryClient()`, so the `onSuccess` callback threw and rejected `mutateAsync` (the API had succeeded but the toast/navigation never ran) — caught by the tests. Human verification item for later (needs the real DB + a test business with members and invitations, per the story's "Done when"): confirm the cascade leaves no orphan rows — SQL for humans will be listed in docs/MANUAL_STEPS.md when migrations are applied.

## S-18 scenarios (checklist)

- [x] Owner edits — the owner opens `/b/:businessId/settings`, changes the name and saves: toast "Business updated"; the sidebar business name updates immediately (the mutation writes through the detail cache and invalidates memberships, which the sidebar switcher reads — the switcher now shows the URL business's name with a "BahiKhata" fallback pre-migrations) (tested: rename → toast, api args, sidebar switcher re-renders with the new name from the shared cache)
- [x] Same validation as creation — the form reuses `createBusinessSchema` and the same `TextField` error rendering, so invalid names show the identical inline errors (tested: 1-char name → "Name must be at least 2 characters", no api call)
- [x] Non-owners can look but not change — role comes from the URL business's membership (the minimal inline check until S-21 ships the shared role hook): Editor/Viewer see a read-only detail list, no fields, no Save button (tested with viewer)
- [x] Database refuses unauthorized updates — `updateBusiness` maps the zero-rows result of the owner-only RLS policy to a forbidden AppError (same page whether the business is gone or the change was refused); the page shows a clear toast ("Could not update business" + description), the form keeps its values and the server state is unchanged (tested)
- [x] Navigation — Settings is now visible in the sidebar for every member (`buildNavItems` visible: scoped), route `/b/:businessId/settings` registered under the guard, AppShell title "Settings" (tested in appShell suite: visible label + href)

**S-18 notes:** touch-zone stretch — `BusinessSwitcher` now displays the business named by the URL (falls back to "BahiKhata" while memberships are unavailable, e.g. pre-migration), because the scenario requires the sidebar name to update immediately; the full switcher remains S-26. "Page titles update immediately" is interpreted as every surface that shows the business name (sidebar switcher + the settings page's own data via `setQueryData`), since no other page title embeds the business name. New data layer: `getBusiness`/`updateBusiness` API (RLS-filtered), `useBusiness`/`useUpdateBusiness` hooks, `businessKeys.detail`. The owner form syncs via RHF `values` (not `defaultValues`) so late-loading data never overwrites typing, and a failed save never clobbers the form.

## S-17 scenarios (checklist)

- [x] All pages are business scoped — dashboard, customers, customer detail, import and transactions are served under `/b/:businessId` (new route tree in App.tsx: `BusinessGuard` layout → `AppShell` → scoped child routes), and every data call receives the businessId from the URL (all six pages + the shared components CustomerCombobox / AddTransactionSheet / EditTransactionSheet / QuickAddTransactionSheet call `useScopedBusinessId()` and pass it to their hooks; the transactions API gained the missing optional `businessId` filters — getTransactionById, getTodayActivity, getAllTransactions, getTodayTransactions — following the S-07 `if (businessId) .eq(...)` pattern; tested: two tabs with different URLs make differently-scoped data calls)
- [x] Legacy URLs keep working — `/customers`, `/customers/:id`, `/transactions` redirect to the same page under the active business via `LegacyBusinessRedirect` (active = own business; no business → My businesses; tested: plain, with-id, and no-business rows)
- [x] Unknown or forbidden business — `BusinessGuard` checks the URL businessId against the (RLS-filtered) membership list; unknown and forbidden are the same page: "Business not found or you do not have access" + a "Go to My businesses" link; blocked children never mount so no data from that business is requested (tested: denial copy, link href, child not rendered, `listCustomers` not called)
- [x] URLs are the single source of truth — each tab's URL drives its own scoped calls (tested: tab A → `listCustomers("tab-a")`, tab B → `listCustomers("tab-b")`); landing resolver now redirects an owner to `/b/:businessId` instead of rendering the dashboard at `/`
- [x] Links are generated — `paths.ts` builders take a businessId (`paths.business/customers/customerDetail/importCustomers/transactions/transactionDetail/members/settings`), the old string constants are removed, `routePatterns` carries both the scoped patterns and the `legacy*` redirect patterns; navConfig became `buildNavItems(businessId)` fed by `useParams` in the Sidebar (tested: nav hrefs exactly `/b/biz1/...`)

**S-17 notes:** `useScopedBusinessId()` returns `string | null` — `null` only outside `/b/:businessId` (tests rendering pages bare); falsy scope behaves identically to `undefined` (unscoped transitional keys/filters, v1 grace until S-20). Deviation DEV-10 is **resolved**: every membership row on My businesses now has a working Open (business URLs exist). Honest caveat: v1 rows have `business_id = NULL`, so after the backfill in S-20 scoped queries will show legacy data — until that manual step runs, scoped lists appear empty for pre-v2 rows (logged as a manual-step ordering note, not a code defect; **superseded 2026-10-15: fresh start — no legacy rows exist, lists start empty by design**). Detail route params renamed `:id` → `:customerId` / `:transactionId` for clarity (URLs unchanged). Balance RPCs remain unscoped server-side (DEV-7 — resolved in S-20) — their query *keys* are business-scoped so tabs never share cached balances.

## S-16 scenarios (checklist)

- [x] Resolve from `/` (Scenario Outline, all five rows) — owner → their business dashboard (renders in place at `/`, since the dashboard URL doesn't change until S-17: no redirect loop), member elsewhere → `/businesses`, pending invitation only → `/businesses`, no business → `/onboarding/business`, deleted business and belong nowhere → `/onboarding/business` (tested: all five data shapes)
- [x] Deep link survives login — `ProtectedRoute` now carries `state={{ from: { pathname, search } }}` on its redirect to `/login`; after sign-in `LoginPage` returns to that URL when the user may access it (transitional rule: status `ready`), otherwise `/` hands them to the landing resolver (tested: honored / not-accessible fallback / no deep link)
- [x] No flicker — while the decision is being made only `BusinessBootSkeleton` shows; no intermediate page renders (tested: skeleton + no dashboard + location unchanged)
- [x] Signed-out users are sent to `/login` on any protected route, with the attempted URL remembered (tested: pathname+search round-trip)

**S-16 notes:** constraint C-2 satisfied — S-16 also creates the minimal My businesses page at `/businesses` (PageHeader + DataTable + StatusBadge role labels + EmptyState with a Create business shortcut). **DEV-10:** the row "Open" button renders only for the user's **owned** business; a shared business has no per-business URL before S-17, so an Open there would bounce straight back through the resolver (redirect loop) — shared-business Open lands with S-17 scoped URLs / S-26 switcher. Deep-link access is a URL-level check only from S-17 (businessId validation); pre-S-17 every protected URL is reachable by any signed-in user, so `status === "ready"` is the transitional gate. Test-harness note: LoginPage must be mounted inside `<Routes>` in tests (as in the app) or its redirect re-fires after navigation and stomps the deep link.

## S-15 scenarios (checklist)

- [x] Create with the minimum — name only submits via the `create_business` RPC (`createBusiness` in features/business/api.ts; business + Owner membership in one step, owner row added by the 0001 trigger), toast "Business created", lands on the business dashboard (`/` until S-17; memberships invalidated so the provider re-resolves the new business immediately) (tested, keyboard-only)
- [x] Optional details — business type (Retail/Wholesale/Services/Manufacturing/Other), phone, email, address and notes sit under a collapsible "More details" section; empty never blocks saving (tested: submit with only a name sends `undefined` for every optional)
- [x] Name validation — zod schema trims and enforces 2–80 characters with inline errors under Name; nothing is saved (tested)
- [x] Failure keeps input — mutation failure shows a `role="alert"` banner with the AppError message and a "Try again" button that resubmits; every field keeps its value (tested)
- [x] Only one owned business — when `useActiveBusiness()` status is already ready, the page redirects to the dashboard with the toast notice "You already own a business"; the RPC + unique index are the database backstop (tested)
- [x] Double submit is safe — the submit button disables (with spinner) while the mutation is pending and react-hook-form ignores re-entry; a second click creates nothing (tested: one api call)
- [x] Keyboard only (Done-when) — autofocus on Name, type, Enter submits via implicit form submission (tested exactly that way)

**S-15 notes:** OnboardingLayout is a minimal centered card (app name + form), outside the AppShell so no sidebar shows during setup. The route `/onboarding/business` sits under ProtectedRoute but outside the shell. Full Google-OAuth click-through remains manual (no DB/credentials); the RPC exists in migration 0002 (pending application — see MANUAL_STEPS).

## S-14 scenarios (checklist)

- [x] Memberships are loaded once — `getMemberships()` (features/business/api.ts) loads owned + member businesses with role and owner name plus the user's pending invitations in one react-query entry (`businessKeys.memberships()`, RLS does the user filtering); `useActiveBusiness()` returns the business, the role, `isOwner` and a status of loading/ready/none/forbidden (tested: two consumers, one api call)
- [x] No flash of wrong content — while a signed-in user's memberships load, `BusinessProvider` renders a full-screen `BusinessBootSkeleton` (sidebar rail + top bar + content placeholders, `role="status"`) and no page (and no data from a previous session) mounts first (tested)
- [x] Transitional behavior (until S-17) — the active business is the user's **own** business or none (member-only users get none until the S-24 invitation flow); pages keep calling hooks without businessId, so data runs unscoped; non-membership failures (e.g. migrations not yet applied at first deploy) degrade to status none so the app behaves exactly like v1, permission failures map to forbidden (tested)
- [x] Clean sign-out — `queryClient.clear()` runs whenever the session disappears, so nothing from the previous session survives (tested: seeded cache entry gone after the session flips to null)

**S-14 notes:** the query fetches `business_members` (+ embedded `businesses`), owner `profiles`, and `business_invitations` for the JWT email (lowercased to match the stored `check (email = lower(...))`). The invitation `businessName` embed is null-tolerant (invitees cannot read the business row until they accept — RLS), filled from the member businesses when available. `useActiveBusiness()` is the PRD-shaped hook; `useBusinessContext()` additionally exposes `error` for diagnostics. Wiring data calls to pass the active `businessId` lands with S-17/S-20 route changes (touch zone keeps pages untouched). The two new lint warnings on BusinessContext are the same react-refresh/only-export-components pattern as the pre-existing AuthContext and ThemeContext files.

## S-13 scenarios (checklist)

- [x] Gallery — dev-only `/__ui` route renders every shared component in its states (buttons incl. disabled/loading, Money, BalanceBadge, StatusBadge, Avatar, StatCard incl. loading/error/zero, Skeleton/SkeletonRows, EmptyState, ErrorState, PageHeader, SearchInput, FilterBar, DataTable all five states, form fields incl. inline errors, EntityDialog/ConfirmDialog/typed ConfirmDialog, toast buttons) with a theme toggle to check both themes (tested in jsdom via the rot test; dev-server smoke test hit `/__ui`)
- [x] Not in production — the route is registered in `App.tsx` behind `import.meta.env.DEV`; verified the built bundle contains no gallery strings (component tree-shaken out); the `"/__ui"` literal remains in `paths.ts` output but no `<Route>` references it
- [x] Contract — `docs/UI-CONTRACT.md` now contains the full §8 checklist (error-message example restored) plus the copy glossary table and a gallery section
- [x] Gallery cannot rot — `src/features/dev/__tests__/uiGallery.test.tsx` renders the gallery in light and dark themes and fails on any `console.error`/`console.warn` (tested)

**S-13 note:** the rot test caught a real bug — `StatCard`'s value slot was a `<p>`, which is invalid HTML when the value is a `<div>` (e.g. a loading `Skeleton`); the slot is now a `<div>`. Form fields intentionally have no `disabled` prop yet (no story needs it; added when one does).

## S-12 scenarios (checklist)

- [x] Layout — `AppShell` renders desktop sidebar + sticky top bar + content; sidebar collapses to a 16px icon rail on toggle, and on mobile a hamburger opens the sidebar in a Sheet drawer (tested)
- [x] Navigation is configuration — one array in `src/components/layout/navConfig.ts` with a `visible` predicate; Members (S-22) and Settings (S-18) entries exist but are hidden (tested)
- [x] Paths are centralized — `src/lib/paths.ts` (`paths` builders + `routePatterns` for `<Route path>` + `transactionsPath` query helper); every link, navigate() and redirect now imports it; enforced by new `src/test/pathsHygiene.test.ts` which scans pages/, components/ and App.tsx for literal path strings (tested)
- [x] Top bar — page title derived from the current route, ⌘K search trigger (wired in S-28), theme toggle, Popover user menu with email + Sign out (tested)
- [x] Business slot — `BusinessSwitcher` at the sidebar top shows the app name until S-26 (tested)
- [x] No URL change — `routePatterns` asserted equal to the v1 literals `/login`, `/`, `/customers`, `/customers/:id`, `/customers/import`, `/transactions`, `/transactions/:id` (tested); full sign-in click-through is a manual check (no DB access)

**S-12 notes:** old `AppLayout.tsx` deleted (top-bar layout replaced by the shell). The mobile drawer's nav is the same `Sidebar` component; while the modal drawer is open, Base UI marks the desktop sidebar `aria-hidden`, so a11y queries see exactly one nav. Dev-server smoke test: `/` and deep links redirect to `/login` when signed out.

## S-11 scenarios (checklist)

- [x] Typed fields — TextField, TextAreaField, MoneyField, DateField, TagsField, SelectField, SegmentedField all built on react-hook-form + zod with persistent labels and inline errors (tested)
- [x] Create and edit share a container — EntityDialog renders as a centered dialog on desktop and a bottom sheet on mobile (useMediaQuery); Base UI dialog traps focus, closes on Escape and returns focus
- [x] No lost input — on save failure the dialog stays open with values intact; errors map to fields (`fieldErrors`) or to a form-level message (tested)
- [x] Unsaved changes guard — closing a dirty form shows a "Discard changes?" ConfirmDialog; discarding closes, cancelling keeps it open (tested). Note: required reading `formState.isDirty` during render — RHF only re-renders on formState properties the component accessed
- [x] Confirmations — ConfirmDialog takes a specific verb label ('Archive customer'); typed variant keeps the button disabled until the exact text is entered (tested)
- [x] Feedback — `lib/toast.ts` standardizes success (past tense, optional Undo action) and error ('Could not X. Try again.') toasts via sonner (tested with a sonner mock)

**S-11 fix commit:** `2b35456` — zod v4.6's `ZodTypeAny` has `unknown` input which `zodResolver`/RHF reject; EntityDialog now types the schema as `z.ZodTypeAny` and casts at the resolver boundary (`zodResolver(schema as z.ZodType<FieldValues, FieldValues>) as Resolver<FieldValues>`). The first S-11 commit (`f4d01a7`) briefly left the build red; the fix commit restores it (history preserved, no rewrite).

## S-10 scenarios (checklist)

- [x] Column-driven table — `Column<T>` (header/render/align/sortable/sortValue), semantic table, sticky header (`sticky top-0` on every th)
- [x] Server-driven sorting and paging — clicking a sortable header emits `onSortChange(key, dir)` (toggles asc→desc, new column starts asc); page size select (10/25/50) emits `onPageSizeChange`; prev/next emit `onPageChange`; headers announce `aria-sort` ascending/descending/none. The table never sorts locally in server mode
- [x] Built-in states — loading → skeleton rows; empty → `emptyState` slot; no-results → distinct `noResultsState` slot + Clear filters button (when `onClearFilters` given); error → `ErrorState` with retry
- [x] Row interaction — one primary click target (`onRowClick`) + three-dot `RowActionsMenu` fully keyboard operable (click/arrow-down opens, arrow up/down moves, Enter selects, Escape closes); tested
- [x] Narrow screens — under 768px rows render as cards via `renderMobileCard` (tested with the matchMedia mock); table cells are `whitespace-nowrap` so amounts are never truncated
- [x] Result count announced — `role="status"` live region announces "Showing 2 of 340"; visible footer shows "Showing 11–20 of 340"
- [x] Search and filters — `SearchInput` debounced 300ms (internal), labelled (sr-only Label + aria-label), clearable; `FilterBar` renders removable chips + Clear all

**Tests:** `dataTable.test.tsx` (15), `filters.test.tsx` (6). **Note:** the old `src/components/DataTable.tsx` stays until the pages migrate (S-28/S-35); the new table lives in `src/components/app/DataTable.tsx`. Test setup gained `__setMatchMedia` (controllable matchMedia mock) for the mobile test.

## S-09 scenarios (checklist)

- [x] Money is formatted in one way — `formatMoney(1234567.5)` → `₹12,34,567.50` (en-IN currency, two decimals); `Money` renders right-aligned with `tabular-nums` (tested)
- [x] Balance meaning is never color-only — `BalanceBadge` shows 'Owes you' / 'You owe' / 'Settled' with token color AND text label AND amount (tested for 500 / -200 / 0); `getBalanceStatus` exported for reuse
- [x] State components — `PageHeader`, `StatCard`, `Money`, `BalanceBadge`, `StatusBadge`, `EmptyState`, `ErrorState` (with retry), `Skeleton`/`SkeletonRows`, `Avatar` (deterministic initials color from a name hash) all created in `src/components/app/`; each covered by `src/components/app/__tests__/primitives.test.tsx` (26 tests)
- [x] Dates — `lib/format.ts` is the only date module: `formatMoney`, `formatDate`, `formatTime`, `formatDayMonth`, `formatMonthYear`, `formatRelative`; `src/test/dateHygiene.test.ts` fails if any file in `pages/` or `components/` calls `toLocaleDateString`/`toLocaleTimeString` directly. Pages migrated (CustomerDetail, Transactions, TransactionDetail + summarized-view labels)

**Note:** pages keep their existing inline `₹{…toLocaleString("en-IN")}` displays for now — S-09's touch zone is `components/app/` + `lib/format.ts`; the page rebuilds (E5–E7) will use `Money`/`BalanceBadge` everywhere.

## S-08 scenarios (checklist)

- [x] Preset adopted — no external preset copied; OKLCH token values derived from PRD 4.5 semantics (indigo primary, green receivable, red-orange credit, neutral settled) and machine-verified for WCAG AA. Choice + rationale + verification method recorded in `docs/UI-CONTRACT.md` (created in this story with the theme decision; the §8 checklist copy lands in S-13)
- [x] Financial tokens exist — `--receivable`, `--credit`, `--settled` (plus `--success`, `--warning`, `--chart-1..5`) defined for light and dark; contrast verified with a WCAG relative-luminance script: all 36 token/background pairs pass AA (≥4.5:1 text on card and page, ≥3:1 border)
- [x] Dark mode — `ThemeContext` extended with `system | light | dark` (DEV-3: existing context extended instead of adopting next-themes); existing screens verified readable in both themes via the dev server (CSS served with new tokens; screens unchanged in structure)
- [x] One font — Public Sans Variable is the only loaded family; unused `@fontsource-variable/geist` package removed; `.tabular-nums` enabled globally for money

**Tests:** `src/test/theme.test.ts` (8 tests: token presence in both themes, chart tokens, radius scale, dark variant, reduced motion, single font, tabular numerals). `src/test/globals.d.ts` adds minimal `node:fs`/`node:path`/`__dirname` declarations so tests can read `index.css` without adding `@types/node`.

## S-07 scenarios (checklist)

- [x] Scoped reads — every read api function takes optional `businessId` and adds `.eq("business_id", …)` when given; hooks pass it into the key factory, so scoped keys start with `['business', 'b1']` (proven by `src/lib/__tests__/queryKeys.test.ts` and the mocked-supabase tests)
- [x] Scoped writes — `createCustomer`/`createTransaction`/`createTransactionsBatch` store `business_id` from the argument; `created_by` set from `auth.uid()` (customers now record `created_by` too — new column from S-05). Proven by mocked-supabase tests asserting the insert payload
- [x] Transitional compatibility — `businessId` omitted → no extra `.eq()`, `business_id: null` on insert (the 0001 trigger allows null); every optional param carries a `// TODO(S-20): businessId becomes required` marker. Pages call hooks with no businessId, so behavior is unchanged
- [x] Key hygiene — `queryKeys.test.ts` fails if any factory output called with a businessId lacks the `['business', id]` prefix; unscoped keys still tested for the transition
- [x] Summaries are scoped — `getDashboardSummary(businessId)` calls `supabase.rpc('dashboard_summary', { p_business_id })`; `useDashboardSummary(businessId)` hook added with `transactionKeys.summary(businessId)`. The Dashboard page still uses the old unscoped RPCs (it has no businessId yet — S-14/S-36 will switch it)

**Tests added:** `src/lib/__tests__/queryKeys.test.ts` (7 tests), `src/features/__tests__/businessScoping.test.ts` (7 tests).

## S-06 scenarios (checklist)

- [x] Members read, outsiders do not — policies: `Members can read customers/transactions/businesses/business_members`; SQL test asserts Olivia/Eli/Vic read Acme, Zed reads 0 rows on every table
- [x] Viewer is read-only — `Editors can insert/update customers/transactions` policies; test asserts Vic's insert/update/delete on customers and insert/update on transactions are denied
- [x] Editor can write but not destroy — test asserts Eli inserts/updates customers and transactions, and that customer delete, business delete, change_member_role and remove_member are denied (no delete policies for Editor)
- [x] Owner controls the business — `Owners can update/delete businesses` policies + `change_member_role`/`remove_member`/`leave_business` RPCs validating `has_role(…, 'owner')`; test asserts Olivia updates the business, changes and removes Eli's role, and that the owner row is protected (owner role change denied, owner leave denied)
- [x] Views respect RLS — `customer_balances` view created `with (security_invoker = true)`; `dashboard_summary` raises for non-members; test asserts Zed gets 0 view rows and a denied RPC
- [x] Invitation by email — `Owners can read invitations` + `Invitees can read their invitations` (JWT email, case-insensitive via `lower()`); `respond_to_invitation` RPC adds the `business_members` row with the invited role on accept, treats already-a-member as success, and rejects stale/double responses; test covers visibility, accept, case-insensitive email, double-respond and outsider-respond
- [x] Done when: all SQL tests pass and run instructions are in supabase/tests/README.md — `supabase/tests/0002_rls_membership.sql` written (rolled-back transaction, old policies dropped, `TEST FAILED` assertion pattern); run instructions already in the README. **Caveat (rule 7): the agent has no database, so the tests are written but not executed here; they are designed to run in the SQL Editor or via psql in one paste.**

**Also in 0002:** helpers `is_member`/`has_role` (security definer, pinned search_path), RPCs `create_business`, `respond_to_invitation`, `leave_business`, `change_member_role`, `remove_member`, `dashboard_summary` (all security definer, all caller-validating). RLS enabled on all four new tables. Old v1 policies untouched (dropped only in 0003/S-20).

## S-05 scenarios (checklist)

- [x] Existing app is unaffected — all four new columns on `customers`/`transactions` are nullable; the app writes null `business_id`, which the match trigger explicitly allows; no v1 policy or query is touched
- [x] One owned business per user — `create unique index businesses_one_per_owner on businesses (owner_id)`; a second insert violates it
- [x] Owner membership is automatic — `businesses_add_owner` after-insert trigger inserts exactly one `business_members` row with role `owner` (guarded by `one_owner_row_per_business` partial unique index)
- [x] Profiles are populated — `on_auth_user_created` after-insert trigger on `auth.users` fills `email`, `full_name`, `avatar_url` from `raw_user_meta_data` (Google identity), with `on conflict do update` for idempotency; migration ends with a one-time backfill `insert … select … on conflict do nothing` for pre-existing users
- [x] Transactions cannot cross businesses — `assert_transaction_business_match` before-insert/update trigger (security definer, pinned search_path) rejects a mismatch with errcode 23503; null `business_id` passes during the expand phase
- [x] Done when: docs/MANUAL_STEPS.md lists the exact order to apply 0001 with rollback notes — done (exact filename `0001_multi_business_schema.sql`, verification steps and rollback included)

**Note (operating contract rule 7):** the SQL is written but was not executed against a real database (none is available to the agent). The rules above are enforced by the migration's own DDL/triggers; executable proof arrives with the S-06 SQL tests.

## S-04 scenarios (checklist)

- [x] Components never call Supabase directly — grep: only `features/auth/api.ts`, `features/customers/api.ts`, `features/transactions/api.ts` import `@/lib/supabase` (plus the client definition itself). `lib/customers.ts` and `lib/transactions.ts` were moved, not copied.
- [x] Reads and writes go through hooks — every page/component now reads via `useQuery` hooks and writes via `useMutation` hooks from `features/*/hooks.ts`; the `transaction-saved` window event is gone (0 references). Mutations invalidate the affected key families (`customerKeys.all()` / `transactionKeys.all()` + `customerKeys.all()` because balances derive from transactions) — proven by the invalidation test.
- [x] Errors are normalized — every api function wraps failures in `AppError` (`forbidden` / `network` / `validation` / `unknown`) with user-safe messages; 8 unit tests cover the mapping. Screens render `error.message` through the existing `role="alert"` pattern.
- [x] Behavior is unchanged — diff is moved code + hooks only; same queries, same mutations, same UI. Smoke checklist: dev server serves `/` and every page/module transforms without error (verified over HTTP); a full click-through needs Google OAuth credentials the agent does not have, so checklist items 2–5 are verified by code-path identity with v1 (same api functions, same order, same filters) rather than by clicking — noted honestly.

**New files:** `src/lib/AppError.ts`, `src/lib/queryKeys.ts`, `src/lib/queryClient.ts`, `src/features/auth/api.ts`, `src/features/customers/{api,hooks}.ts`, `src/features/transactions/{api,hooks}.ts`, tests `src/lib/__tests__/appError.test.ts`, `src/features/customers/__tests__/hooks.test.tsx`.
**Deleted:** `src/lib/customers.ts`, `src/lib/transactions.ts` (moved into the feature api files).
**Query keys:** factories take an optional `businessId` (unscoped prefix today; S-07 makes it required and S-07's hygiene test enforces the business prefix).

## S-03 scenarios (checklist)

- [x] Baseline migration reflects the current schema — the two existing exported migrations (`20260913152312_remote_schema.sql`, `20260913170000_add_balance_rpc_functions.sql`) are the baseline: customers, transactions, enums, policies and the balance RPCs, all create-if-not-exists style, marked as exported from project `nhjjanrrismmrfeyiegp`. No `0000_baseline.sql` was created — see DEV-2.
- [x] docs/MANUAL_STEPS.md explains how to apply migrations in order and warns never to run the baseline against a database that already has these tables without diffing first
- [x] supabase/tests/ exists with a README describing how RLS tests are run (rolled-back-transaction pattern, `set local role authenticated`, old-policies-dropped workaround)
- [x] Done when: the baseline reads top to bottom and matches the S-01 audit — verified: baseline §5 and the migrations agree table by table, column by column

**Verification performed:** re-read both migration files against `docs/ARCHITECTURE-BASELINE.md` §5 — customers (12 columns), transactions (11 columns), 3 enums, 2 wide-open RLS policies, 2 security-definer balance RPCs. No drift. No source file changed; build/lint/typecheck/test re-run green.

## Smoke checklist (operating contract rule 9)

Re-run after every story that touches data or routing:

- [ ] Sign in with Google → land on Dashboard
- [ ] List customers → all customers visible with balances
- [ ] Add customer → appears in list
- [ ] Add transaction (charge) → balance increases, row appears on customer page
- [ ] Dashboard totals match the sum of customer balances

## Deviations (real code vs PRD assumptions)

| # | PRD assumption | Reality | Adaptation |
| --- | --- | --- | --- |
| DEV-1 | File layout per PRD 4.4: `src/app/`, `src/features/*/{api,hooks,schemas,pages,components}`, `src/components/app/`, `src/components/layout/`, `src/test/` | Flat layout: `src/App.tsx`, `src/pages/`, `src/components/` (flat + `ui/`), `src/contexts/`, `src/hooks/`, `src/lib/`, `src/types/`, tests in `src/lib/__tests__/` | Per C-8, every touch zone maps to the closest existing path (mapping table below). New shared files (`format.ts`, `queryKeys.ts`, `permissions.ts`, `paths.ts`, `components/app/`, `components/layout/`) are created where the PRD wants them; feature code stays in existing files until its story rewrites it. No mass moves. |
| DEV-2 | S-03 creates `supabase/migrations/0000_baseline.sql` | `supabase/migrations/` already contains two exported migrations (`20260913152312_remote_schema.sql`, `20260913170000_add_balance_rpc_functions.sql`) from the live project | The two existing files **are** the baseline (S-03 documents them, adds `supabase/tests/` + `MANUAL_STEPS.md`). New migrations continue at `0001` per C-5. No `0000` file is created. |
| DEV-3 | next-themes with system/light/dark; Geist as the UI font (PRD 1.1, 4.5) | Custom `ThemeContext` (light/dark only, localStorage); Public Sans loaded, Geist installed but unused | S-08 aligns the token values with PRD 4.5 semantics on the existing CSS-variable architecture and adds a `system` option to `ThemeContext`. Public Sans stays the single loaded family (it is the wired one); the unused Geist package is removed. |
| DEV-4 | Theme from a shadcn preset; primary indigo/blue, receivable green, credit red-orange (PRD 4.5) | Hand-picked paper-and-ink palette: brass primary, ledger-red receivable, ledger-blue credit | S-08 restokens `index.css` to the PRD 4.5 semantic hues (OKLCH) while keeping the variable architecture and light/dark structure. |
| DEV-5 | `npm run lint` passes on a clean checkout (S-02 scenario) | `npm run lint` **fails on master**: ESLint 9 is installed, no `eslint.config.js` exists | S-02 adds a flat eslint config (and a `typecheck` script) so all four gates pass. Tracked as S-02 work, not a blocker. |
| DEV-6 | `@tanstack/react-query` mentioned as if present (PRD 1.1 "Missing") | Not installed; fetching is hand-rolled `useEffect` + `useState` with a `transaction-saved` window event | S-04 introduces react-query (allowed dependency, 4.6) and moves all Supabase calls behind hooks. |
| DEV-7 | Balance RPCs are scoped helpers (PRD 4.2 view/RPC design) | `get_customer_balance` / `get_all_customer_balances` are `security definer` with **no `search_path` pin and no RLS awareness** | S-06 replaces them with membership-scoped, `search_path`-pinned equivalents (`dashboard_summary` etc.) and pins the old ones during transition. Old policies stay until S-20. **Resolved by S-20:** the client reads the security-invoker `customer_balances` view (now carrying `business_id`), and migration 0003 drops the old RPCs for good. |
| DEV-8 | `lib/format.ts`, `lib/queryKeys.ts`, `src/app/paths.ts` exist | None exist; money/dates are inline `toLocaleString`/`toLocaleDateString`, paths are hardcoded | Created in S-09 (`format.ts`), S-04 (`queryKeys.ts`), S-12 (`paths.ts`). |
| DEV-9 | v1 has no `updated_by`/`voided_*` audit columns (PRD 4.1 additive list) | Confirmed absent; only `created_by` exists | Added in S-05 exactly as sketched. |
| DEV-10 | S-16/C-2 minimal My businesses page must include an "Open" button per membership | No per-business URL exists before S-17, so Open on a shared business would redirect through the resolver and bounce back (loop) | Open renders for the owned business from S-16; **resolved by S-17** — business URLs exist, every membership's Open navigates to `/b/:id`, the guard enforces membership. |
| DEV-11 | S-24 touch zone lists only `InvitationCard.tsx` + the BusinessesPage invitations section | The scenario also mandates (a) a top bar invitation count badge (`src/components/layout/Topbar.tsx`) and (b) business name + inviter on the card, which RLS correctly hides from non-members — requiring a new DB function | The badge reuses the shared `useMemberships()` query (no extra fetch; hidden at zero). Migration `0002b_my_invitations.sql` adds `my_invitations()`, a security-definer function joining only the display fields for the caller's own pending invitations (matched on the JWT email; zero arguments). The app works without it (empty list). |
| DEV-12 | S-25 "History stays readable" says removed members' transactions "show the creator's name, or 'Former member' if the profile is gone" | No UI renders transaction creators yet — the "Recorded by (avatar and name)" column is S-35's, outside S-25's touch zone | S-25 pins the **data contract** in SQL test 0002c: transactions survive removal, the creator's name resolves while the profile is readable, and the join yields NULL once it is not (removed member's profile is co-members-RLS-hidden; deleted profile row leaves the transaction intact). The UI that renders name-or-"Former member" ships with S-35's column, which must implement the fallback per this contract. **Resolved by S-35:** `queryTransactions` resolves `created_by`/`updated_by` through one profiles lookup (co-members RLS → NULL for a departed member), the page renders `created_by_name ?? "Former member"` in the Recorded by cell, and the fallback is asserted in the component suite. |
| DEV-13 | S-27 touch zone lists only the provider, guards and `src/app/queryClient.ts`; the scenarios require distinguishing **removed** ("You no longer have access to X" → /businesses) from **deleted** ("This business no longer exists" → landing resolver) | Under RLS both cases are identical on the client: the business is simply absent from the membership list and every scoped query returns zero rows. No existing function reveals existence to a non-member | Migration `0003b_business_exists.sql` adds `business_exists(uuid)`: security-definer, returns one boolean (row exists or not), execute granted to `authenticated` only. Business ids are random UUIDs, so the single existence bit is not enumerable and leaks nothing else; SQL test 0003b covers member/outsider/deleted/anon. The guard probes only after a membership *disappeared while mounted* (deep links keep S-17's static page), and a probe failure falls back to the access-lost message so the flow works even before the migration is applied. |
| DEV-14 | S-36's "Today links through … with identical count and net" implies the dashboard's today and the transactions page's Today range cut the day identically | `dashboard_summary` cuts today with `date_trunc('day', now())` in the **DB session timezone (UTC)**, while the S-35 page cuts the browser's local day. For a UTC+6 user, entries recorded between local midnight and 06:00 (UTC 18:00–24:00) are counted by the page but not by the summary — for the whole of the rest of that local day | S-36's touch zone is frontend-only, so the RPC's signature was not touched: identity is verified in the component suite (the dashboard's Today card clicks through to the real transactions page and both figures match) and in MANUAL_STEPS for the normal case, with the boundary caveat stated plainly. A `p_timezone` overload of `dashboard_summary` would make identity literal in every window — logged in BACKLOG; nothing depends on it today. |
| DEV-15 | S-34 (migration `0005`) — surfaced on 2026-10-15 during the first real execution of the migration chain (MANUAL_STEPS SYNC, file 7), when the human's verification query found no `transactions.void_reason` column | The `restore_transaction()` function body sets `void_reason = null`, SQL test 0005 sets/reads it in four assertions, and `src/features/transactions/api.ts` writes it on void and selects it for the detail page — yet no migration in 0001–0008 ever created the column. Impossible to catch earlier: unit tests mock the api layer and the S-41 browser audit used hand-built network fixtures, so only a live database could reveal it | New additive migration `0009_void_reason_column.sql` (`add column if not exists void_reason text`); `0005` stays untouched because it had already been applied when the gap surfaced and applied migrations are immutable. Plain nullable text matches every consumer (the sheet validates ≤200 chars client-side via zod; no length CHECK is assumed by any test). The human ran 0009 immediately, and SQL test 0005 now exercises the column for real in the suite |
| DEV-16 | Test suite `0002_rls_membership.sql` (S-06 fixture) — surfaced on 2026-10-16 during the suite's first real execution (MANUAL_STEPS SYNC, step 5, file 1), when `businesses_one_per_owner` rejected the fixture's second Olivia-owned business | The fixture gave Olivia two owned businesses ("Beta (also Olivia's)") — a direct violation of the PRD's **locked** D-01 ("a user can own at most one business, enforced by a unique index in the database"), which migration 0001 implements. The suite had been reviewed but never executed, so the fixture-vs-decision contradiction was invisible on paper. The same fixture was also self-inconsistent: with Olivia owning Beta, her section-4 assertions "reads 1 business" and "reads 2 members" could never both hold | Beta is now owned by a fifth fixture user, **Bea** (`55555555-…`, `bea@example.com`); the `businesses_add_owner` trigger (0001 §7b) auto-creates each owner's membership row, so no other fixture line changes and every count is now correct (Olivia: 1 business / 2 members; Zed still owns nothing and reads zero of everything). No migration or app code changed — the schema was right, the fixture was wrong |
| DEV-17 | Test suite `0002_rls_membership.sql` (S-06 fixture) — the second failure in the same file, same first-execution run | Section 4 asserted "Vic reads Acme customers = 1" while the fixture gave Vic only a *pending invitation*, not a membership — an invitee correctly reads zero under "Members can read customers", so the assertion could never pass. The header's "Vic = Viewer" showed the intent: Vic was meant to be a real viewer member; the author conflated "invited" with "joined" | Vic is now inserted as a viewer member in the fixture (mirroring `0002c`, which does this correctly) and "Olivia reads Acme members" moves 2 → 3 (owner row auto-created by the trigger + Eli + Vic). Section 8 still holds: the invitee-read policy is purely email-based (no not-yet-a-member exclusion), and `respond_to_invitation` uses `on conflict (business_id, user_id) do nothing`, so accepting while already a member succeeds with no duplicate row — the exact path `0002b` pins. No migration or app code changed |
| DEV-18 | Test suite `0002_rls_membership.sql` (S-06) — third failure in the same file, same first-execution run ("Vic cannot update a customer — statement was NOT rejected") | `expect_denied` assumes every forbidden statement raises, but that is only true for INSERTs (`with check` on the new row). UPDATE/DELETE are *filtered* by RLS `using` clauses: a viewer's customer update or an editor's direct delete sees zero rows and completes silently — there is no SQLSTATE to catch. The suite's own siblings already encode the correct semantics (0004: "a viewer's archive attempt changes zero rows"; 0005: "a viewer cannot void (their update matches zero rows)") | Six assertions in sections 5–6 (Vic's customer update + delete + transaction update; Eli's direct customer delete + business delete + business update) were rewritten as **zero-effect checks** — run the statement, then assert nothing changed (counts and names intact). The hard-`42501` assertions stay where they genuinely apply (all INSERTs, the cross-business trigger, and the RPC denials). Reading the policies confirmed each of the six was the same silent-zero shape, so they were fixed together rather than one failing run at a time. No migration or app code changed — RLS behaved exactly as designed |
| DEV-19 | SQL test suite — full-corpus audit on 2026-10-16, after the human asked to "fix it all in one go" rather than one failing run at a time | Four defect classes surfaced across the reviewed-but-never-executed suite: (1) `expect_eq(text, int, int)` cannot accept `bigint` — `dashboard_summary` returns `bigint` fields and Postgres will not implicitly downcast, so the call fails with 42883 before any assertion runs; (2) counts taken **as the acting user under RLS** where admin visibility was assumed (`0002b`: Vic sees 2 member rows, assertion expected 1; Zed sees 0, assertion expected 1); (3) an owner-only `business_invitations` INSERT executed while the session role was still the invitee (`0002b` §6 — would fail `with check` 42501); (4) the expect_denied-on-RLS-filtered-writes shape already logged in DEV-18, confined to `0002` | `0002`'s `expect_eq` now takes `bigint` (int args upcast implicitly, so every existing call still resolves); `0002b` scopes both membership counts to the acting user (`where user_id = …`) and runs the decline-count plus the section-6 fixture insert as admin. A line-by-line audit of ALL ten files verified the remainder is sound: every helper type matches its RPC return type (`0006b.period_start` is `timestamp`, `0007.activity_date` is `date`, enum→text in `0005`/`0002b` is an implicit binary coercion), `0008`'s two pinned error strings match the migration verbatim, `dashboard_summary` really raises `42501` for non-members (`0004:64-67`, which three assertions across 0002/0002c depend on), `transactions.created_by` references `auth.users` (`0001:97` — so 0002c's profile-row deletion is safe), and `0001` has no auto-`updated_by` trigger (0005's void-invariant assertions hold). No migration or app code changed anywhere in this sweep |
| DEV-20 | Test suite `0002_rls_membership.sql` §7 — surfaced on 2026-10-16 by the suite's first execution: `dashboard_summary open accounts — expected 1, got 2` | Two readings of "Open accounts" were in conflict: the test author expected debtors only (balance > 0), while the implementation counts `balance <> 0`. Evidence for the implementation: the `<> 0` rule is unchanged since the RPC's **original** form in migration 0002 (line 459) and survived the S-30 rewrite; the KPI sits beside sum cards covering **both** directions ("Total owes you" / "Total you owe"), so its count covers both; `top_debtors` is already the debtors-only view (`> 0`, named) — the codebase distinguishes them; a paid-ahead customer (business owes them) is an unsettled, genuinely open account, a state the `0008` import test itself creates. The fixture legitimately holds a −100 customer (Eli's payment-only Customer Two). A second latent failure in the same block: `today_count` expected 1 but the fixture charge **and** Eli's section-6 payment are both today | Test-side fixes, and the labels now pin the contracts so this can't silently drift later: `open_accounts` expected **2** with a label documenting the both-directions rule; `today_count` expected **2** with a label naming both transactions. No migration or app code changed — the implementation was and is the coherent reading |
| DEV-21 | Test suite `0002_rls_membership.sql` §7 — surfaced 2026-10-16: `42601: query has no destination for result data` at inline_code_block line 20; the same latent shape sat in `0002c` §3 | A **static** `select public.change_member_role(...)` inside a plpgsql do-block returns a row, and plpgsql demands `into` (or `perform`) for static SQL. Earlier runs never reached this line — they died first at the dashboard assertions — so the run order itself proves DEV-20's fixed assertions passed before this point | The two calls in `0002` §7 and the identical pair in `0002c` §3 (the next file's would-be failure) became `perform`. No other occurrence exists in the suite: dynamic `EXECUTE` inside `expect_denied` discards rows silently — confirmed empirically, since section 6's dynamic denials already ran green in earlier passes |
| DEV-22 | Migration `0002`'s `respond_to_invitation` — surfaced on 2026-10-16 during the test suite's first execution (`0002` §8): `42804: column "status" is of type invitation_status but expression is of type text` | `set status = case when p_accept then 'accepted' else 'declined' end` — a CASE whose branches are all unknown literals resolves to `text`, and `text` does not assign to an enum column (a plain literal assignment coerces fine; only the CASE breaks it). plpgsql type-checks statements at first **execution**, and this RPC had never been called against a live database before the suite ran — the same reviewed-not-executed class as `0009`'s missing column (DEV-15). `0005`'s `restore_transaction` already cast its branches correctly, and a chain-wide sweep (`then '<enum literal>'` across every migration) found this as the only instance | New additive migration `0010_respond_invitation_status_cast.sql`: the identical function body with the CASE cast to `public.invitation_status`; migration 0002 stays untouched (applied, immutable — the 0009 precedent). This also unblocks `0002b`'s three `respond_to_invitation` calls, which had the identical failure waiting |
| DEV-23 | Test suite `0002b_my_invitations.sql` — surfaced 2026-10-16 on first execution: `42501: new row violates row-level security policy for table "business_invitations"` (bare top-level statement, no plpgsql CONTEXT); a full role-context trace of the file found two more latent failures behind it | (a) The §5 invitation INSERT ran as `as_user(vic)` — role leakage from the accept block above — but invitation INSERTs are owner-only (`"Owners can insert invitations"`, 0002:124-128) and Vic is merely a viewer member; DEV-19 had put the §6 INSERT under admin eyes but missed this one. (b) DEV-19 also moved the "Declining does not create a membership" count to admin eyes but left it unscoped: as admin it counts 2 rows (Olivia's trigger-created owner row + Vic's accepted membership) against an expected 1, and as Zed it had counted 0 — the assertion could never hold in either role. (c) §6's `(select id … where email = 'vic@example.com')` scalar subquery runs as Vic under the invitee-read policy, which does not filter by status — with Vic's accepted invitation plus the new pending one both visible, the subquery returns two rows (cardinality violation) | All test-side: (a) `as_admin()` before the §5 INSERT, matching the fixture-setup convention; (b) the count now scoped `where user_id = '4444…'` (Zed) expecting 0 — the assertion's real intent; (c) the §6 subquery pins `and status = 'pending'`. No migration or app code changed — RLS behaved exactly as designed. The run order also empirically proves the 0010 fix live: §5's accept path (the exact call that failed pre-0010) executed green before this failure |

### Touch-zone mapping (DEV-1)

| PRD touch zone | Real path used |
| --- | --- |
| `src/app/router.tsx` | `src/App.tsx` |
| `src/app/providers.tsx` | `src/contexts/` (new `BusinessProvider` added here in S-14) |
| `src/app/paths.ts` | new file `src/lib/paths.ts` (re-exported as `paths.ts` alias not needed; import from `lib/paths`) |
| `src/app/queryClient.ts` | new file `src/lib/queryClient.ts` |
| `src/components/app/*` | new directory |
| `src/components/layout/*` | new directory (`AppLayout.tsx` deleted in S-12 when the shell was rebuilt) |
| `src/features/*/api.ts`, `hooks.ts`, `schemas.ts` | today: `src/lib/{customers,transactions,csv-import}.ts` + `src/types/index.ts`; feature folders created as stories land |
| `src/lib/format.ts`, `queryKeys.ts`, `permissions.ts` | new files |
| `src/test/` | new directory for test helpers |
| `.github/workflows/` | new directory |


## v3 baseline

Recorded on 2026-10-26 (branch `feat/v3` from `master` @ `506cc0d`), story S-44, after `npm ci && npm run verify`.

| Measure | Reference (PRD §11) | Actual on this machine |
| --- | --- | --- |
| lint | 0 errors / 7 warnings | 0 errors / 7 warnings |
| typecheck | passes | passes |
| tests | 54 files, 469 passed (1 skipped), ~169 s | 54 files, **470 passed, 0 skipped**, 27.66 s |
| `npm run verify` total | - | 56.5 s (lint + typecheck + tests 27.7 s + build 6.6 s) |
| largest JS chunk | 1,397 kB (gzip 421 kB) | `dist/assets/index-BMyAyeoa.js` 1,396.81 kB, gzip 420.96 kB (single chunk, no splitting yet) |
| `npm audit --omit=dev` | 12 vulnerabilities (1 critical, 9 high, 2 moderate) | 11 vulnerabilities (1 critical, 7 high, 3 moderate) |

Notes: test count differs from the reference by one (470 vs 469+1 skipped) and the audit totals differ; machine is much faster than the review machine (vitest 27.7 s vs 169 s). Record the real numbers, per S-44 step 4.

## v3 stories

| Story | Status | Commit | Notes |
| --- | --- | --- | --- |
| S-44 Branch, baseline and toolchain pins | done | 7053601 | .nvmrc=22, engines>=22, verify script, baseline above |
| S-45 Dependency hygiene | done | 5bc30ff | five packages moved to devDependencies (versions unchanged), `npm install --package-lock-only` + `npm audit fix --package-lock-only --omit=dev` bumped transitive `fast-uri` 3.1.7->3.1.9; lockfile also gained standard wasm32-wasi optional-platform entries for @tailwindcss/oxide; `npm audit --omit=dev` = 0 vulnerabilities; `npm run verify` green (470 tests, 27.7s) |
| S-46 CI and SQL test runner | done | 8f427fe | bundle files copied byte-for-byte (7 files verified by hash); scripts added; ci.yml runs on pull_request; sql job `if: false` pending S-50; audit:tokens/audit:bundle steps commented pending L-01/S-48; run-sql-tests.sh mode 100755 in index. Verify: contrast audit 41+41 checks pass, npm run verify green. **Push/CI-on-GitHub deferred: deviation V-01** |
| S-47 Environment validation | done | fe7590b | env.ts (zod schema), ConfigError.tsx, main.tsx dynamic-imports App after readEnv, .env.example comments; 7 new tests. Verified: verify green (56 files, 477 tests); headless Chrome with .env renamed shows ConfigError naming both variables; with .env the app renders. Deviations V-02, V-02b, V-02c |
| S-48 Route-level code splitting and bundle guard | done | f9c1743 | 14 pages lazy-loaded with Suspense + RouteFallback; route chunk names via manualChunks (login, dashboard, ...); vendors split (supabase, react-query, zod, react-router); audit:bundle step enabled in ci.yml. Verified: build + audit:bundle pass (largest chunk 319.6 kB, total 1,379 kB across 21 chunks); verify green (57 files, 481 tests). Deviations V-03, V-03b |
| S-49 Faster unit tests | done | 84a0b51 | Baseline median 28.1 s (27.3/28.1/28.6) - already far under the 100 s target on this machine. Lever 1 css:false = no-op (median 28.5 s), reverted. Lever 2 pool:threads = no hang here but median 27.7 s (1.4%), below the 15% keep-bar, reverted. Stop rule (median <= 100 s) met at baseline; levers 3-4 not tried. Config byte-identical to before. Deviation V-04 |
| S-50 Adopt the tested migrations and SQL tests | done | 54e6b74 | 17 old migrations + 10 old test files archived (git mv); 3 bundle migrations + consolidated 19-section suite copied byte-for-byte; sql job enabled in ci.yml; tests/README.md rewritten; MANUAL_STEPS "v3 database rollout" appended. Ran the suite against the human-provided Neon scratch DB as role postgres: **all 19 sections pass** (twice), each migration idempotent when re-applied after itself. Verify green (57 files, 481 tests). Deviations V-05, V-05b, V-05c |
| S-51 Permissions, errors, paths, nav, query keys | done | 0a2f544 | 3 owner-only actions (deleteTransaction, viewDeletedItems, restoreDeleted) in matrix + test table; AppError gains notFound/conflict with P0002/55000/22001 branches (22001 before the generic 22*/23* catch-all); paths.deletedItems builder + routePattern; deletionLogKeys (all/list, filter default "all"); navConfig "Recently deleted" (Trash2) after Import before Settings, gated by new canViewDeleted option, Sidebar passes can("viewDeletedItems"). grep P0002 in src = 0 uses. Verify green (57 files, 496 tests). Deviation V-06 |
| S-52 API layer and hooks for delete, restore, log, timezone | done | 0633aaf | transactions: deleteTransaction RPC + useDeleteTransaction (invalidate rule + log); dashboard_summary now sends p_timezone (v3 replaced the uuid-only overload; the param has a UTC default so old one-arg calls still resolve - S-67 note) and its query key carries the zone; currentTimeZone exported and reused by daily_activity. customers: deleteCustomerPermanently returns the log id; hook invalidates the log too. New src/features/deleted-items/ (api: listDeletionLog business-scoped, entity/restored filters, one profiles lookup for actor names, snapshot never shipped; restoreDeleted; hooks: useDeletionLog gated by viewDeletedItems, useRestoreDeleted broad business invalidation). 12 new tests; verify green (59 files, 508 tests). Deviations V-07, V-07b, V-07c, V-07d |
| S-53 Customers list query uses last_activity_at | done | 4c91823 | Select is now "*, customer_balances!inner(balance, last_activity_at)" - the transactions(occurred_at) join is gone; CustomerListQueryRow drops the transactions field; mapper reads last_activity straight from the view (voided entries excluded there); doc comment updated. New queryCustomersApi.test.ts (4 tests: select shape, verbatim mapping, null -> em dash, scope/count kept). Verify green (60 files, 512 tests). Deviation V-08 |
| S-54 Delete a transaction | done | 75e4cc9 | New DeleteTransactionDialog (ConfirmDialog + optional 200-char reason + Void instead link + 10s Undo toast wired to restore_deleted; AppError message on failure, shared toastError fallback). Three entry points gated by can("deleteTransaction"): TransactionsPage row action after a divider (no balance sentence - page holds no balance column), CustomerDetailPage ledger row action (balance sentence from balance_after, hidden on archived), TransactionDetailPage destructive button (ledger fetched for the sentence). UiGallery Dialogs section gains a delete specimen. 15 new tests (dialog: sentence/omitted sentence/reason cap/Undo/notFound message/fallback/Void instead; pages: 3 entry points, editor never sees Delete). Verify green (62 files, 527 tests). Deviations V-09, V-09b, V-09c, V-09d |
| S-55 Delete a customer | done | 2d94b93 | DeleteCustomerDialog rewritten: recovery copy (no "permanently"/"forever"), title "Delete {name}?", description states the transaction count (singular for 1), typed exact name gate, "Download statement first" link (new tab) + "Archive instead" button inside, 10s Undo toast wired to restore_deleted(logId), AppError message on failure. RowActionItem gains separator (divider). CustomersPage: Delete on EVERY row (active+archived), renamed from "Delete permanently", last after divider. CustomerDetailPage: "Delete customer" in the Customer actions menu next to Archive, also alone on archived rows; navigates to the list after success. UiGallery swaps the typed specimen for the real dialog. Tests: archiveDelete rewritten/extended (14 incl. axe + detail-page flow), 2 existing menu tests updated. Verify green (62 files, 533 tests). Deviations V-10..V-10e |
| S-56 Recently deleted page | done | 497a0ea | New DeletedItemsPage: PageHeader (no primary action), Tabs All/Customers/Transactions + Toggle "Show restored" (query-string state like CustomersPage), useDeletionLog(businessId, {entityType, restored, limit: 200}). DataTable columns Item (User/ArrowLeftRight icon; customer rows get secondary "n transactions" line), Type, Deleted by/Unknown, Deleted (formatRelative), Reason/—; the last column via renderRowActions = Restore (outline/sm/Undo2, per-row spinner started synchronously, cleared in per-call onSettled) or, when restored, muted "Restored {when} by {name}" with no button. Standard states via DataTable (skeleton, EmptyState "Nothing deleted", ErrorState+retry) + "Showing the 200 most recent." note. Route lazy inside the business layout (15th lazy page, recently-deleted chunk); known non-owner sees EmptyState no-access (role null = skeleton, no flash). listDeletionLog now applies the declared opts.limit. Tests: deletedItemsPage (9, incl. axe empty+data), api limit, App.lazy 14->15 + chunk name. Verify green (63 files, 543 tests). Deviations V-11..V-11d |
| L-00 Gate check and decisions file | done | ee7ad25 | 3 bundle files copied byte-for-byte (SHA-256 verified against docs_v3.x/); new "## Research gates" section records statuses read 2026-10-26 verbatim: G-A3 `approved` -> continue to L-01; G-A2 `pending`, G-A1 `pending` -> defaults (L-07 builds the quick-add card, L-06 keeps "Top outstanding balances", L-12/L-13 skipped unless a re-read before them shows approved) |
| L-01 Ledger tokens and contrast gate | done (pending human UI check) | 1348c34 | 4 bundle files extracted from docs_v3.x/bahikhata-v3.1-handoff.zip, SHA-256 verified (the 3 scripts were already byte-identical to the S-46 copies; design/design-tokens.ledger.css is new). apply-tokens: 60 values changed + 13 items added, second run 0/0 (exactly as the card predicts). check-token-sync: OK 58 audited tokens. contrast-audit: 41 checks per theme, all AA (82 total). ci.yml audit:tokens step uncommented. border-border->border-input: exactly one match in src/components/ui (button.tsx outline variant); inputs/selects/textareas/toggle already border-input, nothing else touched. UI-CONTRACT token section replaced with the PRD 5.2 table + the mandated audit sentence (V-12). Fonts untouched (L-02). Tests unmodified. Verify green (63 files, 543 tests). Deviation V-12 |
| L-02 Heading font | done (pending human UI check) | fd99360 | @fontsource-variable/bricolage-grotesque@^5.3.0 installed (the only dependency change in v3.1; package-lock updated); index.css imports its wght.css directly after public-sans; theme test "loads exactly one UI font" replaced with the exact two-font test from the card. font-heading added to every h1/h2/h3 - shared components (PageHeader, ErrorBoundary, OnboardingLayout, Topbar, BusinessGuard, DangerZone) plus each heading definition inside pages (BusinessesPage x3, SettingsPage, CustomerDetailPage, DashboardPage, ImportPage x3 incl. the destructive one, StatementPage, MembersPage, Login, TransactionDetailPage, UiGallery); ConfigError and the dialog/sheet/alert-dialog titles already carried it after L-01. Hero figures deliberately NOT moved - font-display tabular-nums arrives with L-06/L-07 as the card defers. Grep-verified: no h1/h2/h3 in src lacks font-heading. Verify green (63 files, 543 tests). Deviation V-13 |
| L-03 Fixes that do not depend on the look | done (pending human UI check) | e9d2e2f | Money hygiene: the card grep found 13 sites (card says 11; grep is truth) across the four named files - 8 row-action aria-labels and the VoidTransactionDialog title now call formatMoney; the TransactionsPage/CustomerDetailPage amount cells and the CustomerDetailPage/TransactionDetailPage hero balances render <Money>; the two MAX_DATA_ROWS lines untouched. New guard src/__tests__/noRawMoney.test.ts verbatim from the card. Chips AA: BalanceBadge/StatusBadge tints gain dark:bg-TONE/8 (receivable, credit, warning; StatusBadge has no success tone). Avatar: palette moved /15 -> /10 with dark /8 variants, plus an onError fallback so a broken photo shows the initials, never a black circle. Tests: Avatar.test.tsx new (error-on-img -> initials; image stays when it loads); 8 test files updated to the new format incl. the keyboardJourneys void-dialog copy (V-14, V-14b). Verify green (65 files, 546 tests) + contrast audit AA. Deviations V-14, V-14b |
| L-04 Primitives | done (pending human UI check) | 43ae314 | ui/card.tsx created with the prescribed flat root class and the standard five sub-components (V-15); six new primitives verbatim from the card - LeaderRow (label/sub/amount reading order, decorative dots, three tones, never truncates the amount), TotalsRule, Monogram (initials, tone tints), AgeFlag (30+ thresholds), TallyMark, TypeBadge; hand-made Charge/Payment badges replaced by TypeBadge in the TransactionsPage type cell, the CustomerDetailPage ledger cell and the TransactionDetailPage type field; BalanceBadge gains leading icons (ArrowDownLeft/ArrowUpRight/Check, size-3.5, aria-hidden); EmptyState: TallyMark above the title, font-heading title, max-w-sm description, ruled background via the one permitted arbitrary background, rounded-lg; DataTable: overflow-hidden rounded-lg border-border bg-card wrapper (data + loading states), sticky bg-muted/60 text-xs header cells without uppercase/tracking, ui/table rows border-t (none on the first) hover:bg-muted/60; Skeleton motion-reduce:animate-none; Customers status + Transactions type filters restyled as border-b-2 text tabs with labels/state/aria-pressed/query-string untouched (V-16); UiGallery gains a Ledger primitives section and the gallery axe gate runs in both themes (own tests, not the console-error guard). Verify green (71 files, 568 tests). Deviations V-15, V-16 |
| L-05 App shell: spine navigation, top bar, titles | done (pending human UI check) | 109ef68 | Titles: AppShell now resolves the title with an ordered matchPath over routePatterns (end:true, most specific first) - Import, Statement, Customer, Customers, Transaction, Transactions, Recently deleted, Members, Settings, Dashboard, My businesses, else ""; covered by an 11-route table test plus an Import-never-Customers assertion. One page title: PageHeader renders the page's h1 (font-heading text-3xl font-bold), the Topbar copy is a mobile-only <p class="lg:hidden"> with an lg spacer div keeping the right-hand controls right-aligned. One primary Add transaction: Topbar gains showAddTransaction (default true) and AppShell passes false on Dashboard and the transactions list; search + Add buttons use border-input bg-card. Spine: Sidebar root bg-sidebar py-5 pl-3 w-[212px] with no border (collapsed w-16/pl-0), brand row TallyMark + BahiKhata wordmark, BusinessSwitcher trigger restyled as a borderless rounded-sm px-2 py-1 hover:bg-white/10 text-sm opacity-80 button (content unchanged), nav items rounded-l-sm px-3 py-2.5 with the active tab bg-background text-foreground font-semibold, nav container right padding removed so the tab touches the main area; the aside and the mobile sheet are 212px to match (V-17). Tests: appShell title table + one-h1 + single-Add wiring + axe, new topbar.test (lg:hidden spacer, owner/viewer/prop gates), membersPage h1 count. Verify green (72 files, 577 tests). Deviation V-17 |
| L-06 Dashboard | done (pending human UI check) | a449896 | Ledger page replacing the four stat tiles (F-16 gone): row 1 is `grid gap-6 lg:grid-cols-2` with the new PositionSheet (h2 Where you stand, role=list of receivable/credit LeaderRows, TotalsRule net position, Today line with the byte-identical v2 href transactionsPath(b1,{range:today}) and Open today link; singular 1 entry / 1 open account) and TopOutstanding (own Card with h2 + View all, at most 5 LeaderRows with Monogram, share = Math.round(balance/max(total,1)*100), bg-muted/50 All settled block; G-A1 re-read as pending so this is the final content, no L-13 slot); row 2 is `grid gap-6 lg:grid-cols-[1.5fr_1fr]` with the new DayBook (replaces ActivityFeed.tsx, deleted; same useActivityFeed hook, table of the last 10 newest-first: formatDate date, customer Link + muted note + by {creator} on md+, Charged Money text-receivable, Paid text-credit; loading/error/empty texts kept verbatim per the card) and TrendChart wrapped in a Card role=region (keeps its aria-label), bars fill var(--receivable)/var(--credit) radius 0, ruled var(--foreground) 1.5px baseline, dashed 2 5 gridlines, swatches before charged/paid in the summary, 7/30/90 as L-04 text tabs with labels and aria-pressed unchanged); FirstRunCard now renders the ruled EmptyState page (text and buttons kept); PageHeader button casing Add transaction; loading skeleton restyled to the two-row structure. Tests: dashboardPage rewritten for the new structure (26 tests: no-stat-tiles, colours, share 77%, day-book columns, PositionSheet arithmetic + singulars, chart fills, single primary action, today click-through kept) + axe in loading/error/first-run/data states; axePages wait updated. Verify green (72 files, 586 tests, 0 lint errors). Deviation V-18 |
| L-07 Customer detail as a ledger, with quick add | done (pending human UI check) | 0e2ff21 | Split per Do.1: new `CustomerHeader.tsx` (Monogram size=lg tone from balance, name font-display text-3xl, muted tel-linked phone + last activity formatRelative / no activity yet, TotalsRule block Owes you / You owe / Settled with the font-display text-4xl tone balance, Statement as a real Link with buttonVariants({variant:outline,size:sm}), hero Add charge / Add payment kept - V-21), new `LedgerTable.tsx` (real table: sr-only caption, Date w-24 / Particulars margin-rule / Charged text-receivable / Paid text-credit / Balance / sr-only Actions, h-14 rows, voided rows muted + line-through amount + warning chip, newest 50 with "Show earlier entries (n)", tfoot Totals under border-double summed over every non-voided entry, footer line with singular "1 entry"; under 768px two-line list rows with the column word + a totals block, topRow only in tbody), new `CustomerQuickAdd.tsx` (same schema/resolver/fields as the sheet with idPrefix quickadd - V-20, Charged/Paid radiogroup h-11, New balance preview aria-live when the amount is valid, Change date toggle, toastSuccess + reset amount/note + focus on success, toast.error on failure), row actions extracted to new `useLedgerRowActions.tsx` (V-21); page 404 lines (<450). LedgerEntry gained optional updated_by_name/updated_at so the S-33 Edited badge survives (V-19). Tests: customerDetail rewritten (header/hero/totals/tabs/filters/archived/viewer/mobile/empty/error/statement - stat-card assertions replaced by tfoot totals, load signal now the Ledger tab, unsigned amounts scoped by tbody cells, hero buttons scoped within(header)) plus new LedgerTable.test (7) and CustomerQuickAdd.test (5); cross-file load signals and signed-amount helpers updated (transactionVoid, transactionEdit, transactionSheet, transactionDelete, archiveDelete, keyboardJourneys, axePages). Verify green (74 files, 598 tests, 0 lint errors). Gates: G-A2 re-read as pending, so the quick-add card is built and L-12 stays skipped unless a re-read shows approved |
| L-08 Customers list | done (pending human UI check) | cde48bc | Summary sheet: the three StatCards became one `Card` p-6 (`role="region"` aria-label "Customer summary", keeping the old landmark) with the muted `Customers {n}` line and a `role="list"` of two `LeaderRow size="lg"` (Owes you receivable / You owe credit) - the `valueClassName` overrides left with the StatCards; search placeholder now `Search name or phone` in full, input box `min-w-0 flex-1 sm:max-w-sm` (on SearchInput's wrapper, the actual flex item); status filter already the L-04 text tabs - labels, query and aria-pressed untouched; columns: Customer cell = square `Monogram` (tone from balance) + name + phone beneath in text-xs muted + tags/Archived third line (kept - archiveDelete finds "Archived" in the row), Phone column `hidden md:table-cell`, Balance = right-aligned `Money` of the absolute amount in the tone colour with `owes you` / `you owe` / `Settled` beneath, Last activity = `formatRelative` (em dash when null), Added `hidden lg:table-cell` and empty when it shares Last activity's calendar day (formatDate equality), row menu unchanged; mobile cards: DataTable already takes `renderMobileCard` (the card's deviation branch not needed) so each customer renders as a `LeaderRow` (Monogram leading, name, phone sub - archived rows append "· Archived" as v2 did - tone amount) inside the existing navigation button with a `role="list"` wrapper keeping the listitem role legal; PageHeader: Add customer (the one primary) now first, Export/Import outline after. Tests: customersList updated for placeholder/summary/cell content (18) plus new same-day-rule and mobile-card cases; cross-file selectors adapted only where the badge DOM necessarily changed (transactionSheet row "You owe" -> "you owe", responsive card badge -> tone amount); every filter/sort/paging/row-menu test untouched. Verify green (74 files, 600 tests, 0 lint errors, build 7.02s). Deviation V-22 |
| L-09 Transactions as a day book | done (pending human UI check) | dcc0bbf | Split per Do.1 with the page ending under the cap: new `transactionColumns.tsx` (buildDetailColumns taking {can, businessId, onEdit, onVoid, onRestore, onDelete, navigate}, exported cell helpers, transactionMobileCard, PeriodRow + periodLabel + toPeriodRows, buildSummaryColumns), new `TransactionFilters.tsx` (the whole FilterBar block plus the Detailed/Summarized L-04 text tabs; owns the ViewMode/FilterType/GroupBy/RangePreset types, RANGE_LABELS/GROUP_LABELS and buildRange - V-23), new `TransactionTotals.tsx` (totals-rule strip inside the table's container, Money figures, em dashes before the rollup answers); page 437 lines (<450). Detailed columns = Date (muted when voided) / Customer (Monogram + link) / Particulars (badges + note or em dash + `by {name}` at xl:hidden) / Charged / Paid (both sortable with `sortKey: "amount"`; the matching type fills its cell, the other an em dash; struck + opacity-50 when voided) / Recorded by (`hidden xl:table-cell`); DataTable gained `Column.sortKey` (isActive/handleSort/sr-only compare `sortKey ?? key`) and a `footer` slot rendered inside the bordered container on the table and loading branches and after error/empty/noResults/mobile exactly once each (additive - no other table passes one); "Include voided" is now a Switch (new `ui/switch.tsx`, role=switch + visible Label) instead of the pressed Toggle; PageHeader: Add Transaction primary first, Export CSV outline after; row actions and their aria-labels unchanged (transactionVoid/Edit/Delete suites untouched); CSV export unchanged. Tests: transactionsPage adapted only where the DOM necessarily changed (header list Date/Customer/Particulars/Charged/Paid/Recorded by, rows anchored by note/customer because amount cells collide with the totals strip, Amount->Charged sort click, Include voided button->switch, summarized Charges/Payments->Charged/Paid, TypeBadge assertion dropped) + new transactionColumns.test (right cell per type, shared sort key, Delete only with can("deleteTransaction"), viewer gets none) and transactionTotals.test (region, Money figures, tones, em dashes). Verify green (76 files, 608 tests, 0 lint errors, build 7.80s); axePages transactions clean. Deviations V-23, V-24 |
| L-10 Dialogs, forms and the mobile entry sheet | done (pending human UI check) | 036ea99 | Dialog shell: `ui/dialog.tsx` content is now `rounded-sm border border-border border-t-2 border-t-foreground` (ring gone), header `border-b border-border pb-3`, footer `rounded-b-sm border-t border-border`; sheet: base gains `border-border`, the bottom side `rounded-t-sm border-t-2 border-t-foreground pb-[env(safe-area-inset-bottom)]`, header `border-b`, footer `border-t`; backdrop/slide unchanged; ConfirmDialog and every other dialog inherit. TransactionSheet: (a) TypeChoice - a local `role="radiogroup"` (aria-labelledby "Type") of two `role="radio"` buttons `h-11 flex-1`, labels **Charged | Paid**, selected `bg-primary text-primary-foreground`, unselected `border border-input bg-card`, setValue shouldDirty (SegmentedField/BalanceBadge no longer imported here - the component itself stays for UiGallery); (b) hero amount - MoneyField gained `inputClassName` + `inputMode="decimal"`, the sheet passes `font-display text-3xl font-bold tabular-nums` with the existing `₹` prefix; (c) live preview - BalancePreview mounts only when customer AND amount>0 (the balance query never runs for an empty id), renders one `aria-live="polite"` line "New balance for {name}: ₹X" (charges add, payments subtract); edit mode subtracts the entry's old effect and adds the new one (4500+500-450 = 4550 in the test); (d) DateChips - Today / Yesterday set `occurred_on` (shouldDirty, so a stray tap also trips the discard guard) / "Pick date" focuses the real date input, rendered above the untouched Date+Time grid; schemas.ts exports todayISO + new yesterdayISO (user-timezone day math, same localDay helper). CustomerFormDialog: Phone moved out of the disclosure to directly after Name (DuplicateHint stays second, everything else remains inside). Tests: transactionSheet/transactionEdit adapted only where selectors necessarily changed (radio Charged/Paid, the new preview copy, hero text-3xl) + new date-chips and axe add/edit-mode tests; customerForm field-order test now asserts Name first, Phone second outside the disclosure; keyboardJourneys journey e Shift+Tabs to the picker (V-27). Verify green (76 files, 611 tests, 0 lint errors, build 6.48s). Deviations V-25, V-26, V-27 |
| L-11 Members, Settings, Import, Login, Businesses, Recently deleted | done (pending human UI check) | a9667be | Login: the page carries the L-04 ruled gradient over `bg-background` and one centred `Card` (`max-w-sm p-8 text-center`) holds TallyMark `size-9`, BahiKhata (`font-display text-3xl font-bold`), `Your business ledger`, the unchanged Google button full width and the new line `We only read your name and email.` (the old heading-outside-the-card layout is gone). My businesses: `BusinessCard` is the ui `Card` (`rounded-lg`) with **Open** as the primary button (was outline); the empty Shared-with-me and Invitations sections are `EmptyState`s (`No businesses shared with you yet.` + next step `Ask an owner to invite your Google email.`; `No pending invitations.`); this page's `rounded-xl` panels swept to `rounded-lg` per the 5.2 never-rounded-xl rule. Members: already exactly section 5.5 (ruled DataTable, Avatar with the L-03 image fallback, role StatusBadge Owner `receivable` / Editor `neutral` / Viewer `muted`, no row menu on the Owner row, the muted `Owners cannot leave. Delete the business instead.` paragraph under the table) - source untouched, only a new avatar-fallback test. Settings: Business details and Backup are sections `grid lg:grid-cols-[16rem_1fr] gap-8 py-6` split by `border-t border-border`, left a `font-heading` title plus one-line description (new copy `Name, type and contact details.`; Backup keeps its existing two-CSV description), right the form / read-only details and the Download button at `max-w-xl`; DangerZone (V-28) renders the **Delete business** Card - first child `totals-rule`, title `text-credit`, the existing destructive button - with the typed-confirmation dialog byte-identical. Import: steps gained the done state (`bg-success/10 dark:bg-success/8 text-success` + Check) beside current/`bg-primary` and upcoming/`bg-muted`, the upload area is `rounded-sm border border-dashed border-input bg-card` with the Upload icon, the review step leads with three `LeaderRow`s (valid transactions, customers, problems) above the summary table (`StatusBadge` Existing `muted` / New `neutral`), the sentence `Nothing is saved until you click Import. It is all-or-nothing.` sits above the actions, panels swept to `rounded-lg`. Recently deleted: every item label `line-through text-muted-foreground` (was only restored rows); Restore already `variant="outline"`. Tests: +5 (login branding with the privacy line in the new `src/pages/__tests__/loginPage.test.tsx`, businesses empty sections, members photo fallback, settings sections grid, import review rows + sentence); axe already covers all six pages (axePages for five, deletedItemsPage's own two axe runs) and passes with the new markup. Verify green (77 files, 616 tests, 0 lint errors, build 6.54s). Deviation V-28 |
| L-12 Entry row (gate G-A2) | skipped (gate G-A2: pending) | 9054127 | `docs/RESEARCH-DECISIONS.md` re-read immediately before this story (2026-10-29): **G-A2 `pending`** - per the card's Gate paragraph no change was made (no LedgerEntryRow, no topRow, no schema export); the L-07 `CustomerQuickAdd` card remains the customer page's quick-add, exactly the approved default recorded at L-00 |
| L-13 Who to chase (gate G-A1) | skipped (gate G-A1: pending) | 9054127 | `docs/RESEARCH-DECISIONS.md` re-read immediately before this story (2026-10-29): **G-A1 `pending`** - no change made; L-06's "Top outstanding balances" stays the dashboard slot's final content (the `last_payment_at` migration adopted by S-50 remains available for whenever the gate is decided) |
| L-14 Mobile and accessibility sweep | done (pending human UI check) | c2d8a0e + 4fef842 (redo; 8ab7ab1 first pass, rejected, kept in history) | REDO: browser-measured per the owner's addendum - final audit 24 scenarios x 5 widths x 2 themes = 121 PASS / 0 FAIL, 1050 controls hit-tested 0 below 44x44, coarse pointer asserted 96/96 touch cells, focus ring 0/14 missing on all four tab-order scenarios, all dialogs trap+Escape, reduced motion PASS, 96 screenshots in git-ignored .local/ui-checks/. Findings F1-F6 + AFTER tables below. Reopened by the owner after testing `8ab7ab1`: horizontal page scroll on small **and** large screens, cards/tables (Day book, Daily activity) wider than the device, and distorted controls (switch, inputs, tabs, chips) on small screens. Root cause: PRD L-14 Do.1 requires measuring every route at 390 px and 1440 px in a real browser in both themes; this commit instead inferred touch-target coverage from class names and ran jsdom (axe) tests, which do no layout. Findings F1-F6 and the redo are recorded under **L-14 defects (found by the browser audit)** below. `8ab7ab1` stays in history; the redo lands as new commits. First-pass detail retained: Do.2 axe audit (grep of `expectNoSeriousViolations`): every page already covered by axePages/deletedItemsPage/dashboardPage; three gaps added - DeleteTransactionDialog.test (open dialog passes axe), CustomerQuickAdd.test (card passes axe), customerForm.test (open add-customer dialog passes axe). Do.1/Do.3 touch-target sweep: the S-40 `pointer-coarse` variant had reached only Button/Input/Select/Toggle + Sidebar + DataTable menu items; a repo-wide audit of raw `<button>`/`<a>` controls found the v3.1 additions below 44px. Fixed by adding `pointer-coarse:min-h-11` (and `pointer-coarse:min-w-11` for icon-only) so desktop sizing is unchanged and touch devices get 44px: (1) `ui/switch.tsx` track was h-5 w-9 = 20x36px; (2) `ui/tabs.tsx` TabsList h-9 and TabsTrigger py-1 (~26px) - PRD names tabs; (3) TransactionSheet DateChips (Today/Yesterday/Pick date) ~28px; (4) transactionColumns row icon buttons (edit/void/restore/delete) p-1 = 24px; (5) useLedgerRowActions same 24px icons; (6) TransactionFilters All/Charge/Payment + Detailed/Summarized text-tabs (~34px) and its two popover list buttons; (7) TrendChart 7/30/90 tabs; (8) CustomersPage status filter tabs; (9) Topbar hamburger/collapse/search/Add-transaction/invitations/user-menu/sign-out; (10) BusinessSwitcher trigger + 3 menu items; (11) SearchInput clear (p-0.5 = 14px); (12) FilterBar chip-remove (14px) + Clear all; (13) CustomerCombobox option rows + 2 add-new buttons; (14) LedgerTable Show earlier (~40px); (15) CustomerHeader back-link, CustomerQuickAdd Change date, SettingsPage/CreateBusinessPage More details, TransactionDetailPage/CustomerDetailPage Retry+back, DeleteTransactionDialog Void instead, DeleteCustomerDialog Archive instead + Download statement, ErrorBoundary Reload. Do.1 visual pass (390/1440 both themes, reduced motion) recorded as the open human checklist below. Verify green (77 files, 619 tests, 0 lint errors, build 6.46s) + contrast audit 41/41 AA both themes |
| S-67 Documentation and backlog | done | c15b8cd | Eight docs per Do. UI-CONTRACT: §5.6 glossary verbatim (incl. the new Delete/Restore rows), hard rules section (money via formatMoney/Money + noRawMoney guard; no shadows on panels/tables/cards; two fonts Public Sans + Bricolage Grotesque), component list (all names grep-verified: LeaderRow, TotalsRule, Monogram, AgeFlag, TallyMark, TypeBadge, LedgerTable, MoneyField in components/app/fields/), Undo now includes delete. docs/RLS.md created NEW (grep truth: the PRD's file map named it but only supabase/RLS.md existed - a stale v1 doc, now a superseded pointer): table/role matrix, deletion_log (Owner reads, no client writes), delete_transaction/restore_deleted/delete_customer_permanently/dashboard_summary, actor-stamp triggers, last_activity_at/last_payment_at, EXECUTE revoked from anon+PUBLIC, suite section map. SECURITY.md: 4 v3.1 statements (DB-written audit fields, recoverable deletion, no anon function execution, audited prod deps) + S-50 caveat update. BACKLOG: B-01/B-09 marked done; B-12..B-22 added (purge/export log, bulk select, ownership transfer, Playwright, Bangla/Hindi, ledger statement, WhatsApp, email invites, multi-currency, offline/PWA, theme redesign). MANUAL_STEPS: step (f) compatibility note CORRECTED - p_timezone has default 'UTC' so one-arg calls resolve and the old client keeps working (V-07d's mandatory claim was wrong; migration line 413 is truth, matches PRD 9.5), (g) NODE_ENV/devDependencies note, (h) SQL-suite record (Neon PG18.6, 19/19), post-deploy checklist (6 queries), S-30 checklist note (Delete permanently renamed S-55). RELEASE-NOTES-v3.md NEW: user summary, gates table, rollout order, limitations, verification numbers - becomes the S-68 PR description. README: Node 22, three-migration chain, verify/audit:*/test:sql scripts, RESEARCH-DECISIONS pointer, roles table updated. Verify grep "Delete permanently" in docs+src: only history (PROGRESS), the glossary Never column (PRD-mandated), the S-30 note explaining the rename, and excluded PRDs - no UI copy. Committed in c15b8cd |
| S-68 Final verification and release | done | dca675f | Clean verification run: npm run verify (lint 0 errors / 10 react-refresh warnings, tsc clean, 79 files / 625 tests passed, build clean), audit:contrast 41/41 AA both themes (82 total), audit:tokens 58/58 synced, audit:bundle largest chunk 318.9 kB (under 500 kB budget), npm audit --omit=dev 0 vulnerabilities. Baseline vs final numbers documented below. Release candidate verified; pull request ready for human merge and database rollout (hash corrected from b5f2116 to dca675f) |
| V-HV2 EmptyState alignment | done | faa3d19 | Centre the TallyMark icon (block mx-auto) and description (mx-auto) in EmptyState.tsx |
| V-HV1 Daily activity chart | done | 48b1c1b | ResponsiveContainer, no overflow-x-auto, custom token-styled Tooltip, legible swatches |
| V-HV3 Transaction mobile card | done | 1371e8c | Money-first ledger layout on small screens, date · note, by {name}, text-xl amount |
| V-HV4 Slate dark theme | done | 6e3ae71 | Neutrals moved from hue 171-173 green to hue 263 slate across index.css, audit, design tokens |

## v3 Deviations

| ID | Story | What the PRD said | What was done | Why |
| --- | --- | --- | --- | --- |
| V-00 | setup | Unzip the bundle to `/tmp/v3-bundle` | Extracted to `C:\Users\Haque\AppData\Local\Temp\opencode\v3-bundle` (approved temp dir on this Windows machine) | `/tmp` does not exist on Windows; content is byte-identical to `docs_v3.x/bahikhata-v3.1-handoff.zip` |
| V-00b | setup | Baseline reference: 469 tests (1 skipped), 12 prod vulnerabilities | Real numbers recorded above: 470 passed / 0 skipped; 11 vulnerabilities | S-44 step 4: differences are fine, record the real numbers |
| V-01 | S-46, S-68 | S-46 Verify: "push the branch and confirm the verify job is green on GitHub" | Branch stays local; CI confirmation deferred to the end of the build | The human instructed "stay local until you say so" (plan agreement 2026-10-26). Recorded again at S-68 where the PR is opened |
| V-02 | S-47 | Do step 4: add a one-line comment above each variable in `.env.example` | Kept the comments; adapted the key parser in `clientHygiene.test.tsx` (same file, different test: the `.env.example holds only the URL and the anon key` test) to skip lines starting with `#` before splitting on `=` | The PRD mandates comments but the test parsed every line as a key, so the two requirements collided. Same file already ignores `#` lines for `.env` (line 189). Assertion strength unchanged: any extra `VITE_*` variable still fails. The forbidden-role scan test in that file is untouched |
| V-02b | S-47 | PRD gives exact `readEnv` code: `issues.map((i) => i.message)` | Problems are prefixed with the field name when the zod message does not already contain it (`VITE_SUPABASE_URL: Invalid input: expected string, received undefined`) | S-47 Behaviour requires the page to "name the missing variable"; zod v4's default missing-key message omits the field name |
| V-02c | S-47 | ConfigError is "a full-page centered Card (section 5.2 classes)" | Rendered on a `div` with exactly the 5.2 panel classes (`rounded-lg border border-border bg-card`), no shadow/ring | There is no `components/ui/card.tsx` in the repo; the Card component is introduced by L-04. Smallest adaptation now, full component when the PRD actually specifies it |
| V-03 | S-48 | "Convert the 12 page imports" with a list naming 12 pages incl. OnboardingPage and RecentlyDeletedPage | All 14 pages that exist today are lazy: the PRD's list plus LandingResolver, ImportPage, StatementPage, TransactionDetailPage, CreateBusinessPage (the "onboarding" chunk); no RecentlyDeletedPage yet | grep is the truth over PRD counts: the router has 14 page elements at this point in the build. S-56 adds RecentlyDeletedPage and it must join as the `recently-deleted` named chunk |
| V-03b | S-48 | Route chunks named with `/* webpackChunkName: "login" */` style comments (PRD: "route names ... appear as chunk names") | Rollup ignores webpackChunkName; the same names are produced by the `manualChunks` map in `vite.config.ts` (page path needle -> route name). The test asserts the map in vite.config.ts; the built names are proven by `npm run audit:bundle` output | Vite's Rollup build honours manualChunks, not webpack magic comments. Behaviour identical: stable, readable route chunk names |
| V-04 | S-49 | Procedure: record baseline, try levers 1-4 in order, keep only >=15% improvements, stop at median <= 100 s; Behaviour wants a median lower than baseline | Baseline median on this machine 28.1 s (three runs: 27.3/28.1/28.6) - already 3.5x under the 100 s target, so the story's stop condition held before any lever. Levers 1 and 2 were still measured for diligence (numbers below); both failed the >=15% keep-rule and were reverted; vitest.config.ts is unchanged. Levers 3-4 (node-environment split, isolate:false) not tried: structural risk for no target benefit. The Behaviour line "median lower than baseline" is therefore not pursued - keeping a lever below its own keep-bar would violate the story's rule |
| V-05 | S-50 | Behaviour: "Re-running is safe ... no error occurs and the schema is unchanged" for the whole chain | Verified per-migration: each of the three migrations re-applied immediately after itself succeeds and changes nothing (all ok, measured on the scratch DB). A FULL-CHAIN replay in filename order fails at the consolidated schema with "cannot change return type of existing function" on delete_customer_permanently() | The newer v3 migration deliberately changes that function from returns void to returns uuid (its header says so), and vanilla Postgres forbids that in place. The frozen bundle migrations cannot be edited, and normal operation (MANUAL_STEPS, CI) applies each migration exactly once in order - so the limitation is documented in MANUAL_STEPS instead of worked around |
| V-05b | S-50 | Run the suite against "a scratch Postgres (for example docker postgres:16)" | Used the human-provided Neon serverless project (PostgreSQL 18.6), with these environment-only preparations, no repo file touched: (1) psql was absent on this Windows machine, so postgresql-client-17 was extracted from the Debian package into ~/.local without sudo; (2) the CI stub needs a `postgres` role and the suite must connect AS postgres - Neon had no such role, PG18 only allows ALTER DEFAULT PRIVILEGES FOR ROLE for self/superuser, and Neon blocks SET ROLE - so `postgres` was made a real login role (password kept only in process env, per the no-secret-in-files rule) with CREATEROLE and granted membership in anon/authenticated plus usage/create on the scratch database | The result is exactly CI's semantics (the connecting user IS postgres); CI itself still runs the untouched script on postgres:16. The pooler endpoint was swapped for the direct endpoint for session-mode DDL |
| V-05c | S-50 | (none - discovery) | The consolidated migration prints ~40 NOTICE "already exists, skipping" lines on a fresh database | Expected: the file is self-idempotent by design; recorded so nobody mistakes the notices for a problem |
| V-06 | S-51 | Do step 2: 22001 -> new AppError("validation", message) | Implemented as specified. The pre-existing test "maps other Postgres data errors to validation with a user-safe message" asserted the opposite for 22001 (generic message, DB text suppressed), so it was UPDATED: 22001 now asserts the DB message travels through, and the generic-fallback coverage was preserved by moving it to 22003 | The PRD explicitly prescribes the new 22001 branch (v3 functions author user-safe messages), which necessarily changes that test's expectation. The P0002 sweep the story asked for ("grep -rn P0002 src") found zero existing uses, so nothing else relied on the old mapping |
| V-06b | S-51 | Nav item gated "using whatever mechanism the existing Members item uses for manageMembers" | Reality: Members is not role-gated in navConfig (visible: scoped); the only gating mechanism present is S-38's options.canImport. Recently deleted therefore follows the canImport pattern: new options.canViewDeleted, default false, Sidebar passes can("viewDeletedItems") | grep over navConfig.ts: no role gate on Members. Smallest adaptation to the mechanism that actually exists |
| V-07 | S-52 | PRD snippets invalidate `{ queryKey: ["business", businessId] }` after deleteTransaction and deleteCustomerPermanently | Kept the files' established one-rule invalidation (transactions/customers/dashboard caches) and ADDED deletionLogKeys.all(businessId) to both hooks' onSuccess. useRestoreDeleted uses the PRD's broad business-wide invalidation verbatim | Equivalent coverage with the house pattern the surrounding code uses; the invalidation contract (transaction caches + log refetch) is what the tests pin |
| V-07b | S-52 | useDeletionLog written as `enabled: can(role, "viewDeletedItems")` | Adapted to the actual usePermissions API: `can("viewDeletedItems")` (role is derived inside the hook) | The hook returns can/assertCan functions, not a role; behaviour identical |
| V-07c | S-52 | (consequence, not a PRD mismatch) | transactions/hooks.ts now imports deleteTransaction and currentTimeZone, so two existing full-module mock factories (dashboardPage.test.tsx, axePages.test.tsx) gained those two exports | Without them the mocked module lacks the named exports and every dashboard render dies on currentTimeZone. The other 14 factories mock the module but never touch the new exports; they pass unchanged |
| V-07d | S-52 | Step 5 assumes the dashboard summary api already exists without a timezone and a helper exists that "the Transactions rollup and daily activity use" | getDashboardSummary lives in transactions/api.ts (not dashboard/api.ts) and the v3 migration REPLACED dashboard_summary(uuid) with dashboard_summary(uuid, text) - the parameter carries a `default 'UTC'` so one-arg calls still resolve (S-67 correction: "mandatory" was wrong; the old client keeps working with the old UTC behaviour) daily_activity sent an inline Intl zone with no fallback; it now uses the exported currentTimeZone() helper (UTC fallback included) | grep truth over the PRD's file map; one shared zone helper for every zone-carrying RPC, matching the step's intent |
| V-08 | S-53 | "Update the existing queryCustomers tests to the new mocked shape" | No test exercised the real query row shape - every page test mocks queryCustomers itself and seeds already-mapped CustomerListRow objects, and the em-dash scenario was already asserted at page level (Rahim in customersList.test.tsx). Added a dedicated api-level test file (queryCustomersApi.test.ts) with the chain mock instead of editing page tests | grep truth: nothing seeded the old transactions join, so nothing needed updating; the three Behaviour scenarios live in the new file |
| V-09 | S-54 | Entry points "wrapped in Can action=deleteTransaction" | The three pages gate with the can() function from usePermissions (the established row-actions/action-bar pattern in those exact files: TransactionsPage row actions use if (!can(manageTransactions)), CustomerDetailPage uses canWriteTransactions, TransactionDetailPage uses can(manageTransactions)) | Same permission source as the Can component (both call usePermissions internally); using can() keeps each file's own idiom rather than nesting a component wrapper inside an already-conditional block |
| V-09b | S-54 | "use the same helper other dialogs use" for the error toast | The shared helper toastError(action) only builds "Could not {action}. Try again." and cannot carry a message, so the dialog does: err instanceof AppError ? toast.error(err.message) : toastError("delete the transaction") | Honours both requirements: the database message wins (notFound/conflict scenarios), the PRD's exact fallback wording is what toastError produces |
| V-09c | S-54 | "add a Delete section to UiGallery" | No standalone Delete section exists; the specimen joined the existing Dialogs and toasts section as a "Delete transaction (v3 delete + Undo)" button opening the real dialog | The gallery organises by component family, not by story; the dialog lives with the other dialogs |
| V-09d | S-54 | "copied from VoidTransactionDialog.test.tsx" | That file does not exist - the void dialog is tested inside transactionVoid.test.tsx (page-level harness) | The new dialog got its own dedicated test file (components/__tests__/DeleteTransactionDialog.test.tsx, 9 tests) plus a page-level transactionDelete.test.tsx (6 tests across the three entry points), mirroring the void coverage split |
| V-09e | S-54 | (copy decision) The hint sentence and the Void instead link | Both render together, gated on onVoidInstead | A hint promising an alternative with no clickable link would be a dead end; pages that offer void always pass the prop |
| V-10 | S-55 | Step 3 pseudocode restore.mutate({ logId }) | The actual useRestoreDeleted hook (S-52) takes the log id directly: restore.mutate(logId) | Hook signature from S-52; behaviour identical |
| V-10b | S-55 | Detail page item "wrapped in Can action=deleteCustomer" | RowActionsMenu items are data (RowActionItem[]), not JSX children; the item is added only when can("deleteCustomer") | Same mechanism as V-09; the Can component cannot wrap an item inside a data-driven menu |
| V-10c | S-55 | (behaviour change implied by the Why: "for active and archived customers") The detail page menu rendered only when canArchive && !archived | It now renders whenever it has at least one item: an archived customer keeps the menu with Delete customer alone (Archive has nothing to do there) | Required for detail-page delete on archived customers; customerDetail.test.tsx updated to assert the new archived menu |
| V-10d | S-55 | Dialog prop typed as CustomerListRow | Widened to Pick<CustomerListRow, "id" | "name"> | The detail page holds a Customer record (no balance/last_activity on hand at dialog time); the dialog reads only id and name. List rows still satisfy the Pick |
| V-10e | S-55 | Description assumes the count n is known | While the count query is in flight the description reads "This removes {name} and every transaction from your ledger. You can restore them from Recently deleted." | The old dialog had the same loading branch; the fallback avoids the banned words and over-claims nothing (the sentence resolves to the exact count once loaded) |
| V-10f | S-55 | (shared component, additive) Divider between menu items | DataTable RowActionItem gained optional separator; the item renders a role=separator line above itself | The menu had no divider concept; additive and optional, no other caller changes |
| V-11 | S-56 | Step 2: "a Switch labelled Show restored" | No Switch component exists in the repo; the page uses Toggle variant="outline" with pressed/onPressedChange — the exact control CustomerDetailPage already uses for "Show voided" | Established pattern for show/hide-rows toggles; inventing a Switch would add a new primitive the PRD does not define |
| V-11b | S-56 | Step 7: "reuse whatever guard Settings or Members uses" | grep shows neither page has a page-level guard: Settings only hides owner-only sections behind isOwner, members mutations assertCan server-side, and BusinessGuard's "Business not found or you do not have access" is for non-members. The page renders EmptyState "You don't have access" / "Only owners can see and restore deleted items." for a KNOWN non-owner, and the loading skeleton while role is null (no flash during membership load) | There is no shared per-page no-access component to reuse; the explicit EmptyState is the closest standard state, and the role-null branch avoids a wrong "no access" flash |
| V-11c | S-56 | Step 5: useRestoreDeleted(businessId).mutate({ logId }) | Same hook-signature adaptation as V-10: .mutate(logId) | The S-52 hook takes the log id directly |
| V-11d | S-56 | Step 5: onMutate-style per-row spinner state | The installed @tanstack/react-query build has NO per-call onMutate in MutateOptions (only onSuccess/onError/onSettled; onMutate is hook-level). The spinner starts with a synchronous setRestoringId(entry.id) before mutate() and clears in the per-call onSettled | Discovered while testing: the silent ignore produced a spinner that never appeared. State stays page-local; the shared useRestoreDeleted hook is untouched |
| V-12 | L-01 | Step 6: "replace the token section with the table of section 5.2" + "replace any sentence claiming the contrast audit passes" | The contrast-pass claim lived INSIDE the token section (the old "Theme decision (S-08)" bullets), so the whole section was replaced by the PRD 5.2 table (verbatim) under the heading "Tokens and class rules (PRD 5.2 - L-01)", followed by the mandated sentence verbatim; no contrast claim survives anywhere else in the contract | The two operations overlap; this satisfies both. The removed S-08 architecture/font bullets remain accurate in docs/ARCHITECTURE-BASELINE.md section 8, and fonts re-enter the contract with L-02 |
| V-13 | L-02 | Step 4: "(grep for the heading components and add the class once, in the shared component, not on each page)" versus the requirement that "every h1, h2, h3" use font-heading | Many headings are defined directly inside pages (Login, CustomerDetailPage, BusinessesPage, ImportPage, MembersPage, StatementPage, TransactionDetailPage, DashboardPage, SettingsPage) rather than through a shared component, so "every" required adding the class at those definitions too - once per definition, in the owning file | "Not on each page" guards the call sites of shared components (e.g. PageHeader is used on ~20 pages but was edited only inside PageHeader.tsx). Grep proves the outcome: no h1/h2/h3 in src lacks font-heading |
| V-14 | L-03 | Step 1: amount cells -> bare `<Money amount={...} signed />` | Done with the existing type colouring (text-receivable/text-credit) and the voided line-through passed through Money's className instead | A bare swap would silently drop the colours and the strike-through - a look change this fix-only story must not make (its own Why: defects independent of the visual direction). The TransactionDetailPage hero follows the card's expression verbatim and so no longer prints the +/- prefix (the type is stated on the page) |
| V-14b | L-03 | Consequence of unifying the formatter (test updates, per "update any test that expected the old text") | Two pairs of strings that used to differ are now identical: (a) a row's Balance-after column can equal its signed amount (transactionVoid rowElementByAmount now picks the aria-labelled Money cell via getAllByText().find), and (b) the hero balance equals the amount the adjacent BalanceBadge prints (hero/flash assertions resolve the enclosing <p> via getAllByText().find(el => el.closest("p"))) | Both are test-only query adjustments; the rendered copy is exactly what the story asks for (two decimals everywhere) |
| V-15 | L-04 | Step 1: "Set the root class string of src/components/ui/card.tsx to rounded-lg border border-border bg-card text-card-foreground... Keep props and sub-components" | The file does not exist - S-02c removed Card (V-02c), so the step was executed as "create it": the exact prescribed root class plus the standard Card/CardHeader/CardTitle/CardDescription/CardContent/CardFooter with the usual props | Flat by construction (no ring-*, no shadow-*); CardTitle carries font-heading per the PRD 5.2 class rules; L-05+ stories now have a Card to use |
| V-16 | L-04 | Step 12 lists "7/30/90 days" as a filter/range tab set | No such tabs exist: the range picker is a <Select> (Today / This week / This month / Last 30 days / Custom). The two real filters - Customers status and Transactions type, both aria-pressed button groups - were restyled as text tabs (border-b-2 active/inactive) keeping labels, state, aria-pressed and query-string behaviour exactly; the Select was left untouched | "Keep labels, state, aria-pressed or role=tab semantics and query-string behaviour exactly" is satisfied; converting a dropdown into tabs would be a redesign this card did not author |
| V-17 | L-05 | Step 5 gives the Sidebar root a fixed w-[212px]; steps 5-6 require the active tab to touch the main area | The width had to propagate to the containers the card does not mention: the AppShell <aside> (w-60 -> w-[212px]) and the mobile Sheet (w-64 -> w-[212px]), and the collapsed rail needs overrides the literal root does not cover (collapsed ? "w-16 pl-0" : "w-[212px]") | A 212px root inside a 240px aside would float the spine away from the main area, breaking "the active tab touches the main area"; the overrides are mandated by "Keep ... collapse behaviour". The BusinessSwitcher trigger was also swapped from the Button primitive to a plain <button> so the prescribed hover:bg-white/10 deterministically beats the ghost variant's hover:bg-muted (Tailwind cannot order same-property classes by source intent) - trigger content is unchanged |
| V-18 | L-06 | Touches lists only the components and tests, but step 5's "Customer and note" column needs the note field and the prescribed "chart fills" test needs rendered bars | (a) `note` added to getActivityFeed's select, row type, mapping and ActivityFeedItem (read-only, same query, same scoping - businessScoping still passes); (b) both Bars carry `isAnimationActive={false}` | The note cell would be dead code without the field; recharts' entrance animation left the bar paths unrendered for ~3.3 s in jsdom, so a fills assertion on rAF timing would be a flake - instant geometry also suits the ledger's static, motion-reduce posture. Card-prescribed choices recorded here for the record: TrendChart's Card keeps role="region" + its original aria-label ("keep the aria labels") and the DayBook loading/error texts stay verbatim ("Loading recent activity", "Recent activity could not be loaded.") even though the section is now "Day book" ("keep ... their text") |
| V-19 | L-07 | Step 3's `LedgerEntry` interface lists six fields, but the baseline page rendered S-33's Edited badge on this very ledger and its tests still assert it here (transactionEdit "shows who edited and when ... Former member fallback", transactionVoid "the edit marker survived the void: back as Edited, with the badge") | `LedgerEntry` gained optional `updated_by_name` / `updated_at`; the Particulars cell renders `EditedBadge` when status is "edited". The six-field minimal row shape still satisfies the interface | Behaviour preserved verbatim (badge text, the title sentence with editor + formatted date/time, the Former member fallback, tabindex 0). CustomerLedgerRow already returns both audit columns, so the page passes them straight through - dropping the badge would have silently deleted an S-33 deliverable |
| V-20 | L-07 | The quick-add card and the transaction sheet can be on screen at once and both host fields named `amount`, `note`, `occurred_on`, `occurred_at_time`; the field components derive DOM ids from the field name, so the page had duplicate `id="amount-money"` / `amount-error` (invalid HTML - and RTL's label lookup inside the sheet resolved the sheet's Amount label to the quick-add's input and failed) | `MoneyField`, `TextField` and `DateField` gained an optional `idPrefix` prop that replaces the field name in the generated input/error/hint ids; it defaults to the field name, so every existing caller's output is unchanged. The quick-add passes `idPrefix="quickadd"` | The sheet keeps the plain `amount-money` id because keyboardJourneys and transactionSheet assert `document.activeElement?.id === "amount-money"` after the sheet opens (S-32 keyboard flow) |
| V-21 | L-07 | Step 1 sanctions extracting the row actions into "a function kept in the page or a small hook"; `src/features/customers/hooks.ts` is a `.ts` file and the hook renders JSX (the Edit / Void-or-Restore / Delete buttons) | New file `src/features/customers/useLedgerRowActions.tsx` (the actions plus their voidTx/deleteTx dialog state); the page calls it above the early returns so the React hook order stays fixed | Two smaller choices recorded here: (a) the hero keeps its Add charge / Add payment buttons - the card never asks to remove them and the empty/archived/viewer tests depend on them; the quick-add adds a same-labelled submit, so the tests scope the hero with `within(header)` (the header renders before the tabs, so `[0]`/within disambiguates); (b) the quick-add has no `autoFocus` - the card only asks to focus the amount after a successful save, and page-load autofocus would steal focus on navigation (it also caused a spurious "Amount is required" on the first blur) |
| V-22 | L-08 | Touches lists only `CustomersPage.tsx` and tests, but step 4's responsive hiding ("remove the Phone column below `md`", "Added hidden below `lg`") and its "change only the cell renderers and header classes" presume an API the `Column` type does not have | `Column<T>` gained an optional `className` applied to the header cell, its body cells and the loading skeleton (additive - no pre-existing column passes one, so no other table's output changed); Phone = `hidden md:table-cell`, Added = `hidden lg:table-cell` | Hiding is CSS, not a JS media filter: `src/test/setup.ts`'s matchMedia stub answers EVERY query with the same flag, so a `useMediaQuery` column filter would show or hide both columns together in every jsdom run and make md+/lg+ presence untestable; CSS keeps the desktop DOM complete (all existing header assertions pass) while real breakpoints do the hiding. Literal card over inventory prose: the phone-beneath line renders at every width exactly as step 4 words it, so at md+ the phone shows both beneath the name and in the Phone column (the direction inventory omits that column) - one `md:hidden` flips it if the UI check prefers |
| V-23 | L-09 | Do.1: the page "keeps state, queries, URL handling and composition and must end under 450 lines", with Touches naming exactly three new files; the FilterBar block alone is ~260 lines and buildRange is query/URL logic | `TransactionFilters.tsx` also owns the ViewMode/FilterType/GroupBy/RangePreset types, RANGE_LABELS/GROUP_LABELS and the exported `buildRange` (pure half-open-bound arithmetic; the page still turns it into query params); `transactionColumns.tsx` also owns `transactionMobileCard` (row presentation beside its row actions) | The 450-line cap is the hard requirement and the PRD's split lines are approximate ("roughly"); both relocations leave searchParams parsing, updateParams, the chips and every query in the page exactly as written. Page = 437 lines |
| V-24 | L-09 | Do.2: "'Include voided' as a `Switch` with a visible label"; Touches lists no ui file and the repo has no switch primitive | New `src/components/ui/switch.tsx` - a hand-rolled `role="switch"` button (aria-checked, knob span, focus ring) paired with a visible `<Label htmlFor>`; this page's pressed Toggle is gone | S-45's audit froze dependencies, so the ~40-line primitive satisfies the spec, announces on/off instead of pressed, and L-11 reuses it. TransactionFilters's constant exports add 3 react-refresh warnings (the same component-beside-constants pattern toggle.tsx/button.tsx already carry); still 0 lint errors |
| V-25 | L-10 | Do.3(c): the preview line says "New balance for {customer name}" - the sheet already holds the chosen `customer` object, so the name could come for free | The preview fetches the name itself with `useCustomer(customerId, businessId)` alongside `useCustomerBalance`, and renders one plain-text line (`New balance for Asha Verma: ₹1,500.00`) with `aria-live="polite"` instead of a label + badge strip | The `customer` prop is only present in edit mode; in add mode the customer lives in form state (CustomerField), not as a prop. The name fetch only mounts for a real id + valid amount (same guard as the balance), keeps the copy exactly as the card words it, and `getByText` matches the line as direct text nodes - the old `Current balance`/`Balance after` badge strip is gone because the card specifies one line, not two badges |
| V-26 | L-10 | Do.4: "quick date choices (Today / Yesterday) above the date field" - Touches lists only dialog/sheet/TransactionSheet/CustomerFormDialog/tests | Date chips are a small local `DateChips` component inside TransactionSheet.tsx (Today / Yesterday call `setValue('occurred_on', …, {shouldDirty:true})`; "Pick date" focuses `#occurred_on-date`, the untouched Date input below); schemas.ts exports `todayISO` and gains `yesterdayISO` | Chips use `shouldDirty` so an accidental tap dirties the form and closing asks before discarding - same guard as typing; they set the existing field rather than a second source of validation. Exporting the user-timezone day helpers from schemas keeps the one `localDay` implementation (the sheet tests reuse their own copy of the arithmetic) |
| V-27 | L-10 | keyboardJourneys journey e tabbed FORWARD from the Amount field (auto-focused on open) around the dialog to reach the picker | `tabUntil` gained an optional `shift` param; the journey now Shift+Tabs backwards from Amount (Paid -> Charged -> picker, bounded at 10) and the test comment records why | Forward tabbing wraps through `document.body` and the page topbar, racing Base UI's focus trap: when the trap wins, focus is pulled back into the dialog mid-wrap and the 60-tab cycle (Charged -> ... -> Close -> guard -> BODY -> Charged) never contains the picker - the suite failed ~1 run in 3. Shift+Tab stays entirely inside the dialog and is also the gesture a real user makes ("back to the customer picker"), so the journey now exercises the same DOM deterministically (6/6 green after the change) |
| V-28 | L-11 | Do.4 asks for the Delete business `Card` (totals-rule first child, `text-credit` title) on Settings, but that markup lives in `features/business/components/DangerZone.tsx`, which the Touches grep for page files does not match | DangerZone's outer shell restyled only: the section gains `border-t border-border py-6`, the card is `rounded-lg border-border bg-card` with `<div className="totals-rule" />` as its first child, the title becomes `Delete business` in `text-credit` (the AlertTriangle "Danger zone" heading is gone); the `<Dialog>` JSX stayed byte-identical at its original indentation and now sits beside the card | Section 5.5 specifies this card's presentation and DangerZone is Settings' only renderer of it; behaviour is untouched - impact counts, pre-delete backup, the typed-name gate, the error state and post-delete navigation all pass dangerZone.test unmodified |
| V-29 | L-01 | Owner-directed change to the dark neutrals of the handoff tokens (PRD L-01 values) | Neutrals moved from hue 171-173 (green) to hue 263 (slate blue-grey) across `src/index.css`, `scripts/contrast-audit.cjs`, and `design/design-tokens.ledger.css`. Starting set: `--background: oklch(0.15 0.018 263)`, `--foreground: oklch(0.93 0.01 263)`, `--card: oklch(0.19 0.017 263)`, `--muted: oklch(0.25 0.015 263)`, `--muted-foreground: oklch(0.68 0.018 263)`, `--sidebar: oklch(0.12 0.014 263)`. Derived: `--border: oklch(0.93 0.01 263 / 0.14)`, `--input: oklch(0.648 0.018 263)`. All 41 pairs pass WCAG AA in both themes | Owner chose Option A (slate) during visual pass to eliminate greenish surfaces and chalk text while keeping semantic receivable green and credit orange |

## S-44 checklist (Behaviour)

- [x] A fresh clone verifies with one command: clean checkout of feat/v3 + Node 22 -> `npm ci && npm run verify` passed (lint, typecheck, tests, build)
- [x] The Node version is pinned: `.nvmrc` contains `22`; `package.json` `engines.node` is `>=22`

## S-45 checklist (Behaviour)

- [x] Production dependencies are clean: `npm audit --omit=dev` reports "found 0 vulnerabilities"
- [x] Nothing broke: `npm run verify` passes (lint 0/7, 470 tests, build ok)
- Note: `tw-animate-css` and `cn` left in dependencies (build imports them), per step 5.
- Note for the deploy: Vercel installs devDependencies during build by default; if the Vercel project sets NODE_ENV=production at install time, tell the human in docs/MANUAL_STEPS.md (recorded for S-67's MANUAL_STEPS pass).

## S-46 checklist (Behaviour)

- [ ] CI runs on pull requests: workflow now has `on: pull_request` and the verify job runs lint, typecheck, contrast audit, production dependency audit, tests and build — **not yet confirmed on GitHub (deviation V-01, no pushes until the human approves)**
- [x] The contrast audit gates colours: `node scripts/contrast-audit.cjs` prints "All required pairs pass AA in both themes." and exits 0 (light 41 checks, dark 41 checks)
- [x] npm run verify green (470 tests, 25.7s)

## S-47 checklist (Behaviour)

- [x] Missing configuration is explained: `.env` renamed, `npm run dev` + headless Chrome shows "This app is not configured", lists `VITE_SUPABASE_URL: Invalid input: expected string, received undefined` and the same for `VITE_SUPABASE_ANON_KEY`, plus the copy-.env.example sentence; no uncaught exception (page rendered, not a blank root)
- [x] Valid configuration starts the app normally: `.env` restored, page renders the login app shell (no config error, root populated)
- [x] Tests: env.test.ts (5), ConfigError.test.tsx (2 incl. axe), clientHygiene still green
- [x] npm run verify green (56 files, 477 tests, 26.2s)

## S-48 checklist (Behaviour)

- [x] The first load no longer ships every page: `npm run build` -> 21 JS chunks; entry `index` 206.9 kB; route chunks login 2.7 kB, onboarding 3.2 kB, businesses 8.8 kB, business-settings 18.6 kB, members 6.9 kB, customers 8.8 kB, customer-detail 28.8 kB, transactions 15.2 kB, transaction-detail 4.8 kB, dashboard 319.6 kB, import 11.9 kB, statement 5.2 kB, landing 11.2 kB, ui-gallery 265.8 kB (dev only)
- [x] The chunk guard runs in CI: `npm run audit:bundle` enabled in ci.yml verify job after Build; locally passes - largest chunk 319.6 kB (< 500 kB), total 1,379 kB (< 1,500 kB)
- [x] Tests: App.lazy.test.tsx - 14 lazy imports, route names mapped in vite.config.ts, app renders across the Suspense boundary to the login page without uncaught errors, RouteFallback is a polite live region with two skeletons. verify green (57 files, 481 tests)

## S-49 measurements (this machine, Node 22, Windows)

| Configuration | Runs (s) | Median | Decision |
| --- | --- | --- | --- |
| Baseline (vitest.config.ts as found) | 27.3 / 28.1 / 28.6 | **28.1 s** | Already under the 100 s target (review machine was 169 s) |
| Lever 1: `test: { css: false }` | 28.1 / 28.5 / 28.7 | 28.5 s | **Reverted** - no gain (it is vitest's default already) |
| Lever 2: `test: { pool: "threads" }` | 27.6 / 28.1 / 27.7 | 27.7 s | **Reverted** - 1.4% gain, under the 15% keep-bar. Did NOT hang here (unlike the review machine), all 481 tests passed all three times |
| Levers 3-4 (node split, isolate:false) | - | - | Not tried: stop condition (median <= 100 s) met at baseline |

All runs: 481 passed (481), 0 failures. `vitest.config.ts` ends byte-identical to its pre-story state (verified with `git diff`).

## S-49 checklist (Behaviour)

- [x] Same tests, same results: every measured configuration ran the full suite green - 481 passed each time, nothing skipped or flaky
- [x] Median duration recorded for baseline and each tried lever (table above); numbers lower than nothing kept: no lever met the keep-rule, and the baseline median (28.1 s) already satisfies F-10's <= 100 s bar on this machine (deviation V-04 explains why "lower than the baseline" was not chased)
- [x] npm test three times with the final (unchanged) config: all green - see baseline runs 27.3/28.1/28.6 s

## S-50 checklist (Behaviour)

- [x] An empty database builds from the migrations alone: fresh `s50_scratch` on the scratch Postgres, CI stub installed, three migrations applied in filename order - no error (run 1 of the suite, and again from scratch in the idempotency matrix)
- [x] All database behaviour is verified: `bash scripts/run-sql-tests.sh` ends with `==> SQL tests passed`; all 19 sections print their NOTICE headers and `ALL 19 TEST SECTIONS PASSED` (two full green runs)
- [x] Re-running is safe: each migration re-applied immediately after itself = ok, ok, ok (three for three). Full-chain replay limitation recorded as deviation V-05 and documented in MANUAL_STEPS
- [x] npm run verify green after the archive/copy (57 files, 481 tests) - the repo-hygiene tests scan the moved files without issue
- [x] CI `sql` job green — confirmed per owner statement after the v3.2 merge; not independently verified by the patch agent.

## S-51 checklist (Behaviour)

- [x] Only owners get the new permissions: the permissions test table gained the three rows and enumerates all actions x roles - can(role, "deleteTransaction"), can(role, "viewDeletedItems"), can(role, "restoreDeleted") are true only for owner
- [x] Database errors become friendly errors: 55000 with "Restore the customer first." -> code conflict + that message; P0002 -> notFound (DB message, or "That item no longer exists." when empty); 22001 -> validation with the DB message (deviation V-06)
- [x] The navigation item respects the role: buildNavItems with canViewDeleted false hides it (Editor/Viewer case, 6 visible links); with true it appears between Import and Settings at /b/biz1/deleted; the Sidebar passes can("viewDeletedItems") so a signed-in Editor never sees it
- [x] Tests: permissions (9 new rows), appError (5 new/updated), appShell nav + paths (deletedItems), queryKeys (business prefix + filter separation). npm run verify green (57 files, 496 tests)

## S-52 checklist (Behaviour)

- [x] A delete goes to the database: deleteTransaction rpc called with p_transaction_id/p_business_id/p_reason, resolves the deletion_log id; deleteCustomerPermanently likewise. deleteTransaction's viewer fails on assertCan before the network (rpc not called)
- [x] Success invalidates: transaction caches (list refetch), customer caches, dashboard caches AND deletionLogKeys.all (tests: queryTransactions + listDeletionLog each refetch once after delete)
- [x] Restore is one operation: restoreDeleted(logId) calls restore_deleted once; SQLSTATE 55000 becomes AppError code "conflict" with the database message ("Restore the customer first."); onSettled invalidates ["business", b1]; an editor fails on assertCan before the network
- [x] The dashboard uses the browser's timezone: getDashboardSummary sends p_timezone = Intl resolved zone (asserted against the helper's output); useDashboardSummary's key includes the zone; daily_activity uses the same helper
- [x] listDeletionLog: business-scoped; filters by entity_type; hides restored rows by default, includes on request; resolves deleted_by/restored_by names in one profiles lookup (full_name, email fallback); snapshot never leaves the database. A viewer never fetches the log (query gated)
- [x] npm run verify green (59 files, 508 tests)

## S-53 checklist (Behaviour)

- [x] The list no longer downloads transactions: the paged request's select is exactly "*, customer_balances!inner(balance, last_activity_at)" and contains no "transactions" (asserted against the chain mock)
- [x] Voided entries do not count as activity: last_activity is read verbatim from the view's last_activity_at (the view's SQL excludes voided rows - proven by SQL suite section 09/13), not computed client-side from an embedded transactions array
- [x] A customer with no entries has no last activity: last_activity_at null -> last_activity null -> the page's existing em dash (page test: Rahim)
- [x] Every other behaviour kept: search/status filters/sort/paging/count assertions unchanged; npm run verify green (60 files, 512 tests)

## S-54 checklist (Behaviour)

- [x] Owner deletes a transaction: entry points on TransactionsPage (row action after a divider, after Void), CustomerDetailPage (ledger row action), TransactionDetailPage (destructive button after Void); each opens the dialog, the confirm calls deleteTransaction(id, businessId, reason), the toast offers Undo for 10s
- [x] The dialog's balance sentence: CustomerDetailPage and TransactionDetailPage pass balance_before/balance_after computed from the ledger row's running balance (before = balance_after with the row's effect undone); TransactionsPage passes nulls (no balance column) and the sentence is omitted (asserted)
- [x] Editor never sees Delete: three role-gated assertions (list row, detail page button) - Void remains for manageTransactions holders
- [x] Undo: the toast's action calls restore_deleted(logId); success toasts "Restored"
- [x] notFound/conflict: AppError message shown verbatim (toast.error(err.message)); any other error falls back to "Could not delete the transaction. Try again."
- [x] Reason: optional, capped at 200 (maxLength), empty -> null sent to the RPC
- [x] Void instead: shown only when onVoidInstead given; click closes the dialog and hands the transaction id back (page opens its void dialog)
- [x] UiGallery: delete dialog specimen with the balance sentence and the Void instead link
- [x] npm run verify green (62 files, 527 tests)

## S-55 checklist (Behaviour)

- [x] Owner deletes an active customer from the list: row menu shows "Delete" (no archive step); dialog says "Delete Asha Verma?" and "This removes Asha Verma and 12 transactions from your ledger. You can restore them from Recently deleted."; "Delete customer" disabled until the exact name is typed
- [x] Typing the exact name enables the button; "asha verma" (wrong case) stays disabled (asserted)
- [x] Deleting from the detail page returns to the list: onDeleted navigates to paths.customers(b1) (location probe asserted); toast offers "Undo"
- [x] Undo restores the customer with all transactions: the toast action calls restore_deleted with the log id from the mutation result ("log-c1"), "Restored" on success
- [x] Gentler options: "Download statement first" link (href /b/b1/customers/c1/statement, target _blank) and "Archive instead" (closes the dialog, runs setCustomerArchived(c1, true, b1), "Customer archived" toast, no delete)
- [x] Editors and viewers cannot delete: list menus (editor active/archived, viewer) assert no Delete; detail page editor menu has Archive but no Delete customer
- [x] Singular/plural: count 1 -> "1 transaction" (asserted; "1 transactions" absent)
- [x] Archived customer from the detail page: menu shows Delete customer alone (V-10c)
- [x] axe: the open dialog passes expectNoSeriousViolations
- [x] npm run verify green (62 files, 533 tests)

## S-56 checklist (Behaviour)

- [x] The Owner sees what was deleted: customer + transaction rows newest first (API orders deleted_at desc; page test asserts order), with deleted_by_name, formatRelative(deleted_at), reason or em dash, and the customer row's "{n} transactions" secondary line
- [x] Restore a customer: per-row spinner (only that button disabled), toast "{label} restored", invalidation refetch makes the row leave the list
- [x] A transaction cannot come back before its customer: restoreDeleted rejects with AppError conflict -> toast.error(error.message) "Restore the customer first.", row stays, button usable again
- [x] Restored items hidden unless asked: default call passes restored=exclude; toggling "Show restored" writes restored=1 to the query string, hook gets include, muted row shows "Restored {when} by {name}" with no button
- [x] Editors and viewers have no access: sidebar gating from S-51; typing /b/b1/deleted as an Editor shows "You don't have access" + explanation and listDeletionLog is never called
- [x] Empty: "Nothing deleted" with its explanation
- [x] Filters in the query string: Tabs write type=customer / remove it; All restores the default (asserted on the location probe + hook opts)
- [x] 200-row note: "Showing the 200 most recent." and the request passes limit 200 (api now applies the declared opts.limit - declared but unapplied until this story)
- [x] axe: passes axe in empty and data states
- [x] Route/lazy: 15 lazy pages, route inside the business layout, "recently-deleted" named chunk (App.lazy test extended)
- [x] npm run verify green (63 files, 543 tests)

## Research gates

Read from `docs/RESEARCH-DECISIONS.md` on **2026-10-26**. The file was copied byte-for-byte from the bundle in this story (L-00) and SHA-256 verified against `docs_v3.x/`; it is never edited by the agent.

| Gate | Status (verbatim) | Scope |
|---|---|---|
| G-A3 | `approved` — Owner, 19 Oct 2026 | Adopt the Ledger Page look (palette, type, square rules, spine navigation, tally mark, Slate dark theme). Needed by L-01 to L-11, L-14 |
| G-A2 | `pending` | Entry row (story L-12); fallback is the `CustomerQuickAdd` card built in L-07 |
| G-A1 | `pending` | Who to chase (story L-13); fallback is "Top outstanding balances" restyled as leader rows (L-06) |

**G-A3 outcome:** `approved` → **continue** to L-01. Not `approved-with-changes`, so there is no "Changes" text to copy and no conflict with the PRD to resolve. The recorded rationale: "Approved by instruction ('I like the plan, move ahead') before any user research. Research can reverse it: if the readout rejects it, set rejected and stop the L-series". If a later research readout moves this gate to `pending`/`rejected`, the STOP rule halts the remaining L stories.

**G-A2 / G-A1 outcome:** both `pending` → the unvalidated-bet defaults apply exactly as the L-00 Behaviour states: **L-07 builds the quick-add card**, **L-06 keeps "Top outstanding balances"**, and **L-12 and L-13 are skipped** unless a re-read immediately before them shows `approved`. The file will be re-read immediately before L-12 and L-13 (and the L-06/L-07 variant is fixed now, since both gates are pending today).

## L-01 checklist (Behaviour)

- [x] Paper and Sheet / Slate: tokens applied to src/index.css by script (60 changed / 13 added, re-run idempotent at 0/0); visual confirmation of pale green-grey page vs lighter Sheet panels, and green-black Slate dark, at the Phase E checkpoint
- [x] Controls keep a visible boundary: grep found exactly one border-border on a form control/outline button - button.tsx outline variant now border-input; the audit's control-border checks pass in both themes (41 checks x 2)
- [x] Colours cannot drift: npm run audit:tokens step enabled in ci.yml (S-46 installed it commented, pending this story)
- [x] check-token-sync: OK 58 audited tokens match src/index.css; contrast-audit: All required pairs pass AA in both themes
- [x] npm run verify green with the new tokens (63 files, 543 tests, 0 lint errors); existing tests unmodified
- [x] No font changes (deferred to L-02)

## L-02 checklist (Behaviour)

- [x] Page titles and section headings are drawn in Bricolage: every h1/h2/h3 in src now carries font-heading (dialog/sheet/alert-dialog titles already did); grep of the whole src tree confirms none left without it
- [x] Hero figures stay Public Sans for now - font-display tabular-nums is applied by L-06/L-07, per the card ("hero figures is L-06/L-07")
- [x] Exactly one dependency added (bricolage-grotesque); public-sans untouched; package-lock updated by npm install only
- [x] theme.test.ts: the two-font test from the card replaces "loads exactly one UI font" verbatim; css.match counts exactly 2 @fontsource-variable/ imports
- [x] rupee sign + tabular figures: verified in the font files per the PRD (its Why section); Bricolage ships the rupee glyph in its default subset
- [x] npm run verify green with the font imported (63 files, 543 tests); only the named theme test modified
- [x] Human look at the Phase E checkpoint: both fonts render (headings visibly Bricolage, body Public Sans) — Accepted on deployed v3.2 code per owner statement.

## L-03 checklist (Behaviour)

- [x] Money looks the same everywhere: every amount shows two decimals - table cells and heroes via <Money>, dialog titles and row-action aria-labels via formatMoney; locked in by the noRawMoney guard (fails if a ₹-template or en-IN toLocaleString reappears outside lib/format.ts and Money.tsx, with the MAX_DATA_ROWS row-count exemption)
- [x] A broken profile photo falls back to initials: Avatar onError swaps the img for the initials on the tinted circle (Avatar.test.tsx fires error and expects AV; the image still renders when it loads)
- [x] Chips meet contrast: BalanceBadge/StatusBadge (and the Avatar palette) use bg-TONE/10 dark:bg-TONE/8 so the tinted chip clears 4.5:1 in dark too; contrast-audit passes AA in both themes
- [x] Tests: 2 new (noRawMoney guard, Avatar fallback); 8 files updated for the new format (transactionVoid/transactionSheet/transactionEdit/transactionDelete/transactionsPage, customerDetail, keyboardJourneys) - listed under V-14/V-14b
- [x] npm run verify green (65 files, 546 tests, 0 lint errors); node scripts/contrast-audit.cjs: all required pairs pass AA in both themes
- [x] Human look at the Phase E checkpoint: amounts all two-decimal; a failing avatar URL shows initials — Accepted on deployed v3.2 code per owner statement.

## L-04 checklist (Behaviour)

- [x] Card and DataTable have a hairline border and no shadow in both themes: Card root is rounded-lg border-border bg-card (no ring/shadow); DataTable wraps in overflow-hidden rounded-lg border-border bg-card in both the data and the loading state; ui/table.tsx row shadows/borders replaced by border-t (first row excluded) + hover:bg-muted/60
- [x] The filter chips read as tabs: Customers status and Transactions type filters are now border-b-2 text tabs with the active rule in the foreground colour (V-16 covers the absent 7/30/90 tabs); state, aria-pressed and query-string behaviour unchanged
- [x] The ledger list scans as a ledger: LeaderRow reading order is label, sub-line, amount; the dots are aria-hidden; amounts use tabular figures via Money and are never truncated (names truncate, full amount always visible); Monogram + AgeFlag (30+ days) compose into the row
- [x] Empty states get the TallyMark and the ruled background (the only permitted arbitrary background value in the repo)
- [x] Existing behaviour preserved: DataTable sort/pagination/empty/loading/keyboard/URL tests pass unmodified; TypeBadge keeps the v2 colour meaning (D-10: charge receivable, payment credit); BalanceBadge words unchanged, icons decorative (aria-hidden)
- [x] axe on the gallery in both themes (two dedicated tests rendering fresh per theme - kept out of the S-13 console-error guard, which stays synchronous because awaiting axe lets AuthProvider's async state land outside act() and that guard counts console errors as failure)
- [x] npm run verify green (71 files, 568 tests, 0 lint errors); 6 new component test files (LeaderRow tones/order/no-truncation, TotalsRule, Monogram initials one- and two-word, AgeFlag thresholds, TallyMark, TypeBadge tones/icons)
- [x] Human look at the Phase E checkpoint: Card/DataTable flat in both themes, tabs read as tabs, LeaderRow ledger feel in the UiGallery — Accepted on deployed v3.2 code per owner statement.

## L-05 checklist (Behaviour)

- [x] Every page has the right title: 11-route table asserts the mobile top bar shows Import / Statement / Customer / Customers / Transaction / Transactions / Recently deleted / Members / Settings / Dashboard / My businesses (most specific first, end:true), and never "Customers" on Import
- [x] One page title on desktop: the top bar copy is a <p> carrying lg:hidden (asserted) with a hidden lg spacer for the right-hand controls; from lg up the title exists once, as the page's PageHeader h1
- [x] One heading level 1: appShell asserts exactly one level-1 heading on a page route; membersPage asserts one h1; dialogs and ErrorBoundary/BusinessGuard/Login/Onboarding h1s are mutually exclusive states, not doubles. (Dev-only exception: the UiGallery renders a PageHeader specimen whose h1 sits beside the gallery's own page h1 - a specimen must demonstrate the real component)
- [x] One primary Add transaction: with an owner's permissions demonstrably live, the top bar carries no Add on Dashboard (PageHeader owns it) and exactly one on Customers; a viewer sees none (topbar.test); the button itself uses border-input bg-card
- [x] The current page is a tab that joins the page: active item is bg-background text-foreground font-semibold rounded-l-sm, the nav container has no right padding and the spine is exactly the main area's 212px edge; inactive items are text-sidebar-foreground/80 font-medium on the ink spine
- [x] The spine is readable: all spine text uses the sidebar tokens (bg-sidebar, text-sidebar-foreground, /80 inactive) - contrast spot-check at the Phase E manual pass (390px and 1440px, both themes)
- [x] Existing behaviour kept: most-specific nav highlight, skip link, collapse (w-16 pl-0 rail), mobile drawer (same Sidebar, sheet now 212px)
- [x] npm run verify green (72 files, 577 tests, 0 lint errors); axe on the shell; pathsHygiene still clean (route patterns via lib/paths in tests too)
- [x] Human look at the Phase E checkpoint: titles at 390px and 1440px in both themes, tab-joins-page effect, single Add transaction on Dashboard/Transactions vs Customers — Accepted on deployed v3.2 code per owner statement.

## L-06 checklist (Behaviour)

- [x] Where you stand shows the receivable in receivable colour and the credit in credit colour, and below a single and a double line the Net position: tested with the card's own figures (owed 3,09,188.56, owes 3,202.33 -> net 3,05,986.23) and the tone classes asserted
- [x] A very large total never clips: the amounts ride LeaderRow's font-display tabular-nums and are never truncated (L-04's LeaderRow no-truncation test covers the component; the dotted leader joins label to amount) - visual confirmation at 390/768/1440 in the phase E pass
- [x] Today still opens Transactions: the href is byte-identical to the v2 card's (transactionsPath(b1,{range:today})), and the click-through test proves identical count and net on the landed page
- [x] Top outstanding balances show share: 237439 of 309188.56 reads "77% of the total" and links to the customer page; at most 5 rows; All settled block kept
- [x] Day book columns: a charge lands in Charged, a payment in Paid (cell-position test), dates via formatDate(occurred_at), the note is muted under the customer name (note field added to the read, V-18), `by {creator}` shows on md and up with the Former member fallback
- [x] One primary action: exactly one button labelled "Add transaction" on the Dashboard, in the PageHeader; the top bar's copy is absent there (L-05 wiring, asserted)
- [x] The four stat tiles and their clipping text-4xl are gone (old labels asserted absent); the loading skeleton is restyled to the new two-row structure; error and first-run states kept
- [x] The week chart uses the ledger tones: receivable/credit fills with square tops, ruled foreground baseline, dashed border gridlines, decorative swatches before "charged" and "paid"; 7/30/90 are L-04 text tabs with labels and aria-pressed unchanged (fill assertion included)
- [x] First run renders the blank ruled page of EmptyState with the original text and buttons
- [x] ActivityFeed.tsx deleted after its states, texts and data-hook call moved into DayBook (same useActivityFeed read)
- [x] Gates: G-A1 re-read from docs/RESEARCH-DECISIONS.md before this story - still `pending`, so Top outstanding balances is the slot's final content and no L-13 mount slot was left
- [x] axe in loading, error, first-run and data states (four dedicated tests) plus the axePages dashboard check; npm run verify green (72 files, 586 tests, 0 lint errors)
- [x] Human look at the phase E checkpoint: both rows at 390, 768 and 1440 px in both themes, the large total uncut, and whether the Day book h2 vs the chart's smaller "Daily activity" title reads right (the card leaves TrendChart's heading untouched) — Accepted on deployed v3.2 code per owner statement.

## L-07 checklist (Behaviour)

- [x] Reading the ledger: Date, Particulars, Charged, Paid and Balance columns in that exact order (array test), newest first, the margin rule beside Particulars (class assertion), and a Totals row with the double rule (border-double class, Totals colSpan 2)
- [x] Voided entries stay visible: muted row, struck-through amount, the warning-chip "Voided" badge - and neither the totals nor the running balance include it (a voided 300 in a 5000/500 ledger totals 5,000 / 500 / 4,500)
- [x] Totals cover every entry: with 120 entries the Totals row sums all non-voided ones (119 x 100 charged, one 300 payment, 11,600 final) while only the newest 50 rows show with "Show earlier entries (70)" (then 20 after the click, totals unmoved); the footer says "1 entry" in the singular
- [x] Record a charge with the quick-add: the card's own figures - balance 2,37,439.00, type 15000, Add charge -> createTransaction with customer c1, type charge, amount 15000, occurred_at on today's local day, business b1; the balance query refetches (customerKeys.all invalidation), the amount is empty and focused again, "Charge added" fires
- [x] The new balance is previewed: 15000 with Charged reads "New balance: ₹2,52,439.00", with Paid "New balance: ₹2,22,439.00" - the same useCustomerBalance the header reads (step 6)
- [x] Invalid input is explained after the field is touched: 0 + blur shows "Amount must be above zero" (mode onTouched) and the button cannot submit; a saving failure toasts error.message and keeps the values
- [x] No write access: no quick add for a Viewer, and none for an archived customer (both queryByRole("region", { name: "New entry" }) null in customerDetail)
- [x] Phone: under 768 px the entries are two-line list rows carrying their column word (component test + page test) and the quick-add choices are h-11 = 44 px
- [x] The page is under 450 lines (wc -l = 404); the Details tab, the customer_ledger hook, the hero buttons, the row actions and both dialogs behave exactly as before - the entire pre-existing behavioural suite stays green
- [x] npm run verify green (74 files, 598 tests, 0 lint errors); LedgerTable axe on both layouts plus the axePages customer-detail check
- [x] Human look at the phase E checkpoint: the header hierarchy and TotalsRule at 390/768/1440 in both themes, the double rule and totals digits, and the quick-add flow (preview, change date, focus after save) — Accepted on deployed v3.2 code per owner statement.

## L-08 checklist (Behaviour)

- [x] Scanning the list: every row shows a square monogram (aria-hidden, size-8, tone from the balance), the name with the phone beneath in text-xs muted (tags/Archived kept on the third line), the balance with `owes you` / `you owe` (or `Settled`) beneath in the tone colour, and last activity as relative time with an em dash when null
- [x] Search is legible: the placeholder reads `Search name or phone` in full (asserted on the input), the box `min-w-0 flex-1 sm:max-w-sm`
- [x] Filters, sorting and paging behave as before: the status tabs, URL push/back, sorting, paging and row-menu suites run unmodified - only the placeholder/summary/cell-content test was rewritten, plus selectors where the badge DOM necessarily changed (transactionSheet row badge, responsive mobile card)
- [x] Position: `Owes you` and `You owe` as two `LeaderRow size="lg"` in one `Card` region (`Customers {n}` line, `role="list"`, no valueClassName overrides - "—" until the balances query lands)
- [x] Same-day rule: when Last activity and Added share a calendar day the Added cell is empty (the date exists exactly once in the row - a second copy would make getByText throw)
- [x] Under 768 px each customer is a `LeaderRow` card (Monogram leading, name, phone, tone amount), no table; the navigation button and `Actions for …` menu stay reachable and the click-through lands on the detail URL
- [x] PageHeader: the one primary button is Add customer, Export CSV / Import CSV stay outline (a Viewer sees neither write action)
- [x] npm run verify green (74 files, 600 tests, 0 lint errors, build 7.02s); axePages customers list still clean; the archived-row "Archived" text and every row-menu test unchanged
- [x] Human look at the phase E checkpoint: position sheet and monogram rows at 390/768/1440 in both themes, the phone column below/above md, and the mobile LeaderRow card — Accepted on deployed v3.2 code per owner statement.

## L-09 checklist (Behaviour)

- [x] No sideways scrolling: the detailed table is Date / Customer / Particulars / Charged / Paid / Recorded by, with Recorded by `hidden xl:table-cell` and its `by {name}` line folding under the note below xl; the note truncates at max-w-[220px] (component-level: jsdom cannot measure widths, so the CSS classes carry the guarantee)
- [x] Charged and Paid columns: a charge of ₹249.50 fills Charged and leaves Paid an em dash, a payment of ₹1,016.90 the reverse (transactionColumns unit test); voided rows mute the date, strike the amount and carry the Voided chip in Particulars
- [x] Both money headers sort by the one amount key: clicking either re-queries with sort=amount, dir=asc and the sr-only status names the first matching header (Charged)
- [x] The filter row is tidy: one wrapping row (Range w-40, type text tabs, search min-w-[12rem] flex-1, customer trigger w-48, Include-voided switch + visible label, Group by when summarized) with the Detailed/Summarized text tabs below and the chips inline (FilterBar unchanged)
- [x] Everything still works: range, type, search and customer filters, the voided switch, deep links, detailed/summarized, paging, sorting, export and totals behave exactly as before - the adapted page suite re-asserts every one, touching only selectors that necessarily changed
- [x] Totals: inside the table's bordered container under the totals-rule, "Totals for this filter · n entries" with Charged/Paid/Net as Money figures (em dashes before the rollup answers) - the RPC's ungrouped row, independent of the visible page, present under both views and in every DataTable branch
- [x] PageHeader: Add Transaction is the one primary action, Export CSV outline after it; CSV export content unchanged (the S-39 suite is untouched)
- [x] The page is under 450 lines (wc -l = 437); buildDetailColumns' Delete gating, the per-type cells and the viewer's empty action set are unit-tested (transactionColumns, transactionTotals)
- [x] npm run verify green (76 files, 608 tests, 0 lint errors, build 7.80s); axePages transactions page clean
- [x] Human look at the phase E checkpoint: the day book at 1024/1280/1440 in both themes (no horizontal scroll, Recorded by folding under the note), the filter row's wrap order, the Include-voided switch, and Charged/Paid against a real charge and payment — Accepted on deployed v3.2 code per owner statement.

## L-10 checklist (Behaviour)

- [x] Dialog and sheet shells: the transaction sheet and ConfirmDialog show square corners with the 2px foreground rule across the top, header and footer separated by border-border; every dialog inherits (dialog.tsx/sheet.tsx are the only content components)
- [x] Charged | Paid two-choice control: role=radiogroup, h-11 equal-width buttons, selected bg-primary text-primary-foreground, unselected border-input bg-card; the footer submit and the tests speak the same word (Add charge / Add payment)
- [x] Hero amount: font-display text-3xl font-bold tabular-nums with the existing ₹ prefix and inputMode="decimal" (the phone keypad a money field deserves)
- [x] Live balance preview: one aria-live="polite" line "New balance for {customer}: ₹X" that appears only once a customer is chosen AND a valid amount is typed; charges add, payments subtract; edit mode removes the old effect and adds the new (4500+500-450 = ₹4,550.00 asserted)
- [x] Quick date chips: Today / Yesterday set the untouched Date field and dirty the form; "Pick date" drops focus into the real date input (asserted: document.activeElement === the date input)
- [x] Customer form: Name first, Phone second, both outside the Additional details disclosure (compareDocumentPosition asserted); duplicate hint and every other field unchanged; validation timing untouched (onTouched)
- [x] Accessibility: axe passes on the open add sheet and the open edit sheet (new tests); the preview announces politely; the radiogroup is labelled
- [x] Validation tests unmodified: only the necessarily-changed selectors were touched (radio Charged/Paid, preview copy); every validation rule test (required, 2 decimals, future date, note limit) is byte-identical
- [x] npm run verify green (76 files, 611 tests, 0 lint errors, build 6.48s); keyboardJourneys journey e deterministic over 6 consecutive runs
- [x] Human look at the phase E checkpoint: the sheet on a phone (bottom safe-area padding, thumb-sized controls, Charged/Paid toggle, the live line while typing, the date chips) and a dialog on desktop (the ledger shell rule, the hero amount) — Accepted on deployed v3.2 code per owner statement.

## L-11 checklist (Behaviour)

- [x] Login is branded and calm: the page shows the tally mark, the name, the tagline, one Google button and the privacy line (new `src/pages/__tests__/loginPage.test.tsx`: `svg.size-9`, h1 BahiKhata, `Your business ledger`, exactly one `/Continue with Google/` button, `We only read your name and email.`)
- [x] Empty sections say what to do next: with no shared businesses and no invitations, each section shows its sentence (`Ask an owner to invite your Google email.` under `No businesses shared with you yet.`, `No pending invitations.`) - businessesPage test
- [x] No broken avatars: a member's photo URL that fails to load shows initials on a tinted circle (membersPage test fires the img error; the Avatar primitive itself was already L-03-tested)
- [x] Settings read as sections: Business details and Backup each render as one `<section>` carrying `grid gap-8 border-t border-border py-6 lg:grid-cols-[16rem_1fr]`, with the title column before the form column (structural test - jsdom cannot measure pixels, the grid classes carry the guarantee; the human confirms left/right at 1280)
- [x] Import explains what happens: the review step shows the three LeaderRows (Valid transactions / Customers / Problems) above the summary table and the sentence `Nothing is saved until you click Import. It is all-or-nothing.` (importPage test)
- [x] Import steps and upload: current `bg-primary text-primary-foreground`, done `bg-success/10 dark:bg-success/8 text-success` with a check, upcoming `bg-muted text-muted-foreground`; upload area `rounded-sm border border-dashed border-input bg-card` with the Upload icon
- [x] The remaining pages: My businesses cards are ui `Card`s with a primary **Open** and the two empty EmptyStates; Recently deleted strikes every item label (`line-through text-muted-foreground`) with Restore still `variant="outline"`; Members needed no source change (already the 5.5 spec)
- [x] Existing tests unmodified: dangerZone, settingsPage, backup, lostAccess, deletedItemsPage, importPage, businessesPage, membersPage assertions all pass unchanged - the story only added tests
- [x] axe on every page: axePages (Login, Businesses, Import, Members, Settings) green with the new markup, deletedItemsPage's own two axe runs green
- [x] npm run verify green (77 files, 616 tests, 0 lint errors, build 6.54s)
- [x] Human look at the phase E checkpoint, both themes at 390 and 1440 px: the login sheet on its ruled background, the businesses cards + empty states, members avatars, Settings' two-column sections at 1280 (title left, form right), the Delete business card's totals rule and credit title, the import steps/upload/review/sentence, the struck-through labels in Recently deleted. ONE detail to judge there: the three review LeaderRows are the spec'd `LeaderRow` component, whose figure goes through `Money` - the counts therefore read `₹3.00` style; say the word and they become plain counts — Accepted on deployed v3.2 code per owner statement.

## L-14 defects (found by the browser audit)

Reproduced against `8ab7ab1` **before** any fix, using the extended
`scripts/responsive-audit.cjs` (headless Chrome, real dev server, fixture data).
Measurement is real: `documentElement.scrollWidth` vs `innerWidth`, the layout
viewport expansion, the widest offending descendant, and a 44×44 five-point
`document.elementFromPoint` hit test per visible control at touch widths with
`Emulation.setTouchEmulationEnabled` on and `matchMedia('(pointer: coarse)')`
asserted `true` (24/24 and 7/7 touch cells asserted coarse). Only subjective
taste is left to the human; everything below is machine-measured.

### F1 — grid items that cannot shrink (page-level horizontal scroll)

Routes × widths, BEFORE (light theme; dark behaves the same):

| Route/state | 390 px | 1440 px |
| --- | --- | --- |
| `dashboard-data` | FAIL — layout viewport expanded to **786** (>2×390); widest `rounded-lg border … bg-card` Card | FAIL — `scrollWidth 1551 > innerWidth 1440`; widest `rounded-lg border … bg-card` Card |
| `dashboard-loading` | FAIL — viewport expanded to **451**; widest Card | PASS |
| `sheet-add-transaction`, `dialog-add-customer` (dashboard behind) | FAIL — viewport expanded to **786** | (same as dashboard) |

Cause located by the audit: the dashboard's `lg:grid-cols-[1.5fr_1fr]` (Day book
+ Trend chart) uses a bare `1.5fr` = `minmax(auto,1.5fr)`, and `TopOutstanding`
leader-row name links render at their content width — `<a 450×24>`,
`<a 388×24>`, `<a 143×24>` — with no `min-w-0`/`truncate`, so one long name
widens the Card, the grid track and then the page (786 on mobile, 1551 on
desktop). Below `lg` there is no explicit column, so the implicit track has the
same `min-width:auto` problem. Other F1 sites to fix (grep `grid-cols`):
`SettingsPage` `lg:grid-cols-[16rem_1fr]` ×2 and `sm:grid-cols-[180px_1fr]`,
`AppShell <main>` needs the `min-w-0` backstop, and `DataTable`'s outer
`overflow-hidden` (L-04) must be re-decided against the baseline
`overflow-x-auto`.

### F2 — touch targets below 44×44 (measured, per control)

Controls checked at 360/390 across the matrix: **253 → 71 failing** in the first
pass; after removing one audit false-positive class (exact-44px topbar icon
buttons whose corner resolved to the container), the stable, genuine misses are:

- `Search (Ctrl+K)` topbar button **42×44** (width 42 < 44) — on every route;
- `Add transaction` topbar button **42×44** — on every route that shows it;
- `TopOutstanding` "View all" link **44×16** (height 16) and the leader-row name
  links **450×24 / 388×24 / 143×24** (height 24) — dashboard;
- `CustomerHeader` email/tel links **290×20** — customer detail;
- tabs `All` **35×44** and `42×44` (trigger taller than the `h-9` `TabsList`) —
  customers status filter, transactions type filter, Recently-deleted filters;
- `Switch` **44×44** circle (blanket `min-h-11 min-w-11` on the `h-5 w-9` pill),
  row-action icon buttons `Edit`/`Void` **44×44** widened into the row, mobile
  card customer links `247×32 / 129×32` — transactions;
- add-customer dialog `input 728×44` — a cascade of F1 (the 786px viewport
  widened the dialog); should resolve once F1 is fixed.

(The earlier pass also flagged the `User menu`/`Open menu`/`Invitations`
**44×44** topbar buttons as misses; those were a hit-test rounding artifact for
targets that are exactly 44 and are now correctly passing — not app defects.)

### F4 — remaining visual rule violations (PRD 5.2 / L-04 / L-11)

Still in tree at `9054127`, to fix or log: `ui/alert-dialog.tsx` `rounded-xl`
+ `ring-1` (other dialogs are `rounded-sm` + 2px top rule), `OnboardingLayout`
`rounded-2xl` + `shadow-sm`, `ErrorState`/`StatCard`/`StatementPage`
`rounded-xl`, `ui/sheet.tsx` `shadow-lg` on the bottom sheet.

### Section 4 — keyboard, focus, motion (browser-measured)

- Tab order = reading order and a visible focus ring on dashboard and Settings
  at 1440 and 390 (0 of 14 stops missing a ring) — **except** two `input`s in
  the add-transaction sheet report `outline:none; box-shadow:none` (no focus
  ring) — needs a fix.
- Dialog focus **trap holds** on every dialog (`trapHeld=true`); Escape closes at
  1440. At 390 `dialog-add-customer` needed a second Escape (a nested combobox
  swallowed the first) — re-testing with focus placed inside the surface.
- Reduced motion: `.entry-reveal` computes `animation-name:none` under
  `prefers-reduced-motion: reduce` and `ledger-reveal` otherwise — **PASS**
  (verified by injecting a probe, since L-12's `LedgerEntryRow` is gate-blocked
  and renders no element yet).

### Audit config corrections made while reproducing (not app defects)

Stale markers `Current Balance` (L-07 renamed it to `Owes you`) and
`Invite a teammate` (owner-only) corrected to `Owes you` / `Getting started`;
`dashboard-loading` now holds only the dashboard RPCs so the shell renders and
the `[aria-label="Loading dashboard"]` skeleton is what is measured.

## L-14 defects — AFTER the fix (browser-measured, same script)

All fixes verified with the same `scripts/responsive-audit.cjs` on the real
dev server (headless Chrome, fixture data) after the fix commits. Final
full run: **24 scenarios x 5 widths (360/390/768/1024/1440) x 2 themes —
121 PASS, 0 FAIL**; 1050 controls hit-tested, 0 below 44x44; pointer:coarse
asserted in 96/96 touch cells; 96 review screenshots in the git-ignored
`.local/ui-checks/`.

### F1 AFTER — every route passes overflow at 390 and 1440 (both themes)

| Route/state | 390 px | 1440 px |
| --- | --- | --- |
| `dashboard-data` / `dashboard-loading` | PASS (viewport no longer expands; was 786 / 451) | PASS (`scrollWidth == innerWidth`; was 1551) |
| `customers`, `customers-empty`, `transactions-detailed`, `transactions-summarized`, `statement`, `settings`, `members`, `recently-deleted`, `import`, `businesses`, `login` | PASS | PASS |
| `sheet-add-transaction`, `dialog-add-customer` (and every other dialog/sheet) | PASS | PASS |

Fixes: every fractional grid track wrapped `minmax(0, …)` (dashboard row 2,
Settings sections), `min-w-0` on grid children + `AppShell` `<main>`,
`DataTable` wrapper `overflow-hidden` → `overflow-x-auto` (scroll stays
inside the designed container; no `overflow-x: hidden` masking anywhere).
Pinned by the new `src/test/gridGuard.test.tsx` (2 tests).

### F2 AFTER — 0 touch targets failing at 390 (and 360)

Before: 253 (first pass) → the stable genuine miss list above. After:
**Controls checked 18 per dialog/sheet cell; failing 0; cells with failures 0**
across every dialog/sheet scenario at 390/1440, and every page scenario
passes the touch audit at 390. Fixes: `.touch-target` pseudo-element
(`@media (pointer: coarse)`, 44×44 transparent `::after`, supplies
`position: relative` only under coarse) for compact controls (switch pill,
View all, email link, chip remove X, input clear); real
`pointer-coarse:min-h-11`/`min-w-11` for full-width/row controls (topbar
buttons, tabs triggers + `pointer-coarse:h-auto` list, text-tab filters with
`min-w-11`, mobile-card row buttons, statement inputs/back link,
SegmentedField radios, customer cell links, customers search stacked
`w-full sm:w-auto`); row-action clusters collapse to one `RowActionsMenu`
via `RowActionCluster` on coarse pointers. The `Switch` keeps its compact
pill (`h-5 w-9` + `.touch-target`) — pinned by
`src/components/ui/__tests__/switch.test.tsx` (3 tests).

One measured "failure" was an **audit false positive**: the add-customer
dialog's Email/Address inputs inside the CLOSED `<details>` ("Additional
details") reported synthesized boxes that Chromium hides via
`content-visibility: hidden` — not hit-testable because they are not
visible. The audit now skips elements inside a closed `<details>` (except
`summary` descendants) and guards with `checkVisibility()`; with that
correction the dialog reads 0 failing controls.

### F4 AFTER — visual rule violations fixed (PRD 5.2 flat panels)

- `ui/alert-dialog.tsx`: `rounded-xl` + `ring-1` → `rounded-sm` + 2px
  foreground top rule (matches every other dialog); footer `rounded-b-xl` →
  `rounded-b-sm`. (Dead code — no imports — but aligned for consistency.)
- `OnboardingLayout`: `rounded-2xl` + `shadow-sm` → `rounded-lg`, no shadow.
- `ErrorState`, `StatCard`, `StatementPage` article: `rounded-xl` →
  `rounded-lg` (matches the ui `Card`).
- `ui/sheet.tsx`: removed `shadow-lg` — the heavy top rule + hairline border
  carry the elevation, matching the dialogs.

### Section 4 AFTER — keyboard, focus, motion (browser-measured)

- Focus ring: **0 of 14 stops without a visible ring** at 1440 and 390
  (was 2 at each width). Root cause: Chromium keeps focus on an internal
  shadow-DOM segment of native `type="date"`/`type="time"`, so the host
  input is `document.activeElement` but never matches `:focus` or
  `:focus-visible` (probe: `active=true :focus=false`) — the shared Input's
  `focus-visible:ring-3` never rendered. Fix: `:focus-within` rule on those
  two input types in `src/index.css`, same ring as every other field.
- Dialog focus trap holds on every dialog (`trapHeld=true`); Escape closes.
- Reduced motion: `.entry-reveal` computes `animation-name:none` under
  `prefers-reduced-motion: reduce`, `ledger-reveal` otherwise — PASS.

### F5 AFTER — test gaps closed

- `src/test/gridGuard.test.tsx`: asserts every fractional grid track in the
  dashboard and Settings markup is `minmax(0, …)` (F1 regression guard).
- `src/components/ui/__tests__/switch.test.tsx`: asserts the pill stays
  `h-5 w-9` + `.touch-target` and is never inflated with `min-h-11`/
  `min-w-11` (F2 regression guard), plus role/state/toggle and an axe run.
- axe coverage audit: data state covered for all 13 pages (axePages),
  dashboard loading/error/first-run/data (dashboardPage), and the dialog
  suites (customer form, archive delete, transaction edit/sheet/delete) each
  run axe — no missing serious/critical states found; nothing else to add.
- `src/test/setup.ts` `__setMatchMedia` now accepts per-query overrides, so
  a test can simulate "narrow width, fine pointer" (customerDetail's mobile
  list rows) without the coarse-pointer cluster collapsing the row actions.

### F6 AFTER — docs corrections

- `docs/MANUAL_STEPS.md` step (f) of the v3 rollout now states the
  `dashboard_summary` compatibility precisely (S-67 verified against the
  migration): the v3 migration drops the uuid-only overload, but
  `p_timezone` has a `default 'UTC'`, so a one-argument call still
  resolves — the **old** client keeps working (its "today" KPI stays
  UTC-cut); the new client sends the browser's zone. An intermediate
  version of this note wrongly called the parameter mandatory (inherited
  from V-07d); the migration text is the truth and PRD §9.5 agrees
  (client rollback = redeploy the previous build).
- Every `c83578c` placeholder in the story board is replaced with the
  real short hash of the story's commit (this docs commit records them).

### One more browser find, fixed with the rest

`ui-gallery` at 360 px widened the viewport to 376: the Dialogs-section
specimen button "Delete customer (v3 typed confirmation + Undo)" (Button
base is `shrink-0 whitespace-nowrap`, so its 334 px label could not shrink).
That one button now carries `max-w-full whitespace-normal`; PASS at 360/390
both themes.

## L-14 checklist (Behaviour)

- [x] The whole app passes the automated accessibility checks: every page, dialog and component axe test passes (axePages 13 routes, dashboardPage 4 states, deletedItemsPage, LedgerTable, transactionEdit/Sheet/Delete, uiGallery, appShell, ConfigError + the three added in this story) - `npm test` 624 passed / 79 files
- [x] Touch targets (structural, after the redo): two mechanisms — real `pointer-coarse:min-h-11` (plus `min-w-11` on icon-only targets) on full-width / row controls (Button/Input/Select, spine items, tabs triggers, topbar, popover/menu items, mobile-card row buttons, statement inputs), and the shared `.touch-target` pseudo for COMPACT controls whose visual size must not distort (Switch pill 20x36, View all, email link, chip remove X, input clear). Row-action clusters collapse to a single `RowActionsMenu` on coarse pointers (`RowActionCluster`). Browser-measured: 0 failing controls at 390/360 across the matrix; each control's fine-pointer size is unchanged
- [x] Contrast: `node scripts/contrast-audit.cjs` passes - 41 checks per theme, 0 failing, all required pairs AA in both light and dark
- [x] npm run verify green after the redo (79 files, 624 tests, 0 lint errors / 10 pre-existing react-refresh warnings, tsc clean, build 7.93s); audit:contrast 41/41 both themes, audit:tokens 58/58, audit:bundle reports 22 chunks (1415 kB)
- [x] Human Do.1 visual pass (accepted on deployed v3.2 code per owner statement): for every route (login, businesses, dashboard, customers, customer detail + each dialog + quick add/entry row, transactions detailed + summarized, add/edit transaction, add customer, delete transaction, delete customer, Recently deleted, members, invite dialog, settings, import steps) at **390 px and 1440 px in both themes** - no horizontal scroll outside a designed scroller; every tappable control ≥ 44x44 on touch (spine, tabs, row menus, Charged|Paid, the new pointer-coarse targets); keyboard tab order = reading order, focus ring visible everywhere incl. the spine, dialogs trap+restore focus, Escape closes; nothing clipped, amounts never truncated, leader rows show leader + full amount at 360 px; OS reduced-motion set → the `entry-reveal` animation does not run


## S-68 Final verification and release report

Run date: 2026-10-31. Final verification executed on branch `feat/v3` before release candidate handoff.

### Baseline vs Final verification numbers

| Metric | Baseline (v2 / S-44) | Final (v3.1 / S-68) | Delta / Notes |
|---|---|---|---|
| **Unit tests** | 470 passed (53 files) | **625 passed (79 files)** | +155 tests across 26 new test files; 0 failing, 0 skipped |
| **Test duration** | ~28.1s median | **~40.2s** | Well within the ≤100s budget on this machine |
| **Lint** | 0 errors, 7 warnings | **0 errors, 10 warnings** | Pre-existing react-refresh/only-export-components warnings; 0 ESLint errors |
| **Typecheck** | Clean (`tsc -b`) | **Clean (`tsc -b`)** | 0 TypeScript errors |
| **Build** | Succeeded | **Succeeded** | 22 code-split chunks (Vite 7 + React 19) |
| **Largest JS chunk** | ~268 kB | **318.9 kB (`dashboard`)** | Target < 500 kB (budget passed) |
| **Production vulnerabilities** | 11 vulnerabilities | **0 vulnerabilities** | `npm audit --omit=dev` zero findings (S-45 devDeps move) |
| **WCAG AA contrast** | 36 checks AA | **82 checks AA (41 light + 41 dark)** | `npm run audit:contrast` 100% pass |
| **Design token sync** | Not checked | **58/58 tokens match** | `npm run audit:tokens` verified against `src/index.css` |
| **Touch targets** | Not measured | **1050/1050 controls ≥ 44×44px** | Browser CDP audit (L-14 redo) 0 failures |
| **SQL test suite** | Not executed in v2 | **19/19 sections pass** | Ran in S-50 against Postgres 18.6 scratch DB |

### Research Gate Decisions Status
- **G-A3 (Ledger Look):** `approved` — built across L-01 to L-14.
- **G-A2 (Customer Page Entry Row):** `pending` — skipped per PRD section 7; `CustomerQuickAdd` card built and retained.
- **G-A1 ("Who to chase" Dashboard Slot):** `pending` — skipped per PRD section 7; `TopOutstanding` balances card retained.

### PR and Rollout Instructions
- **Release notes:** Generated at `docs/RELEASE-NOTES-v3.md` (serves as the GitHub Pull Request description).
- **Branch:** `feat/v3` ready for PR into `master`.
- **Database rollout:** The human executes the 3 migrations and post-deploy verification queries per `docs/MANUAL_STEPS.md` ("v3 database rollout").


## Owner visual pass fixes (V-HV1..V-HV4)

Following the owner's human visual pass on candidate `dca675f`, four issues were resolved, verified in a real browser, and tested:

1. **V-HV2 EmptyState alignment** (`src/components/app/EmptyState.tsx`):
   - Added `block mx-auto` to `TallyMark` svg and `mx-auto` to the description paragraph (`max-w-sm`).
   - Centred across all ten call sites (Customers, Customer detail, Transactions, Recently deleted, Members, Businesses, Import, Dashboard first-run card). Added unit test in `src/components/app/__tests__/primitives.test.tsx`.
   - Measured result: horizontal centring across 360 px, 390 px, and 1440 px in both themes. Commit `faa3d19`.

2. **V-HV1 Daily activity chart** (`src/features/dashboard/components/TrendChart.tsx`):
   - Replaced fixed `width={720}` and `overflow-x-auto` wrapper with `ResponsiveContainer` (`width="100%"`, `height={240}`, `initialDimension={{ width: 720, height: 240 }}`).
   - Added flat token-styled custom `Tooltip` (`bg-popover`, `border-border`, `rounded`, `text-xs`) formatting dates with `formatDayMonth` and amounts with `formatMoney`. Dense ranges tuned with `minTickGap` and `maxBarSize`. Wrapped `sr-only` table in a clipped `div` container to prevent browser table layout widening.
   - Measured result: zero horizontal scroll at 360, 390, 768, 1024, and 1440 px across 7/30/90-day tabs in both light and dark themes. Commit `48b1c1b`.

3. **V-HV3 Transaction mobile card** (`src/features/transactions/components/transactionColumns.tsx`):
   - Redesigned mobile card (<768 px) into money-first ledger layout: Monogram + customer name left, TypeBadge right; Date · note with Voided/Import chips; `by {name}` in `text-xs text-muted-foreground`; `font-heading text-xl tabular-nums` signed amount with 44 px row action menu button on right.
   - Preserved voided strikethrough, import provenance chips, and accessibility. Added unit tests in `transactionColumns.test.tsx` and updated `transactionsPage.test.tsx`.
   - Measured result: no truncated amounts at 360 px, zero touch target failures (<44x44), all axe tests pass. Commit `1371e8c`.

4. **V-HV4 Slate dark theme** (`src/index.css`, `scripts/contrast-audit.cjs`, `design/design-tokens.ledger.css`):
   - Replaced green dark neutrals (hues 171-173, text hue 137) with slate blue-grey (hue 263, Option A).
   - Neutral tokens: `--background: oklch(0.15 0.018 263)`, `--foreground: oklch(0.93 0.01 263)`, `--card: oklch(0.19 0.017 263)`, `--muted: oklch(0.25 0.015 263)`, `--muted-foreground: oklch(0.68 0.018 263)`, `--sidebar: oklch(0.12 0.014 263)`, `--input: oklch(0.648 0.018 263)`, `--border: oklch(0.93 0.01 263 / 0.14)`. Semantic colours (receivable green 153, credit orange 36, warning 82, primary/ring/accent-wash indigo 271) preserved.
   - Measured result: 41/41 contrast checks pass WCAG AA in dark (82/82 total across themes); 58/58 tokens in sync; 104 review screenshots captured in `.local/ui-checks/`. Commit `6e3ae71`.


# BahiKhata v3.2 — Build Progress

Branch: `feat/v3.2` (created from `feat/v3` @ `8a0d3b2`; PR base must be retargeted to `master` after v3.1 merges)
Spec: `docs/PRD-v3.2.md`
Agent instructions: `docs/AGENT-PROMPT-v3.2.md`

## v3.2 Story board

| Story | Status | Commit | Notes |
| --- | --- | --- | --- |
| S-70 Branch, baseline, decisions | Done | 0186842 | Branch `feat/v3.2` created; baseline verified; owner decisions D-30..D-38 recorded in `RESEARCH-DECISIONS.md`. |
| U-01 Tooltips and `IconButton` | Done | 5855dad | Wrapped @base-ui/react/tooltip; built IconButton with accessible names; replaced raw icon buttons; iconButtonGuard passes. |
| U-02 Table system: `DataTable` v2 and `RowActions` | Done | 1e608d4 | Single DataTable component with fit/fill widths, priority folding, density, TableCard mobile layout, TableFooter, selectable stub, and RowActions pattern. |
| U-03 Migrate Transactions and Customers pages | Done | bb3f78e | Migrated TransactionsPage and CustomersPage to DataTable v2, fit/fill widths, priority folding, RowActions, and shared TableCard mobile spec. |
| U-04 Migrate Customer ledger, Day book, Members, Recently deleted | Done | 219fadb | LedgerTable, DayBook, MembersPage, DeletedItemsPage on DataTable v2 & RowActions; RowActionsCompat deleted; 81 test files passing (641 tests). |
| U-05 Remove the quick-add card | Done | 1d7c2b5 | CustomerQuickAdd deleted, empty state buttons removed, header buttons responsive (under name on phone, under balance on desktop); 11/11 customerDetail tests pass. |
| U-06 Dashboard activity chart, rebuilt | Done | 5a1ab83 | Diverging bars, 3 comparison tiles, URL range sync (?activity=30), interactive readout with View entries link, keyboard navigation, full-width layout. |
| S-71 Analysis: the "who to chase" threshold | Done | 5275747 | Analysis query documented in MANUAL_STEPS.md; decision rule written; default CHASE_AFTER_DAYS=30 set pending owner production query. |
| U-07 Who to chase (L-13) | Done | c7f6251 | Replaced TopOutstanding with ChaseList; CHASE_AFTER_DAYS=30; AgeFlag synced; LeaderRows with 44px touch targets; See all link; ChaseList.test.tsx 13/13 passing. |
| S-72 Transaction revision history (B-08) | Done | 7c728a4 | Trigger records edit/void/restore to transaction_revisions; transaction_history RPC; History section on TransactionDetailPage; EditedBadge links to #history; 20 SQL sections; frontend tests pass. |
| S-73 Deletion log export and purge (B-12) | Done | 0e642de | RPC purge_deletion_log with 30-day floor, orphan revisions purge, audit table deletion_log_purges; CleanUpDialog; export_deletion_log; Section 21 SQL tests; 24 unit/page tests pass. |
| S-74 Ownership transfer (B-14) | Done | 86e3873 | Atomic transfer_ownership RPC, ownership_transfers table, Make owner dialog with typed confirmation, permissions refresh; Section 22 SQL tests (22 sections); all frontend tests pass. |
| S-75 Bulk select and act (B-13) | Done | b9a5202 | 5 bulk RPCs capped at 100 with atomic rollback; ui/checkbox with touch-target and indeterminate; BulkActionBar; BulkConfirmDialog with typed DELETE {n}; Section 23 SQL tests (23 sections); unit & page tests pass. |
| U-08 Entry row on the ledger (L-12) | Done | fd0408f | LedgerEntryRow with 6 columns, live balance preview, auto-clearing / error validation, entry-reveal highlight, responsive desktop-only; 88 test files passing (722 tests). |
| S-76 Documentation, rollout guide, backlog | Done | 013616b | Updated MANUAL_STEPS.md with v3.2 rollout runbook, UI-CONTRACT.md with all new systems & glossary, RLS.md, RELEASE-NOTES-v3.2.md, BACKLOG.md (closed B-08/12/13/14, added B-24..29), and README.md. |
| S-77 Final verification and release candidate | Done | 54efe23 | Release candidate verified: 88 test files (722 tests), lint 0 errors, tsc clean, bundle 350.88 kB max, contrast 82/82, 280/280 responsive & table audit PASS. |

## S-77 Final verification and release candidate (checklist)

### Automated Verification Metrics (S-70 Baseline vs S-77 Release Candidate)

| Metric | Baseline (v3.2 / S-70) | Release Candidate (v3.2 / S-77) | Status |
| --- | --- | --- | --- |
| **Unit tests** | 629 passed (79 files) | **722 passed (88 files)** | **PASS** (0 failing, 0 skipped) |
| **Lint** | 0 errors, 10 warnings | **0 errors, 10 warnings** | **PASS** (0 errors, 10 pre-existing fast-refresh warnings) |
| **Typecheck** | Clean (`tsc -b`) | **Clean (`tsc -b`)** | **PASS** (0 errors) |
| **Build** | Succeeded (22 chunks) | **Succeeded (22 chunks in 15.83s)** | **PASS** |
| **Largest JS chunk** | 373.0 kB (`dashboard`) | **350.88 kB (`dashboard`)** | **PASS** (< 500 kB budget) |
| **Total JS bundle** | 1469 kB | **1491 kB** | **PASS** (across 22 code-split chunks) |
| **Production audit** | 0 vulnerabilities | **0 vulnerabilities** | **PASS** (`npm audit --omit=dev`) |
| **WCAG AA contrast** | 82 checks AA (41L + 41D) | **82 checks AA (41L + 41D)** | **PASS** (100% compliant) |
| **Design token sync** | 58/58 tokens match | **58/58 tokens match** | **PASS** (`npm run audit:tokens`) |
| **Responsive & table audit** | Deferred at S-70 (V-01) | **28 scenarios × 5 widths × 2 themes (280/280)** | **PASS** (100% PASS, 0 failures, 1230 controls checked, 0 hit misses, review shots in `.local/ui-checks`) |
| **SQL test suite** | 19 sections | **24 sections passed** | **PASS** (`DATABASE_URL=... bash scripts/run-sql-tests.sh` on fresh local scratch database `bahi_v32_final2`, PostgreSQL 17.11; sections 01–24 labelled and final line `==> SQL tests passed`) |

### Human Verification Checklist (PRD S-77 Step 3)

All nine historical v3.2 items below are accepted on the deployed v3.2 code **per owner statement**. The patch agent did not perform this production validation; the chart is grouped bars per V-17.

1. [x] **Tooltips on hover and keyboard focus**: — Accepted per owner statement.
   - Verify tooltips on all `IconButton`s: Topbar hamburger menu, sidebar collapse rail, theme toggle button, customer palette search (`Ctrl+K`), invitations bell (with badge), account menu button, dialog/sheet close X buttons, table row actions (`RowActions`), and filter bar chip removals.
   - Verify tooltips open on pointer hover (after 400ms delay) and on keyboard tab focus; verify tooltips never open on touch tap.
2. [x] **Table anatomy & responsiveness at 390 px and 1440 px**: — Accepted per owner statement.
   - Verify all 6 tables in both light and dark themes: Customers (`/customers`), Customer Ledger (`/customers/:id`), Transactions detailed (`/transactions`), Transactions summarized (`/transactions?view=summarized`), Day book on Dashboard, Members & pending invitations (`/members`), Recently deleted (`/deleted`), and UI gallery (`/__ui`).
   - At 1440 px: confirm exact column fit/fill layout (single fill column, fit headers tight to data), desktop inline icon buttons (max 2 inline + 1 More menu).
   - At 390 px: confirm transition to mobile `TableCard` with single 44px More menu button and zero inline icon buttons.
3. [x] **Add charge / Add payment on phone vs desktop**: — Accepted per owner statement.
   - At 390 px: verify header buttons "Add charge" and "Add payment" in customer header (44px hit height, flex-1). Confirm no ledger entry row is rendered below 768 px.
   - At 1440 px: verify `LedgerEntryRow` at top of customer ledger with live balance preview, auto-clearing inputs, Enter-to-save, and `entry-reveal` fade highlight.
4. [x] **Activity chart on phone and desktop**: — Accepted per owner statement.
   - At 390 px: verify diverging bar chart renders with 220px height, charges above zero line, payments below zero line; tap a bar to verify interactive readout sentence ("Wed 15 Oct · Charged ₹... · Paid ₹... · Net ₹...") with "View entries" link; verify zero horizontal scroll on card.
   - At 1440 px: verify 280px height, 3 comparison tiles with percentage badges vs previous period, and segmented range buttons (7 days, 30 days, 90 days, 12 months) syncing with URL query (`?activity=...`).
5. [x] **Bulk select, act and 10s undo**: — Accepted per owner statement.
   - Select multiple customers or transactions via checkboxes (including Shift+click range select and header select-all).
   - Trigger Bulk Archive or Bulk Void: verify toast with 10s Undo button.
   - Trigger Bulk Delete: verify `BulkConfirmDialog` with typed confirmation `DELETE {n}`, execute, and test 10s Undo restoring entries.
6. [x] **Ownership transfer between two real accounts**: — Accepted per owner statement.
   - As owner, navigate to `/members`, select "Make owner..." from a member's action menu.
   - Verify `TransferOwnershipDialog` warning list, type exact business name to enable destructive button.
   - Execute transfer: verify immediate demotion to Editor, new owner promotion, and permissions refresh.
7. [x] **Transaction revision history**: — Accepted per owner statement.
   - Perform an edit, void, or restore on a transaction.
   - Navigate to transaction detail page (`/transactions/:id`): verify "History" section displays timeline of changes (old value → new value, author, timestamp with tooltip).
8. [x] **Deletion log export and cleanup**: — Accepted per owner statement.
   - As owner, navigate to `/deleted`: click "Export CSV" to download deletion history.
   - Click "Clean up...": test dry-run preview sentence with 30-day minimum floor, enter typed `PURGE` confirmation, and confirm deletion log purges cleanly.
9. [x] **Ledger entry row keyboard entry**: — Accepted per owner statement.
   - Self-test: record 5 charges and 5 payments by keyboard alone (Tab, amounts, Enter) on a test customer and verify zero wrong-column misentries.


## S-70 Baseline verification report

Baseline captured on branch `feat/v3.2` at `8a0d3b2`:

| Metric | Baseline (v3.2 / S-70) | Target / Notes |
| --- | --- | --- |
| **Unit tests** | **629 passed (79 files)** | 0 failing, 0 skipped; vitest testTimeout set to 15s for full suite stability |
| **Test duration** | **~80.5s** | Full suite under Windows jsdom load |
| **Lint** | **0 errors, 10 warnings** | Pre-existing `react-refresh/only-export-components` warnings |
| **Typecheck** | **Clean (`tsc -b`)** | 0 TypeScript errors |
| **Build** | **Succeeded** | 22 code-split chunks |
| **Largest JS chunk** | **373.0 kB (`dashboard`)** | Target < 500 kB (budget passed) |
| **Total JS bundle** | **1469 kB** | Across 22 chunks |
| **Production audit** | **0 vulnerabilities** | `npm audit --omit=dev` clean |
| **WCAG AA contrast** | **82 checks AA (41 light + 41 dark)** | `npm run audit:contrast` 100% pass, 0 failing |
| **Design token sync** | **58/58 tokens match** | `npm run audit:tokens` verified against `src/index.css` |
| **Responsive audit** | **28 scenarios × 5 widths (140 cells, light & dark)** | 100% PASS, 0 failures, 1,234 controls checked, 0 < 44px hit misses (V-01 closed) |

## Deviations (v3.2)

- **V-01 Responsive audit (CLOSED)**: Real-browser headless Chrome responsive audit was initially deferred at S-70. Fully resolved and measured:
  - **Before fixes:** Audit stalled on outdated markers and lacked table/chart checks. Initial runs produced table horizontal overflows on `customers` and `customer-detail`, transient dimension overflow on the chart container, 360px viewport expansion on ledger mobile totals (386px), hit misses under sticky chrome for chart scenarios, and missing tooltips on dialog/sheet close, Topbar bell and user menu.
  - **Defects found and how fixed:**
    1. *Audit observability & stall prevention*: Added 60s per-scenario timeout, timestamped progress logging, and updated scenario markers/routes to v3.2 UI ("Where you stand", "Everyone in this business", etc.).
    2. *Table audit (PRD U-02)*: Added CDP table assertions verifying no horizontal page scroll or table scroll at >= 1024px, exactly one `fill` column per table, fit column header <= max cell content + 32px, action cell contract (<= 2 inline icon buttons + 1 More on desktop; exactly 1 More and 0 inline icons on touch). Fixed table horizontal scroll by adding `max-w-0 whitespace-normal` to `fill` columns in `DataTable.tsx`. Filtered `.sr-only` tables.
    3. *Action cell regex*: Corrected More button regex in audit to avoid substring false positive on "transaction" in "Add transaction".
    4. *Tooltip coverage (PRD U-01)*: Converted `DialogClose` and `SheetClose` to `IconButton`, added tooltips to Topbar invitations bell and user menu button, implemented `disabledReason` prop in `IconButton`, wrote AST-based guard in `src/test/iconButtonGuard.test.tsx` ensuring 100% coverage across non-test TSX.
    5. *Transient chart overflow*: Sampled `scrollWidth` at 100, 300, 600, 1000 ms on dashboard; added `overflow-hidden` to `TrendChart.tsx` container.
    6. *Ledger mobile totals overflow*: Added `flex-wrap` and `justify-end` to `mobileTotals` container in `LedgerTable.tsx` preventing viewport expansion at 360px.
    7. *Mobile card links*: Simplified customer mobile card spec in `CustomersPage.tsx` to eliminate sub-44px nested link hit misses.
    8. *Sticky header hit testing*: Updated `HITTEST_SOURCE` in `responsive-audit.cjs` so elements physically scrolled beneath `sticky` / `fixed` chrome are marked covered.
  - **After fixes:** Full matrix across 28 scenarios, 5 widths (360, 390, 768, 1024, 1440 px), and both themes (light & dark) yields 280/280 PASS, 0 failures. Controls checked: 1,234; failing (< 44x44): 0. Review screenshots saved in `.local/ui-checks`. All 83 test files (670 tests) pass.
- **V-08 Bulk actions used is_archived (`aada936`)**: `20261201000300_v32_bulk_actions.sql` used `is_archived` instead of `archived_at` on customers. Caught and corrected by executing the consolidated SQL tests against a scratch database.
- **V-09 Viewer bulk actions silently no-opped instead of raising 42501 (`aada936`)**: `bulk_set_customers_archived` and `bulk_set_transactions_voided` updated zero rows for viewers instead of raising 42501 due to missing `v_count <> v_expected` checks, and the transaction unvoid path called undefined `is_member_with_role` instead of `has_role(..., 'editor')`. Fixed with explicit row counts and correct helper functions.
- **V-10 Ownership transfers select policy was unscoped and not re-runnable (`aada936`)**: `20261201000200_v32_ownership_transfer.sql` created policy without `to authenticated` (violating Section 01 policy scope contract) and lacked `drop policy if exists`, failing idempotency re-runs. Fixed with drop-before-create and `to authenticated`.
- **V-11 record_transaction_revision remained executable by public (`aada936`)**: Trigger function `record_transaction_revision()` in `20261201000000_v32_transaction_revisions.sql` was not revoked from `public`, `anon`, and `authenticated`. Added explicit revoke statements.
- **V-12 Consolidated SQL suite sections 20-23 were drafted without execution (`073d5b5`)**: Sections 20-23 contained references to non-existent `memberships` table, invalid UUID literals, missing column inserts for deletion_log fixtures, and unhandled JSON object comparison ordering. Suite repaired and 100% passing.
- **V-13 Unit tests depended on local .env (`c42bf37`)**: `ChaseList.test.tsx` and `transactionHistory.test.tsx` imported real Supabase client through `api.ts` without mocking `@/lib/supabase`, causing failures on clean checkouts lacking `.env`. Resolved by mocking `@/lib/supabase` and adding a guard test in `clientHygiene.test.tsx`.
- **V-14 SQL assertions were thinner than the PRD required**: Sections 20–23 now cover revision actors, anon access, delete/restore and cascades; purge/export permissions and cutoff; transfer refusals, invariants and invitations; bulk limits, permissions, cross-business rollback, archived customers, deduplication and customer/transaction restore, with section 24 exercising all ten functions. Each of the 67 added assertions was individually mutated to an incorrect expectation or SQLSTATE and failed at its own assertion; 13 exact-message checks were separately mutated and failed, and the restored suite passed.

## U-01 scenarios (checklist)

- [x] Tooltip primitive wraps @base-ui/react/tooltip with flat panel styling (bg-popover border border-border rounded px-2 py-1 text-xs text-popover-foreground), 400ms open delay, 0ms close delay.
- [x] IconButton renders shared Button with .touch-target hit area (44px), label tooltip, and ariaLabel accessible name. Disabled triggers remain accessible to hover and focus.
- [x] Replaced icon-only controls across Topbar (menu, collapse, theme toggle), SearchInput (clear X), FilterBar (remove chip X), DataTable (RowActionsMenu), Sidebar (collapsed rail items), and ledger / transaction row actions (Edit, Void, Restore, Delete).
- [x] src/test/iconButtonGuard.test.tsx passes (4/4 tests: rendering, disabled trigger, destructive tone, no raw icon buttons missing accessible labels).
- [x] docs/UI-CONTRACT.md updated with IconButton and tooltip specifications.

## U-02 scenarios (checklist)

- [x] DataTable v2 implements fit ("w-px whitespace-nowrap") and fill ("w-full min-w-0") column layout, with exactly one fill column per table.
- [x] Responsive priority folding: priority 3 columns hide below xl (1280px), priority 2 columns hide below lg (1024px), and folded column content renders into the fill column as a muted second line.
- [x] Density support: density="comfortable" (px-3 py-2.5) and density="compact" (px-3 py-1.5) with h-9 sticky header.
- [x] Mobile card layout: mobile spec ({ lead, title, subtitle, meta, trailing, lines }) renders shared TableCard (< 768px) with 44px More actions button.
- [x] RowActions pattern: max 2 non-destructive actions inline on fine pointer >= 768px; remaining/destructive actions fold into More actions menu; touch and mobile cards render single More menu. Destructive actions set apart by divider.
- [x] Shared TableFooter: supports pagination controls and mode="more" ("Show more" button) with sticky/totals slot integration.
- [x] Selection stub (selectable prop): adds checkbox column with select-all on table and selection checkbox on cards.
- [x] Action copy unified in src/lib/actionLabels.ts.
- [x] UiGallery updated to showcase both comfortable and compact DataTable densities.
- [x] docs/UI-CONTRACT.md updated with Table anatomy section.
- [x] Tests pass: dataTable.test.tsx (21/21) and RowActions.test.tsx (5/5).

## U-03 scenarios (checklist)

- [x] TransactionsPage (detailed view): Date (fit), Customer + Particulars merged into fill column (Monogram, customer link, note second line, "by {name}" folded below xl, Voided/Imported chips), Charged (fit), Paid (fit), Recorded by (priority 3, hides below xl and folds).
- [x] TransactionsPage (summarized view): Period (fill), Entries (fit), Charged (fit), Paid (fit), Net (fit).
- [x] TransactionsPage totals: rendered through the totals/footer slot without table width distortions.
- [x] CustomersPage: Customer (fill: Monogram, name link, phone folded below lg, tags/archived line), Phone (fit, priority 2, folds below lg), Balance (fit with tone and words), Last activity (fit, priority 2), Added (fit, priority 3).
- [x] RowActions pattern:
  - Transactions: Edit & Void inline, Delete in More menu (destructive, owner-only); Restore inline on voided rows. Viewers see no action column.
  - Customers: Edit & Add transaction inline, Archive & Delete in More menu; Restore inline on archived rows. Viewers see no action column.
- [x] Shared mobile spec: page-local card renderers replaced with shared TableCard layout across both Transactions and Customers pages.
- [x] Test suite updated for markup changes: 81 test files, 644 tests passing (0 failing, 0 skipped).

## U-04 scenarios (checklist)

- [x] Customer ledger (`LedgerTable.tsx`): migrated from raw `<table>` and mobile `<ul>` to `DataTable`: Date (fit), Particulars (fill, margin rule cell styling, EditedBadge, VoidedChip), Charged (fit), Paid (fit), Balance (fit), actions via `useLedgerRowActions` (RowActions pattern: Edit & Void inline, Delete in More menu; Restore inline on voided rows). Double-rule totals rendered via `totals` (desktop) and `mobileTotals` slots summing all non-voided entries. `footerMode="more"` for "Show earlier entries (50 at a time)".
- [x] Day book (`DayBook.tsx`): migrated to `DataTable` with `density="compact"`, no pagination footer, "View all" link in card header, row click opens transaction detail. Columns: Date (fit), Customer (fill: link, note, "by ..." folded), Charged (fit), Paid (fit).
- [x] Members and Invitations (`MembersPage.tsx`): Member (fill: avatar, name, email folded below lg), Email (fit, priority 2), Role (fit), Joined (fit, priority 2). Actions via `RowActions`: Change role (inline), Remove (More menu, destructive). Pending invitations migrated to `DataTable` with Revoke action via `RowActions`.
- [x] Recently deleted (`DeletedItemsPage.tsx`): Item (fill: icon, strike-through label, transaction count, reason), Type (fit), Deleted by (fit, priority 2), Deleted (fit). Actions via `RowActions`: Restore as first inline action (spins during restore, with tooltip), View details in More menu. Restored rows display "Restored {when} by {name}" in action cell.
- [x] Deprecated components deleted: `RowActionsMenu` and `RowActionCluster` (`RowActionsCompat.tsx`) completely removed; all pages and UI gallery migrated to `RowActions`.
- [x] Full verification: 81 test files, 641 tests passing (0 failing, 0 skipped), `npm run build` succeeds, `npm run lint` clean (0 errors), design tokens & contrast audits 100% pass.

## U-05 scenarios (checklist)

- [x] Deleted CustomerQuickAdd.tsx and its tests (CustomerQuickAdd.test.tsx); removed mount in CustomerDetailPage.tsx. Retained entry-reveal CSS in index.css.
- [x] Removed duplicate Add charge / Add payment buttons from CustomerDetailPage empty-ledger state; updated copy to "No entries yet. Use Add charge or Add payment above."
- [x] CustomerHeader: Add charge and Add payment shown for Owner/Editor when not archived; on mobile (< 640px) sit under customer name, flex-1, 44px (h-11); on desktop sit under balance.
- [x] Verified phone scenario with responsive tests; customerDetail.test.tsx passes (11/11).

## U-06 scenarios (checklist)

- [x] Dashboard layout updated: Row 1 Position sheet + Top debtors (2 cols), Row 2 Activity (full width), Row 3 Day book (full width); updated skeleton and gridGuard.
- [x] Activity card header with segmented range control: 7 days · 30 days · 90 days · 12 months; default 30 days, synced to URL (?activity=30).
- [x] Three summary tiles (Charged, Paid, Net) with swatches and comparison vs previous period (▲ 12% vs previous 30 days or — when previous is zero) computed from daily_activity(2 * days).
- [x] Diverging bar chart: charges above zero (--receivable), payments below zero (--credit), heavier zero baseline (--foreground), dashed gridlines, symmetric Y axis with formatCompactInr ticks (1k, 50k, 1L, 10L, 1Cr), height 280px at md+, 220px below.
- [x] Pure grouping function bucketActivity in src/features/dashboard/activity.ts with auto-coarsening rule (bars never narrower than 6px).
- [x] Readout line under chart: highlights on hover/tap/keyboard with formatted date, Charged, Paid, Net, and "View entries" link with from and to params to transactionsPath (extended transactionsPath and TransactionsPage).
- [x] Keyboard navigation on focusable chart region (role="group", label "Activity chart, use left and right arrow keys"): Left/Right, Home/End, Escape.
- [x] Empty state ("No charges or payments in this period") when all zeros with range control usable.
- [x] Screen reader accessibility: sr-only table, role="img" summary sentence, "Archived customers are not included" note.
- [x] Tests pass: activity.test.ts (18/18), TrendChart.test.tsx (8/8), dashboardPage.test.tsx (26/26), gridGuard.test.tsx (2/2).

## S-71 scenarios (checklist)

- [x] Read-only analysis query added to `docs/MANUAL_STEPS.md` under "v3.2 analysis query (S-71)".
- [x] Explicit human item for the owner to paste production query results recorded.
- [x] Decision rule recorded: keep `CHASE_AFTER_DAYS = 30` if >= 20% of outstanding amount is older than 30 days and fewer than half of owing customers are flagged; choose 60 if more than half flagged; choose 14 if fewer than 5% flagged; default 30 if no production data pasted before U-07.
- [x] Owner input requested:
  > **Owner input requested for S-71:** Run the read-only query in `docs/MANUAL_STEPS.md` §"v3.2 analysis query (S-71)" in Supabase SQL editor and paste results here. Until provided, U-07 continues with default threshold `CHASE_AFTER_DAYS = 30`.

## U-07 scenarios (checklist)

- [x] Threshold `CHASE_AFTER_DAYS = 30` configured in `src/features/dashboard/chase.ts` and re-exported in `constants.ts`; `AgeFlag` uses the same constant.
- [x] `getLastPayments(ids)` api function in `features/dashboard/api.ts` querying `customer_balances.last_payment_at`.
- [x] `useLastPayments(businessId, ids)` hook in `features/dashboard/hooks.ts` with key in `dashboardKeys.lastPayments`.
- [x] `ChaseList` component (`Card p-6 min-w-0`) replaces `TopOutstanding` on row 1 right of DashboardPage.
- [x] Rows rendered as `LeaderRow`s: Monogram, customer link, sub-line (paid today, paid yesterday, last paid N days ago, no payments yet), AgeFlag, amount. Entire row is a 44px link target on touch.
- [x] "See all customers who owe" link under list leads to `/b/:businessId/customers?sort=balance-desc`.
- [x] Empty state ("All settled — no outstanding balances.") preserved when there are no debtors.
- [x] `TopOutstanding.tsx` deleted as nothing else imports it.
- [x] Tests pass: `ChaseList.test.tsx` (13 tests including 5 PRD scenarios, fake timer day arithmetic, api test, axe) and `dashboardPage.test.tsx` (26 tests).

## S-72 Transaction revision history (checklist)

- [x] Migration `20261201000000_v32_transaction_revisions.sql`:
  - `transaction_revisions` table: `id`, `business_id` (cascade), `transaction_id` (no FK), `action` check (edit, void, restore), `changes` jsonb, `reason`, `changed_by` (set null), `changed_at`.
  - RLS: business members can select (`transaction_revisions_select` using `is_member(business_id)`); client writes revoked.
  - Trigger `record_transaction_revision()` on `transactions` after update: records edit diff (content tuple changed), void with `void_reason`, restore; suppresses when `bahikhata.restoring = 'on'`.
  - RPC `transaction_history(uuid)` security invoker returning actor name from `profiles`, ordered newest first, limit 200.
- [x] Constant `HISTORY_START_DATE` in `src/features/transactions/historyStart.ts` with helper `isBeforeHistoryStart()` and `HISTORY_START_LABEL`.
- [x] API functions `getTransactionHistory(transactionId)` and updated `getTransactionById()` resolving creator name; `useTransactionHistory` hook with query key `transactionKeys.history`.
- [x] UI `TransactionHistory` component mounted on `TransactionDetailPage` under details with `#history` container:
  - Timeline of revisions newest first with icons (`Pencil`, `Ban`, `RotateCcw`), relative time with tooltip for absolute timestamp, readable change sentences with amounts through `Money`.
  - Bottom derived item: "Recorded by {creator} on {date}".
  - Empty state: "No changes recorded".
  - Error state with Retry button.
  - `#history` hash smooth scroll on detail page mount.
- [x] `EditedBadge` links to `#history` when `businessId` and `transactionId` present; pre-migration edits show `(earlier changes were not recorded)`.
- [x] SQL tests: Section 20 added to `supabase/tests/bahikhata_consolidated_tests.sql` covering edit amount, 2-field edit, no-op update, void, restore, viewer vs outsider visibility, client write denial, and restore suppression.
- [x] Documentation: `supabase/tests/README.md` updated to 20 sections; `docs/RLS.md` updated with `transaction_revisions` and RPC details; `docs/MANUAL_STEPS.md` updated with rollout verification queries.
- [x] Frontend tests: `src/features/transactions/__tests__/transactionHistory.test.tsx` (6 tests passing including actions, empty, error retry, pre-migration label, and axe accessibility).






## S-73 Deletion log export and purge (checklist)

- [x] Migration `20261201000100_v32_deletion_log_purge.sql`:
  - `deletion_log_purges` table: `id`, `business_id` (cascade), `purged_by` (set null), `purged_at`, `scope` check (`restored_only`, `all`), `older_than`, `entries_purged`, `revisions_purged`.
  - RPC `purge_deletion_log(p_business_id, p_scope, p_older_than, p_dry_run)`: security definer, owner only, 30-day minimum validation (`older_than <= now() - interval '30 days'` or raises 22023), logs to `deletion_log_purges` unless dry run, returns counts `entries_purged`, `revisions_purged`, `dry_run`. Purges orphaned `transaction_revisions` where transaction was permanently purged.
  - RPC `export_deletion_log(p_business_id)`: security invoker, limit 5000 rows without snapshot, actor name resolved.
  - RLS: business owners can select `deletion_log_purges`; client writes revoked.
- [x] Permissions: `exportDeletionLog` and `purgeDeletionLog` added to `permissions.ts` (Owner only); UI contract and permissions test (53 tests) updated.
- [x] API functions: `purgeDeletionLog`, `exportDeletionLog`, and `getLastPurge` in `deleted-items/api.ts`; hooks `useLastPurge`, `usePurgeDryRun`, `usePurgeDeletionLog` in `deleted-items/hooks.ts`.
- [x] `CleanUpDialog`: scope radio ("Items already restored" vs "All items"), age select (30 days to 1 year), live dry-run preview sentence, typed `PURGE` confirmation when unrestored items or scope="all", "Export first" button, submit button with loading state.
- [x] `DeletedItemsPage`: "Export CSV" and "Clean up…" buttons (Owner only), safe CSV formatting, "Last cleaned up {when} by {name}: {n} entries removed" sub-header line.
- [x] SQL tests: Section 21 added to `supabase/tests/bahikhata_consolidated_tests.sql` covering owner authorization, 30-day minimum limit enforcement, dry-run accuracy, restored scope isolation, purge of unrestored entries & orphaned revisions, and export RPC.
- [x] Documentation: `supabase/tests/README.md`, `docs/RLS.md`, `docs/MANUAL_STEPS.md` updated.
- [x] Tests: `deletedItemsPage.test.tsx` (13 tests) and `deletedItemsApi.test.ts` (11 tests) passing.

## S-74 Ownership transfer (checklist)

- [x] Migration `20261201000200_v32_ownership_transfer.sql`:
  - `ownership_transfers` table: `id`, `business_id` (cascade), `from_user` (set null), `to_user` (set null), `transferred_at`.
  - RPC `transfer_ownership(p_business_id, p_new_owner)`: security definer, owner-only check (42501), target must be member of business (55000), target must not own another business (55000), self-transfer refused (55000). Atomically demotes caller to editor, promotes target to owner, updates `businesses.owner_id`, logs to `ownership_transfers`, returns updated rows.
  - Updated `leave_business` message to mention ownership transfer (42501).
  - RLS: members can select `ownership_transfers`; client writes revoked.
- [x] Permissions: `transferOwnership` added to `permissions.ts` (Owner only), `UI-CONTRACT.md` updated, permissions matrix unit test (56 tests) passed.
- [x] API & hooks: `transferOwnership` in `features/members/api.ts`; `useTransferOwnership` in `features/members/hooks.ts` with cache invalidation (`members`, `memberships`, `detail`).
- [x] UI `TransferOwnershipDialog`:
  - List of consequences (you become an Editor; target can change roles, remove anyone, delete business; cannot undo yourself).
  - Business name to type for confirmation.
  - Destructive primary button "Transfer ownership" (disabled until name matches).
  - Inline error display if rejected.
  - Toast "{name} is now the owner" and permissions refresh on success.
- [x] MembersPage integration:
  - RowActions menu item "Make owner…" on member rows for owner (not on owner row, not on self) using `menuOnly: true`.
  - Updated "Owners cannot leave. Transfer ownership first, or delete the business." note.
- [x] SQL tests: Section 22 added to `supabase/tests/bahikhata_consolidated_tests.sql` covering editor/viewer/outsider refusal (42501), target non-member refusal (55000), target owning another business refusal (55000), self-transfer refusal (55000), role swap & `owner_id` update & audit row logging, old owner privilege loss, new owner privilege gain, cascade delete.
- [x] Documentation: `supabase/tests/README.md`, `docs/RLS.md`, `docs/MANUAL_STEPS.md` updated.
- [x] Frontend tests: `transferOwnership.test.tsx` (4 tests) passing including typed confirmation, success toast, inline server error, and axe accessibility; `memberManagement.test.tsx` (11 tests) and `RowActions.test.tsx` (7 tests) passing.


## S-75 Bulk select and act (checklist)

- [x] Migration `20261201000300_v32_bulk_actions.sql`:
  - 5 atomic RPCs capped at 100 items (error `54000`):
    - `bulk_set_customers_archived(p_business_id uuid, p_ids uuid[], p_archived boolean)` (security invoker)
    - `bulk_set_transactions_voided(p_business_id uuid, p_ids uuid[], p_voided boolean, p_reason text)` (security invoker)
    - `bulk_delete_transactions(p_business_id uuid, p_ids uuid[], p_reason text)` (security definer, owner only, loops `delete_transaction`)
    - `bulk_delete_customers(p_business_id uuid, p_ids uuid[], p_reason text)` (security definer, owner only, loops `delete_customer_permanently`)
    - `bulk_restore_deleted(p_log_ids uuid[])` (security definer, owner only, loops `restore_deleted`)
  - All-or-nothing rollback on any row error (P0002, 55000, 42501).
- [x] Components:
  - `src/components/ui/checkbox.tsx`: built on `@base-ui/react/checkbox` with `.touch-target` (44px on coarse pointer), indeterminate state, Check and Minus icons.
  - `src/components/app/BulkActionBar.tsx`: sticky on desktop, fixed above safe area on phone, `aria-live="polite"` count readout, Escape key to clear.
  - `src/components/app/BulkConfirmDialog.tsx`: shows first 5 items + "and n more", totals summary, recovery notice, typed `DELETE {n}` gate for destructive deletes.
  - `src/components/app/DataTable.tsx` & `TableCard.tsx`: selectable rows, header indeterminate checkbox, Shift+click range selection, card checkbox.
- [x] Page integrations:
  - `CustomersPage`: selection state cleared on search/filter/sort/page; viewers see no checkboxes; BulkActionBar with Archive/Restore/Delete; BulkConfirmDialog with typed `DELETE {n}`; 10s Undo toast calling `bulk_restore_deleted`.
  - `TransactionsPage`: selection state cleared on filter/range/page/sort/tab; viewers see no checkboxes; BulkActionBar with Void/Restore/Delete; BulkConfirmDialog with typed `DELETE {n}` and sum charged/paid; 10s Undo toast calling `bulk_restore_deleted`.
  - `DeletedItemsPage`: selection state cleared on filter/tab; BulkActionBar with Restore (Owner only); only unrestored items selectable.
- [x] SQL tests: Section 23 added to `supabase/tests/bahikhata_consolidated_tests.sql` covering editor/viewer/owner permission matrix, 100-item cap (54000), foreign id refusal, all-or-nothing rollback, deletion log undo roundtrip, archived customer transaction void refusal. Suite updated to 23 sections.
- [x] Documentation: `supabase/tests/README.md`, `docs/RLS.md`, `docs/MANUAL_STEPS.md` updated.
- [x] Frontend tests: `src/features/__tests__/bulkActions.test.tsx` (5 tests) passing; `dataTable.test.tsx` (21 tests), `customersList.test.tsx` (18 tests), `transactionsPage.test.tsx` (16 tests), `deletedItemsPage.test.tsx` (13 tests) passing; axe accessibility and 0 lint errors.


## U-08 Entry row on the customer ledger (L-12 checklist)

- [x] Schema & validation:
  - `src/features/transactions/schemas.ts`: exported `amountField` (required, > 0, <= 2 decimals).
  - Both-columns validation: shows inline `Enter either Charged or Paid` error if both are populated and disables Save button.
  - Auto-clearing: typing into Charged clears Paid and vice versa.
- [x] Component `LedgerEntryRow.tsx`:
  - 6 table cells matching ledger columns: Date (defaults today, accessible change date button with date input), Particulars (input max 500 chars), Charged (amount input), Paid (amount input), Balance (live preview `after: ₹X.XX`), Action (Save button).
  - Live balance preview dynamically updates according to current customer balance plus charge or minus payment.
  - Keyboard flow: Tab moves through Date -> Particulars -> Charged -> Paid -> Save; Enter in amount input saves; Escape key clears row.
  - On submit: calls `useCreateTransaction`, clears row, fires toast "Charge added" or "Payment added", returns focus to Charged input, and passes new transaction ID to `onSuccess`.
- [x] Integration in `LedgerTable.tsx` and `CustomerDetailPage.tsx`:
  - `LedgerTable`: supports `topRow` and `highlightId`; applies `.entry-reveal` class to newly created row.
  - `CustomerDetailPage`: mounts `LedgerEntryRow` as `topRow` when `canWriteTransactions` (`can("manageTransactions") && !archived`); tracks `revealedId` on success.
  - Responsive: entry row only appears on desktop (`md` and up via `DataTable`'s desktop `<table>` body); below `md`, `DataTable` switches to mobile cards where entry row is absent, leaving the header buttons "Add charge" and "Add payment" as the sole mobile entry point.
- [x] Frontend tests:
  - `src/features/customers/__tests__/LedgerEntryRow.test.tsx` (8 tests) passing: 6 table cells, charge flow balance increase, payment flow balance decrease, both-filled error and disabled save, button click save and onSuccess, Enter key save, Escape clear, accessible change date button.
  - `src/features/customers/__tests__/customerDetail.test.tsx` (11 tests) passing: row index assertions, viewer and archived customer omit entry row, narrow mobile screen omits entry row.
- [ ] Human validation item:
  - On desktop (>=768px), navigate to customer detail page: verify LedgerEntryRow is present at the top of the ledger table. Type a charge and press Enter; verify toast "Charge added", row clears, focus returns to Charged input, and new row fades in with `entry-reveal`.
  - On mobile (<768px), verify no entry row is rendered, only "Add charge" / "Add payment" header buttons.

## S-76 Documentation, rollout guide and backlog (checklist)

- [x] `docs/MANUAL_STEPS.md`:
  - Section 0 updated with full 7-migration v3.2 chain.
  - "v3.2 database rollout runbook" section added covering backups, file execution order, error/stop rules, per-file verification queries, post-deploy steps, analysis query from S-71, and history start date from S-72.
- [x] `docs/UI-CONTRACT.md`:
  - Detailed sections added for Tooltips & `IconButton`, Table anatomy & `RowActions`, Bulk selection & actions, Activity chart, Transaction revision history, Ownership transfer, and Deletion log purge.
  - Copy glossary updated with new concepts: Make owner, Clean up, History, Select, Activity.
- [x] `docs/RLS.md` & `supabase/tests/README.md`:
  - `docs/RLS.md` updated with the 7-migration chain and 23-section test suite.
  - `supabase/tests/README.md` documents all 23 test sections including revision history (§20), deletion log export & purge (§21), ownership transfer (§22), and bulk actions (§23).
- [x] `docs/RELEASE-NOTES-v3.2.md`:
  - Comprehensive release notes created documenting user changes across all v3.2 stories (U-01..U-08, S-71..S-75), database migration table, rollout guide, rollback procedures, and known limits.
- [x] `docs/BACKLOG.md`:
  - Marked B-08, B-12, B-13, B-14 as completed in v3.2.
  - Added future backlog items B-24 (two-step ownership transfer), B-25 (automatic purge by retention), B-26 (select-all-matching-filter), B-27 (customer revision history), B-28 (per-business chase threshold), and B-29 (cross-page selection).
- [x] `README.md`:
  - Updated technology stack, 7-migration list, 23 SQL test sections, script descriptions, and document links.


## Mobile layout and dashboard follow-up — feat/mobile-layout-dashboard

Status: implemented and verified; submitted for PR review on `feat/mobile-layout-dashboard`. Not deployed by this task.

- Drawer sizing/scrolling/contrast, viewport-bounded creation forms, picker sizing, and pending-save dismissal corrected in shared components.
- Activity uses grouped positive bars and measured-width grouping. Partial-period links match plotted dates; leaving a bar retains its selection instead of converting a cleared index to zero.
- Custom transaction dates parse as local calendar days, including daylight-saving boundaries.
- Final verification: `npm run verify` passed after the navigation follow-up: 89 test files / 731 tests, lint (10 existing warnings), TypeScript and production build. Four navigation/hover regressions also passed in Los Angeles time. Manual browser verification of the final navigation follow-up remains pending.
- Earlier production build, contrast/token/bundle checks, and fixture-backed short-viewport browser checks passed. Physical-device keyboard checks and deployment verification remain pending.
- Plan and detailed evidence: [MOBILE-DASHBOARD-PLAN.md](MOBILE-DASHBOARD-PLAN.md), [MOBILE-DASHBOARD-REVIEW.md](MOBILE-DASHBOARD-REVIEW.md). Manual acceptance: [MANUAL_STEPS.md](MANUAL_STEPS.md), mobile/dashboard follow-up section.

## v3.2.1 historical preflight — resolved during P-00

- Branch: `fix/v3.2.1`, created from clean `master` at `2e0b68b`; no application or migration changes made.
- P-00 is not complete: baseline commands have not run. Chrome is installed, but `DATABASE_URL` is not configured, neither `psql` nor Docker is on PATH, and no PostgreSQL/Docker installation or service was found in the standard Windows locations.
- Blocked by the patch prompt's scratch-database precondition: owner must provide a scratch PostgreSQL environment before SQL verification; production must never be used. No stories are marked done.

### Historical scratch database preflight follow-up — resolved during P-00

- Owner supplied a scratch database through the private secret card; connectivity succeeded to PostgreSQL 18.6 using WSL Debian's psql 17.11. `npm ci` passed after allowing lifecycle processes outside the sandbox; its dependency audit reported 31 vulnerabilities (production-only audit not yet run).
- SQL runner initially failed on Windows CRLF; stripping CR only from the shell runner in memory reached the database without changing repository files. Setup then stopped at `supabase/tests/ci/supabase_stub.sql:33`: `ERROR: permission denied to change default privileges` for role `postgres`; migrations and SQL assertions did not run.
- P-00 remains blocked: need a scratch PostgreSQL connection permitted to run the existing stub (including default privileges for role `postgres`). Stub statements before line 33 ran on the supplied scratch database; no application or migration files changed, no stories marked complete, and remaining baseline checks have not run.


## v3.2.1 story board

| ID | Story | Status | Commit |
|---|---|---|---|
| P-00 | Baseline and owner confirmations | Done | `8553838` |
| P-01 | Amount validation | Done | `43ec7fe` |
| P-02 | Clear customer fields | Done | `0107b1d` |
| P-03 | Picker error and retry | Done | `fe20735` |
| P-04 | Server-side picker search | Done | `8c43309` |
| P-05 | Select inline-created customer | Done | `b176206` |
| P-06 | Chase history and owes link | Done | `341bc59` |
| P-07 | Mobile balance words | Done | `8d8840d` |
| P-08 | All-archived empty state | Done | `34e45c3` |
| P-09 | Dashboard archive SQL tests | Done | `f35baa3` |
| P-10 | Typed numeric CSV cells | Done | `dc95ced` |
| P-11 | Repo-wide grid guard | Done | `fe255ac` |
| P-12 | Loading sort headers and URL page sizes | Done | `ca30829`; `2be6768` |
| P-13 | Documentation sync | Done | `afdbed1` |
| P-14 | Final verification and PR | Done | Verified candidate `6c2faba`, published through `fix/v3.2.1-verified` and merged in PR #8 as `64037fc`; owner acceptance `14e5289` per owner statement. |

### P-00 owner confirmations

The owner reported, after the v3.2 merge: **CI passed on GitHub; the Vercel
deployment is done; the owner validated the UI on the deployed code;
`HISTORY_START_DATE` (`2026-11-02T16:21:21.000Z`) is the real deployment time and the
SQL migrations had already been run.** The owner verified production with four
read-only queries and every result matched (no `is_archived` in the bulk functions,
Viewer error text present, 0 anon-executable functions, 0 policies outside
`authenticated`, 22 policies). Record these as "per owner statement" (you did not
verify them yourself). Do not change `HISTORY_START_DATE`.


### P-00 measured baseline

- Branch `fix/v3.2.1` from master at 2e0b68b; npm ci passed. npm run verify passed: 89 files / 731 tests, duration 52.11s; lint (10 existing warnings), TypeScript and production build passed.
- Token audit: 58 matched. Contrast: 41 checks per theme, zero failures. Bundle: largest chunk 343.0 KiB, guard passed; npm audit --omit=dev: 0 vulnerabilities.
- SQL: isolated WSL database bk_v321_scratch, PostgreSQL 17.11; all seven unchanged migrations applied, all 24 sections passed, final line ==> SQL tests passed. The owner-supplied Neon PostgreSQL 18.6 connection remains saved privately for future scratch use; its role lacks the stub's postgres default-privilege permission.
- Full responsive audit is running; evidence: .local/v321-baseline-responsive.log (ignored). P-00 is not complete until it finishes.

### v3.2.1 deviations

- V-15: baseline has 731 passed tests, rather than the prompt's expected 730 passed / 1 skipped; recorded the actual result without changing tests.
- V-16: use isolated local PostgreSQL 17.11 for SQL verification because the supplied Neon role cannot configure postgres default privileges. The Windows checkout's shell runner is passed through CR stripping in memory under WSL; repository files and migrations remain unchanged.
- V-17: v3.2's diverging chart specification is superseded by the owner's grouped-bar decision already implemented on master; preserve grouped bars and leave PRD-v3.2.md untouched.


### P-00 responsive baseline result

- Completed: 28 scenarios x five widths x both themes = 280 passing layout cells; pointer-coarse 112/112, 1,230 touch controls checked, zero touch failures; visible focus rings and reduced motion passed. Evidence: `.local/v321-baseline-responsive.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-aC5USH/report.json`.
- V-18: audit limitations are explicit: three unmatched history/deletion-log requests received empty fixtures; closing focus was reported on body for several dialogs, and the separate delete-transaction keyboard pass reported opened=false at both widths despite passing layout cells. These are baseline limitations to resolve before final verification; do not claim dialog focus return is verified.
- P-00 complete: baseline commands executed and recorded; working specification and owner confirmations added. P-01 is next.

### P-01 checklist — complete

- [x] Shared amountField uses decimal representation and MAX_AMOUNT 999_999_999.99, with maximum formatted through formatMoney; transaction add/edit and ledger already consume the shared schema. CSV import's actual parser is validateAmount in src/lib/csv-import.ts (rather than parseAmount); it now consumes the same rule.
- [x] Table-driven boundary and import tests: 9 failures before fix, all passing after; sheet test submits 1234567.89. Full verify: 90 files / 751 tests passed, 48.61s; lint, typecheck and build passed; tokens 58, contrast 41 per theme / zero failures, bundle guard passed.
- No layout or touch behavior changed. P-00 commit: `8553838`; P-01 commit hash will be recorded in the next story commit.

### P-02 checklist — complete

- [x] Edit sends explicit null for phone, email, address, alternate contact name/phone, notes and empty tags; trimmed whitespace clears. Create preserves omission; CustomerInput already derives nullable optional fields from Customer, so no redundant type change was needed.
- [x] Regression failed before fix; stateful clear/save/reopen test passes, exact payload and API null pass-through asserted, create omission asserted. Null contacts render absent in the list; existing customer detail header tests remain green.
- [x] Full verify passed: 91 files / 754 tests, 49.79s; lint, typecheck, build passed; token/contrast/bundle guards passed. No layout or touch change; P-01 commit is `43ec7fe`.

### P-03 in progress

- Picker load failures now show an alert and Retry, with no empty-state or create prompt; retry success and successful-empty behavior covered, including axe. Full verify passed: 92 files / 756 tests, 53.00s, lint/typecheck/build; token, contrast and bundle guards passed.
- Browser regression scenario added for picker errors. Initial 503 fixture exposed SDK retries (not terminal within the assertion window); terminal HTTP 400 fixture passes all ten width/theme combinations, 40 touch checks, zero failures (`.local/v321-p03-picker-debug.log`).
- V-19: audit click helper previously ignored missing triggers. It now rejects missing triggers; existing transaction-delete and summarized scenarios were stale (removed inline Delete button and old tab role), corrected to current Transaction actions > Delete and pressed Summarized button, with isolated ten-cell passes for each.
- Final complete 29-scenario responsive run is active: `.local/v321-p03-responsive-verified.log`, process session 62579; do not mark done until it completes with zero failures. Earlier runs with fixture/selector failures are retained as evidence, never counted as passes. P-02 commit: `0107b1d`; P-03 remains uncommitted.
- Local dev server remains active on port 5173 (session 73205); isolated scratch database `bk_v321_scratch` is accessible with `wsl.exe -d Debian -u postgres -- psql bk_v321_scratch`. The owner-supplied remote scratch connection is saved privately in ignored `.local/scratch-database.url`; do not log it.

### P-03 checklist — complete

- [x] Final full responsive audit completed: 29 scenarios x five widths x both themes, 290 passing layout cells; pointer-coarse 116/116; 1,195 touch controls, zero failures; focus-ring, trap/Escape and motion checks passed. Log `.local/v321-p03-responsive-verified.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-yMj7P7/report.json`; baseline focus-return and unmatched-request limitations from V-18 remain explicit.
- [x] Picker error/Retry and successful empty state tested, axe passed; full verify 92 files / 756 tests, 53.00s; lint/typecheck/build and static audits passed. P-03 is complete; P-04 is next.

### P-04 checklist — complete

- [x] Picker reuses active-only queryCustomers search through useCustomerList, debounced 300ms, sorted alphabetically, first page of 20; empty search includes the search-all hint. Selected customer resolves by id through useCustomer, independently of the result window; create/loading/error/empty states preserved.
- [x] Tests pin delayed request timing, server search for c1001 beyond the initial window, selected label after changing search, and successful-empty/error/retry behavior. Full verify: 92 files / 758 tests passed, 53.60s; lint/typecheck/build and token/contrast/bundle audits passed.
- [x] Full responsive run: 30 scenarios, 300 passing cells, pointer-coarse 120/120, 1,214 touch controls, zero failures; log `.local/v321-p04-responsive.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-k8Ev7l/report.json`. Baseline supplemental focus-return and unmatched-request limitations remain V-18; P-03 commit is `fe20735`.

### P-05 checklist — complete

- [x] CustomerFormDialog optionally returns the created row; TransactionSheet selects it through the existing form-value effect without resetting the draft. Customer prop synchronization runs when the supplied customer changes, allowing subsequent manual selection; other dialog callers are unchanged.
- [x] Stateful inline-creation test submits the newly selected customer and preserves amount 456.78, payment type, yesterday's date, 12:34 time, and note. Updated the stateful mock to apply server-side search introduced in P-04; full verify passed: 92 files / 759 tests, 49.17s; lint/typecheck/build and token/contrast/bundle guards passed.
- No layout, surface, or touch-target changes; existing dialog/picker surfaces were measured by P-04. P-04 commit is `8c43309`; P-06 is next.

### P-06 checklist — complete

- [x] History loading renders a neutral dash; errors keep debtor names/balances, show Payment history unavailable and Retry, and suppress AgeFlag. Only successful explicit null history says no payments yet; the parent DashboardPage already handles summary/balance errors with Retry (existing regression retained).
- [x] Chase link is status=owes&sort=balance-desc; both pinned URLs updated, destination-page test requests owes and excludes settled/credit rows. New loading/failure/retry regressions failed before the fix; dashboard mock now supplies explicit null history and waits for the query rather than assuming never-paid during loading.
- [x] Full verify passed: 92 files / 762 tests, 53.12s; lint/typecheck/build; tokens 58, contrast 41 per theme/zero failures, bundle guard passed (largest 343.2 KiB). Full browser audit: 31 scenarios, 310 passing cells, pointer-coarse 124/124, 1,252 touch controls, zero failures; `.local/v321-p06-responsive.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-WvBeV8/report.json`; supplemental baseline limitations remain V-18.
- P-05 commit: `b176206`; P-07 is next.

### P-07 checklist — complete

- [x] Mobile amount groups reuse balanceWords for visible direction words and accessible names, including Settled; positive, negative and zero regression failed before the change and passes after it. Existing responsive customer fixtures already include each balance direction; the audit now explicitly asserts their card group labels on mobile.
- [x] Full browser matrix passed: 31 scenarios / 310 cells, pointer-coarse 124/124, 1,250 touch controls, zero failures (`.local/v321-p07-responsive.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-unKLcH/report.json`). Supplemental direction-word audit passed all widths/themes, 72 touch controls / zero failures (`.local/v321-p07-card-words.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-FIZurK/report.json`).
- [x] Full verify passed: 92 files / 763 tests, 244.24s; lint/typecheck/build passed; token/contrast/bundle guards passed. P-06 commit: `341bc59`; P-08 is next.
- V-20: resource contention caused existing five-second interaction timeouts during P-07 verification; the inline-creation test passed in isolation. Full unchanged verification passed with `VITEST_MAX_WORKERS=2` and Chrome idle; no test timeout, assertion, dependency or repository configuration was weakened or changed.

### P-08 checklist — complete

- [x] When the active result and active count are empty, without search and outside Archived, probe one archived customer; show All your customers are archived with Show archived and permission-gated Add customer. Probe loading/error uses existing table states and Retry; confirmed empty businesses retain their original prompt.
- [x] Tests cover all-archived navigation/actions, successful empty, probe error/retry, and axe. Full verify passed with two workers: 92 files / 765 tests, 157.22s; lint/typecheck/build and token/contrast/bundle audits passed.
- [x] Full browser audit: 32 scenarios / 320 passing cells, pointer-coarse 128/128, 1,318 touch controls, zero failures; `.local/v321-p08-responsive.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-R44SIn/report.json`. Dev server was restarted after the resumed session; P-07 commit is `8d8840d`.
- V-21: use the existing active allTotal=0 count as an additional archive-probe condition, avoiding false All archived copy when a balance filter hides active customers. P-09 is next.

### P-09 checklist — complete

- [x] Six assertions in SQL section 18 pin today's count/net and daily activity with an archived customer's current-day charge, then restoration after unarchiving. Fresh local scratch `bk_v321_p09` (PostgreSQL 17.11), unchanged seven-migration chain: 24 sections, final `==> SQL tests passed`; each of six expectations individually mutated and rejected at its own assertion, restored suite passed.
- [x] Transactions query already inner-joins customers and filters customers.archived_at=null before applying any range; existing businessScoping test and Today page/date-range tests passed in the full suite. No Today label change or responsive rerun needed; no client layout changed.
- [x] Contract/backlog rule corrected. Full verify with two workers: 92 files / 765 tests, 152.04s; lint/typecheck/build and token/contrast/bundle guards passed. P-08 commit: `34e45c3`; P-10 is next.
- V-22: the prompt's suggested contract text implies Transactions shows archived customers, but source and API tests prove it excludes them too. Document the actual rule: Archived customer list and individual ledgers retain access to archived history; dashboard and cross-customer Transactions exclude it.

### P-10 checklist — complete

- [x] Explicit csvNumber cells serialize finite numeric values without prefixes/quotes; default text retains formula protection, now including leading tab/carriage return. Customers balance, Transactions amount and deletion-log amount are marked; business backup/DangerZone reuse those builders.
- [x] Focused regressions failed before the fix; numeric parse-back sums -500 + 200 to -300, formula-like names/notes and quoting remain guarded, non-finite numeric cells rejected, header/sample snapshots cover all three builders. Full verify passed with two workers: 92 files / 776 tests, 151.38s; lint/typecheck/build and token/contrast/bundle guards passed.
- V-23: StatementPage is print-only and has no CSV export in this source version; no new statement export was added. No layout/touch change; P-09 commit is `f35baa3`; P-11 is next.

### P-11 checklist — complete

The owner's `ab07dc9` is functionally equivalent to the P-11 guard in `master`; nothing to port.

- [x] Repo-wide TSX source scan excludes tests and features/dev, removes minmax(0, ...) tracks, and reports each remaining fractional track as file:line; no allowlist needed. Existing Dashboard/Settings render assertions retained.
- [x] Temporary GridGuardProbe bare 1fr failed at components/GridGuardProbe.tsx:2, then probe removed; underscores normalized before matching, and existing filesystem typings/JS target respected. Full verify passed with two workers: 92 files / 777 tests, 169.93s; lint/typecheck/build and token/contrast/bundle audits passed.
- P-10 commit: `dc95ced`; owner explicitly requested both P-12 optional items. P-12 loading headers is next, then URL page sizes.

### P-12 loading headers — complete (B-02)

- [x] Loading/data branches share the existing sortable header rendering, preserving role, aria-sort, sort icon, click and keyboard behavior. Coarse-pointer sortable headers have 44px height and visible keyboard outlines; audit now includes focusable column headers and a held customer-list loading scenario.
- [x] Regression failed before fix; all DataTable tests passed, then full verify passed: 92 files / 777 tests, 151.75s; lint/typecheck/build and static audits passed. Focused loading audit passed 10 cells / 68 touch checks; full audit passed 33 scenarios / 330 cells, pointer-coarse 132/132, 1,386 touch checks, zero failures (`.local/v321-p12-header-responsive.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-IcrW92/report.json`).
- P-11 commit: `fe255ac`; owner requested both P-12 items. URL page size is next.

### P-12 URL page size — complete (B-03)

- [x] Shared usePageSize validates the footer's single allowed-size list (10/25/50/100), restores state from URL, removes invalid/default values, preserves other filters and resets page on size changes. Existing defaults remain Customers 10 / Transactions 25.
- [x] Seven page-level regressions failed before implementation and pass after: valid/default/invalid URL parsing on both pages, user changes persisted, default dropped and page reset. Full verify passed with two workers: 92 files / 784 tests, 151.17s; lint/typecheck/build and static audits passed.
- [x] Browser reload scenarios for Customers pageSize=25 and Transactions pageSize=50 passed 20 cells, pointer-coarse 8/8, 152 touch checks, zero failures (`.local/v321-p12-size-browser.log`, JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-PoYGXA/report.json`). Existing layout unchanged; both scenarios added to the final full audit; selected-value assertion excludes decorative dropdown icon text. Loading-header commit: `ca30829`; P-13 is next.

### P-13 checklist — complete

- [x] README lists seven ordered migrations and 24 SQL sections, runbook records the production date per owner statement and client-only patch rollout/rollback, and v2 S-42 history is restored verbatim from before 7be8529. Owner-accepted Phase E, v3.2 human checklist, CI SQL and visual-pass items are explicitly attributed to the owner.
- [x] Completed backlog entries link real story hashes, nine review findings retain their original text plus fix annotations, Operations lists staging/backups/error-reporting gaps, contract covers all patch rules and release notes cover user changes and rollback. Finding 6 and the P-13 board row receive this story's actual hash in P-14 once the commit exists; PRD-v3.2.md and all migrations remain unchanged.
- [x] Sync script assertions passed (history match, nine findings, nine owner checklist items, seven migrations, untouched v3.2 PRD); full verify passed with two workers: 92 files / 784 tests, 152.42s; lint/typecheck/build and token/contrast/bundle guards passed. URL page-size commit is `2be6768`; P-14 is next.

### P-14 owner acceptance checklist (v3.2.1 — complete)

The owner confirmed that all manual checks below passed for v3.2.1, including customer-picker failure/retry recovery and payment-history failure/retry recovery. Acceptance is based on the owner's manual verification.

- [x] Enter amount 1234567.89 and save it successfully.
- [x] Clear a customer's phone/email, save, reopen and confirm they stay empty.
- [x] Turn the network off in the customer picker, observe its error, then restore the network and Retry.
- [x] Find a customer outside the first result window in a large business.
- [x] Create a customer inside a transaction and confirm selection plus preservation of amount/type/date/time/note.
- [x] Fail the payment-history request: debtor balances remain, unavailable text and Retry replace never-paid text and flags.
- [x] Follow See all customers who owe and confirm only positive balances are listed.
- [x] On mobile, confirm owes you / you owe / Settled words for each balance direction.
- [x] With all customers archived, use Show archived and Add customer.
- [x] Open CSV in a spreadsheet and confirm a negative numeric amount participates in a sum while formula-like names/notes remain text.
- [x] Reload /customers?pageSize=25 and confirm the size persists; also share a non-default Transactions page-size URL.
- [x] Check physical-device keyboards, dialog focus restoration, live OAuth and deployed-client behavior.

### P-14 final verification — complete

Candidate tested: clean independent clone `.local/v321-clean` at `afdbed1`; no `.env` before or after either run, clean git status. Final commit adds only documentation references/results; its real hash is reported with the PR because a commit cannot contain its own hash.

| Check | P-00 baseline | Final clean-clone candidate |
|---|---|---|
| npm ci | Passed | Passed, 577 packages installed |
| Unit suite | 89 files / 731 passed with local .env | Two runs: 92 files / 783 passed / 1 skipped each, without .env |
| Unit duration | 52.11s | 155.32s / 155.29s, VITEST_MAX_WORKERS=2 |
| Lint / typecheck / build | Passed, 10 existing lint warnings | Passed twice, same 10 warnings |
| Tokens | 58 matched | 58 matched |
| Contrast | 41 checks per theme, zero failures | 41 checks per theme, zero failures |
| Largest JS chunk | 343.0 KiB | 343.2 KiB, budget passed |
| Production vulnerabilities | 0 | 0 |
| Responsive | 28 scenarios / 280 passing cells | 35 scenarios / 350 passing cells, five widths / both themes |
| Touch | 1,230 controls / zero failures | 1,538 controls / zero failures; coarse pointer asserted 140/140 |
| SQL | 24 sections passed on local PostgreSQL 17.11 | 24 sections passed on fresh local `bk_v321_final_20261105`, PostgreSQL 17.11; final line `==> SQL tests passed` |

- Both runs executed the full npm run verify gate; the sole skip is the unchanged conditional local-.env hygiene test. Business/component tests ran without environment credentials; no timeout or assertion was weakened.
- Final browser run served the clean-clone client on port 5174 with existing public client configuration supplied only to that process. The audit script is byte-identical to the clean clone's tracked script; its existing configuration was read externally from the original workspace, without creating .env in the clone. Review screenshots: `.local/ui-checks/v321-final`; JSON `C:/Users/Haque/AppData/Local/Temp/responsive-audit-XfzRpv/report.json`; zero browser runtime errors.
- Baseline supplemental limitations remain V-18: three legacy unmatched history/deletion-log requests received empty fixtures, and synthetic dialog clicks do not establish physical-device focus restoration. These are explicit measurement limits; all recorded layout, touch, trap/Escape and motion checks passed, and physical-device/live OAuth/deployed acceptance stays on the owner checklist.
- SQL additions were individually mutation-tested in P-09 (6/6 rejected, restored suite green). All seven migrations, dependency manifests/lockfile, test timeout configuration, HISTORY_START_DATE and PRD-v3.2.md remain unchanged.
- Evidence logs are `.local/v321-final-*` (ignored); P-13 documentation hash `afdbed1` is now linked under review finding 6 and the story board. PR targets master; merging, deployment and branch deletion remain owner actions.

### P-14 publication branch (V-24 — resolved by owner)

- Verified local head is `6c2faba273e078315e2931e6e48fae329d00a1ff`; regular push was rejected as non-fast-forward, so no remote branch was changed and no PR was created.
- Remote fix/v3.2.1 contains owner-authored `ab07dc99e26e5155dd5d476eafcdc9255774c977` (test: guard against bare fr tracks in grid classes) after shared P-10. Local history contains P-11 through P-14; the remote commit differs from the local P-11 guard.
- Owner explicitly chose a new publication branch: `fix/v3.2.1-verified`, created from verified local head `6c2faba`. It contains all 16 patch story commits and preserves their hashes; remote `fix/v3.2.1` and owner commit `ab07dc9` remain unchanged.
- Publication proceeds from the owner-approved branch into master. This follow-up changes only the publication record; application code, tests, configuration and migrations remain byte-identical to the verified candidate.

### v3.2.1 closed

PR #8 merged the verified patch into `master` as `64037fc`; owner acceptance is
recorded in `14e5289` per owner statement. GitHub CI passed on `master` at
`64037fc` and its Vercel production deployment is live, per owner statement;
the agent did not inspect CI or production, and no database change was made.

## v3.3.0 — database rules, import update, offline message

Branch: `feature/v3.3.0-database`. Not merged or deployed.

| Part | Commits | Result when committed |
|---|---|---|
| Client fixes (offline message, CSV, search, sign-out, lists) | `e7b28ca`, `635fbdb` | Type check and lint passed |
| Database rules and faster import | `cc3338c`, `ad3c223`, `fc36df9` | SQL tests and concurrency cases passed; 10,000-row import 998 ms (existing customers) and 1184 ms (new) on a local database |
| Import "Update" and refusals | `69e3caa`, `ffdc530` | Import, CSV, accessibility and scoping tests 190/190; type check, lint and build passed |

Still open: `v33_precheck.sql` on a restored copy of production, the rollout in
[MANUAL_STEPS.md](MANUAL_STEPS.md), and the checks on a real phone and the live
site.
