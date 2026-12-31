#!/usr/bin/env bash
# Runs every migration, then the SQL test suite, against a SCRATCH Postgres database.
# Usage:  DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres bash scripts/run-sql-tests.sh
# The database must be empty. A real Supabase project is refused: this installs a stub `auth` schema and roles.
# A scratch database on another computer needs ALLOW_REMOTE_SCRATCH_DB=1.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to a scratch Postgres database}"
refuse() { echo "REFUSED: $1" >&2; exit 2; }

# These would send psql somewhere other than the host checked below.
unset PGHOST PGHOSTADDR PGSERVICE PGSERVICEFILE

# One plain host only: no lists, no encoded characters, no second "@".
url_pattern='^postgres(ql)?://([^@/?#[:space:]]*@)?(\[[0-9A-Fa-f:.]+\]|[A-Za-z0-9._-]+)(:[0-9]+)?(/[^?#@[:space:]]*)?(\?[^#@[:space:]]*)?$'
[[ "$DATABASE_URL" =~ $url_pattern ]] ||
  refuse "the host in DATABASE_URL cannot be read plainly (percent-encode special characters in the password)"
host=$(printf '%s' "${BASH_REMATCH[3]}" | tr '[:upper:]' '[:lower:]')
query="${BASH_REMATCH[6]#\?}"
while [[ "$host" == *. ]]; do host="${host%.}"; done

if [[ -n "$query" ]]; then
  IFS='&' read -r -a params <<<"$query"
  for param in "${params[@]}"; do
    case "${param%%=*}" in
      host | hostaddr | service | servicefile | *%*) refuse "DATABASE_URL names a second host in its parameters" ;;
    esac
  done
fi

case "$host" in
  supabase.co | *.supabase.co | supabase.com | *.supabase.com) refuse "this is a Supabase host" ;;
  localhost | 127.0.0.1 | "[::1]") ;;
  *) [[ "${ALLOW_REMOTE_SCRATCH_DB:-}" == "1" ]] || refuse "the host is not this computer (set ALLOW_REMOTE_SCRATCH_DB=1 for a scratch database elsewhere)" ;;
esac

found=$(psql "$DATABASE_URL" -X -At -v ON_ERROR_STOP=1 -c "select count(*) from (values ('public.businesses'), ('public.customers'), ('public.transactions')) as t(name) where to_regclass(t.name) is not null" 2>/dev/null) ||
  refuse "could not look inside the database"
[[ "$found" == "0" ]] || refuse "the database already holds BahiKhata tables; use an empty one"

PSQL=(psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -q)

echo "==> installing the Supabase stub"
"${PSQL[@]}" -f supabase/tests/ci/supabase_stub.sql

echo "==> applying migrations in filename order"
for f in $(ls supabase/migrations/*.sql | sort); do
  # From v3.3 on a migration grants authenticated its own table reads, table adds and function calls.
  if [[ "$f" == *_v33_* ]]; then
    for rights in "select, insert on tables" "execute on functions"; do
      "${PSQL[@]}" -c "alter default privileges for role postgres in schema public revoke $rights from authenticated"
    done
  fi
  echo "    $f"
  "${PSQL[@]}" -f "$f" >/dev/null
done

echo "==> running the SQL test suite (any failure stops here)"
if out=$("${PSQL[@]}" -o /dev/null -f supabase/tests/bahikhata_consolidated_tests.sql 2>&1); then
  echo "$out" | sed 's/^psql:[^ ]* //' | grep -E "NOTICE" || true
  echo "==> SQL tests passed"
else
  echo "$out"
  echo "==> SQL tests FAILED"
  exit 1
fi

# The cases one transaction cannot show: races, and the import time limit.
BAHIKHATA_SQL_RUNNER=1 DATABASE_URL="$DATABASE_URL" bash scripts/run-sql-concurrency-tests.sh
