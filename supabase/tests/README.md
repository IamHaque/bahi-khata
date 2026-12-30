# Supabase SQL tests (RLS, integrity and RPC behaviour)

One consolidated suite proves the database enforces the rules the UI also
enforces: row-level security per role, referential integrity, RPC
behaviour, audit stamping and the v3 deletion/restore flow. It is plain
SQL on purpose: it runs anywhere a Postgres connection is available and
needs no extra tooling.

## How to run

```sh
npm run test:sql          # = bash scripts/run-sql-tests.sh
```

`DATABASE_URL` must point at an **empty scratch** database. The script
installs a stub `auth` schema and the `anon`/`authenticated` roles (see
`ci/supabase_stub.sql`), applies the migrations itself in filename order,
then runs the suite. Do not apply them first. CI runs exactly this in the
`sql` job against a throwaway `postgres:16` service.

Before writing anything, the script refuses:

- a Supabase host (`supabase.co`, `supabase.com` and their subdomains),
  always;
- a host that is not this computer, unless `ALLOW_REMOTE_SCRATCH_DB=1` is
  set for a scratch database elsewhere;
- an address whose host cannot be read plainly;
- a database that already holds BahiKhata tables.

It ignores psql start-up files and inherited `PGHOST`, `PGHOSTADDR`,
`PGSERVICE` and `PGSERVICEFILE`.

The runner stops at the first failure; success prints one NOTICE per
section and `==> SQL tests passed`, then runs
`scripts/run-sql-concurrency-tests.sh` and ends with
`==> concurrency cases passed`.

## Cases that need more than one transaction

`scripts/run-sql-concurrency-tests.sh` (called only by the runner) holds:

- 10,000-row imports under the 8 s statement limit, with the time taken;
- two sessions at once: ownership transfer against leave, remove and role
  change in both orders, deleting a customer against an edit, two imports;
- a check of `v33_precheck.sql`.

These commit their fixtures, so they leave data behind.

## Before applying a migration

`v33_precheck.sql` is read-only. Run it against the target database before
`20270101000000_v33_integrity_and_import.sql` to count stored rows that the
new rules would refuse to have written again.

## Structure

- **One transaction, rolled back at the end** — the suite leaves no test
  data behind (the concurrency cases do). The migrations stay, so use a new database for each run.
- **Shared helpers live at the top** (in `pg_temp`): fixture creators and
  assertion helpers used by every section.
- **Each section runs inside its own savepoint** and ends with
  `rollback to savepoint`, so every section starts from an empty database
  and can reuse the same fixture UUIDs without colliding.
- Any failure raises `TEST FAILED: <what> — expected X, got Y` and stops.

## Sections (25)

| # | Section | Origin |
| --- | --- | --- |
| 01 | Schema contract | new |
| 02 | Foundation triggers, constraints, `create_business()` | new (0001) |
| 03 | Membership RLS | was `0002_rls_membership` |
| 04 | `my_invitations()` | was `0002b_my_invitations` |
| 05 | Membership management | was `0002c_membership_management` |
| 06 | `business_exists()` | was `0003b_business_exists` |
| 07 | Archive / restore / permanent delete of customers | was `0004_archive_delete_customers` |
| 08 | Void with reason / `restore_transaction()` | was `0005_void_restore` |
| 09 | `customer_ledger()` running balance | was `0006_customer_ledger` |
| 10 | `transaction_rollup()` | was `0006b_transaction_rollup` (+ new) |
| 11 | `daily_activity()` | was `0007_daily_activity` |
| 12 | `import_history()` | was `0008_import_history` |
| 13 | `customer_balances` view + embed relationship | new (0009, 0010) |
| 14 | Hardening: function privileges, `business_id` immutability | new |
| 15 | `delete_transaction()` + deletion log | new (v3) |
| 16 | Delete a customer + restore deleted items | new (v3) |
| 17 | Actor stamping (audit integrity) | new (v3) |
| 18 | `last_activity_at` + timezone-aware dashboard | new (v3) |
| 19 | `last_payment_at` (Who to chase) | new (v3.1) |
| 20 | Transaction revision history (S-72) | new (v3.2) |
| 21 | Deletion log export and purge (S-73) | new (v3.2) |
| 22 | Ownership transfer (S-74) | new (v3.2) |
| 23 | Bulk select and act (S-75) | new (v3.2) |
| 24 | Ledger rules in the database and the import (`20270101000000`) | new (v3.3) |
| 25 | Every v3.2 function runs | new (v3.2) |

The ten per-migration files these replaced are archived in
`supabase/tests_archive/` (the migrations themselves live in
`supabase/migrations_archive/`).

## Adding tests

**Add a new section for every new migration.** Same pattern: a savepoint,
fixtures via the shared helpers, assertions, `rollback to savepoint`, and
a `NOTICE '--- NN <name>'` header so the run output stays readable. When a
migration changes behaviour, update its section in the same change.

Fixtures are fake UUIDs with `@example.com` emails — no secrets, ever.
