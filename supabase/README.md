# Supabase

The database schema, security policies and SQL tests.

```
supabase/
  migrations/   SQL migration files, applied in filename order
  tests/        SQL tests and the pre-migration check
```

Applied migrations are frozen: never edit one. A fix or change is a new file.

## Applying migrations

Follow [docs/MANUAL_STEPS.md](../docs/MANUAL_STEPS.md), which covers backups,
rehearsal, verification and rollback.

With the [Supabase CLI](https://supabase.com/docs/guides/cli), for a local
instance in Docker:

```bash
supabase start      # starts local Supabase
supabase db reset   # resets the local database and applies all migrations
```

## More

- [docs/RLS.md](../docs/RLS.md): who can do what
- [tests/README.md](tests/README.md): running the SQL tests
