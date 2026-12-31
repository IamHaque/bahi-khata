# Manual steps

Procedures a person runs, with dashboard or CLI access.

## New project

1. Create the Supabase project.
2. Apply all eight migrations once, in filename order (SQL Editor, one file per
   run, or `supabase link --project-ref <ref>` then `supabase db push`):
   1. `20261017000000_bahikhata_consolidated_schema.sql`
   2. `20261101000000_v3_deletion_log_and_integrity.sql`
   3. `20261108000000_v31_last_payment_at.sql`
   4. `20261201000000_v32_transaction_revisions.sql`
   5. `20261201000100_v32_deletion_log_purge.sql`
   6. `20261201000200_v32_ownership_transfer.sql`
   7. `20261201000300_v32_bulk_actions.sql`
   8. `20270101000000_v33_integrity_and_import.sql`
3. Set up Google sign-in and the environment variables as in the
   [README](../README.md).
4. Set the history start date (below), then deploy.

## Error reporting (optional)

1. Create a free Sentry account and a browser JavaScript project. In the
   project's Security & Privacy settings, turn on "Prevent Storing of IP
   Addresses".
2. Add `VITE_SENTRY_DSN` to the Vercel production environment and redeploy.

## Updating production with a new migration

Do not merge to `master` until the migration is applied: merging deploys the
client to Vercel production. Never create test data in a real business.

1. **Back up** production (`pg_dump`, or a dashboard backup).
2. **Rehearse:** restore the backup into a separate local database, run any
   pre-check that comes with the migration (read-only, for example
   `supabase/tests/v33_precheck.sql`), and apply the migration to the copy.
3. **Apply** it to production through the SQL editor, in a quiet moment. If it
   fails, stop; run no further file until the cause is known.
4. **Verify**, reading only. With the old client still live, open the
   dashboard, a ledger, an entry's history and Transactions.
5. **Deploy** the client by merging to `master`, then repeat the read-only
   checks on the live site.

### Read-only database checks

```sql
-- Zero rows: signed-out callers cannot execute public functions.
select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute');

-- Zero rows: every public policy applies only to signed-in users.
select tablename, policyname, roles from pg_policies
 where schemaname = 'public' and roles <> array['authenticated']::name[];

-- 24 policies.
select count(*) from pg_policies where schemaname = 'public';
```

## Rollback

- **Client:** redeploy the previous build in Vercel first. Check in
  [CHANGELOG.md](../CHANGELOG.md) that it works with the current database.
- **Database:** write a new migration that puts back the earlier behaviour.
  Never edit an applied one.
- **Backup restore:** only if data was damaged, because it loses everything
  entered since.

## SQL tests

> **Never run the SQL tests against production or any shared Supabase
> project.** They create users, replace roles and stub the `auth` schema.

Run them against an empty scratch Postgres only:

```bash
bash scripts/check-sql-guard.sh
DATABASE_URL=postgresql://…/scratch npm run test:sql
```

See [supabase/tests/README.md](../supabase/tests/README.md).

## History start date

Transaction history is recorded only from when
`20261201000000_v32_transaction_revisions.sql` was applied to a project. Set
`HISTORY_START_DATE` in `src/features/transactions/historyStart.ts` to that
time (ISO 8601, UTC), then deploy. Entries older than it are treated as having
no earlier history.
