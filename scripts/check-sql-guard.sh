#!/usr/bin/env bash
# Proves that run-sql-tests.sh refuses an unsafe database before it writes anything.
# A fake psql stands in for the real one, so nothing is ever connected to.
# Usage:  bash scripts/check-sql-guard.sh
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat >"$tmp/psql" <<'FAKE'
#!/usr/bin/env bash
echo "$*" >>"$PSQL_LOG"
env | grep -E '^PG(HOST|HOSTADDR|SERVICE)=' >>"$PSQL_LOG" || true
# A real psql can quote the password back when it rejects the address.
if [[ -n "${FAKE_FAIL:-}" ]]; then
  echo "psql: error: $*" >&2
  exit 1
fi
case " $* " in *" -c "*) echo "${FAKE_FOUND:-0}" ;; esac
FAKE
chmod +x "$tmp/psql"
export PATH="$tmp:$PATH" PSQL_LOG="$tmp/log"
unset ALLOW_REMOTE_SCRATCH_DB FAKE_FOUND FAKE_FAIL PGHOST PGHOSTADDR PGSERVICE

pw=s3cret-pw
failed=0

# run <url> [NAME=value ...]
run() {
  : >"$PSQL_LOG"
  env DATABASE_URL="$1" "${@:2}" bash scripts/run-sql-tests.sh >"$tmp/out" 2>"$tmp/err"
  code=$?
}
fail() {
  echo "FAIL: $1"
  failed=1
}
no_password() { ! grep -q "$pw" "$tmp/out" "$tmp/err" || fail "$1 (password printed)"; }

# refused <name> <url> [NAME=value ...]: psql is never called
refused() {
  run "${@:2}"
  [[ $code -ne 0 ]] && grep -q REFUSED "$tmp/err" && [[ ! -s "$PSQL_LOG" ]] || fail "$1"
  no_password "$1"
}

# runs <name> <url> [NAME=value ...]: the stub is the first file psql is given
runs() {
  run "${@:2}"
  ! grep -v -e ' -X ' -e '^PG' "$PSQL_LOG" | grep -q . || fail "$1 (psql called without -X)"
  [[ $code -eq 0 ]] && grep -m1 -- ' -f ' "$PSQL_LOG" | grep -q -- '-f supabase/tests/ci/supabase_stub.sql$' || fail "$1"
  no_password "$1"
}

url() { echo "postgresql://postgres:$pw@$1"; }

for host in db.abc.supabase.co DB.ABC.SUPABASE.CO supabase.com aws-0.pooler.supabase.com db.abc.supabase.co.; do
  refused "$host" "$(url "$host:5432/postgres")"
  refused "$host, remote allowed" "$(url "$host:5432/postgres")" ALLOW_REMOTE_SCRATCH_DB=1
done

for host in db.example.org 10.0.0.5; do
  refused "$host" "$(url "$host:5432/postgres")"
done
runs "db.example.org, remote allowed" "$(url db.example.org:5432/postgres)" ALLOW_REMOTE_SCRATCH_DB=1

# plain <name> <url>: refused by the plain-host rule, so the remote opt-in must not let it through
plain() {
  refused "$1" "$2"
  refused "$1, remote allowed" "$2" ALLOW_REMOTE_SCRATCH_DB=1
}

plain "two hosts" "$(url localhost,db.abc.supabase.co/postgres)"
for param in host hostaddr service h%6Fst; do
  refused "$param parameter" "$(url "localhost/postgres?$param=db.abc.supabase.co")"
done
plain "second @" "$(url localhost@db.abc.supabase.co/postgres)"
plain "encoded dot" "$(url db%2Eabc.supabase.co/postgres)"
refused "keyword string" "host=localhost dbname=x password=$pw"
plain "empty host" "$(url /postgres)"

# The cases above are also refused as Supabase or remote hosts; these only the plain-host rule stops.
for hosted in localhost,db.example.org localhost@db.example.org db%2Eexample.org; do
  refused "$hosted, remote allowed" "$(url "$hosted/postgres")" ALLOW_REMOTE_SCRATCH_DB=1
done

run "$(url localhost:5432/postgres)" FAKE_FOUND=1
[[ $code -ne 0 ]] && grep -q REFUSED "$tmp/err" && ! grep -q -- ' -f ' "$PSQL_LOG" || fail "database already used"
no_password "database already used"

run "$(url localhost:5432/postgres)" FAKE_FAIL=1
[[ $code -ne 0 ]] && grep -q REFUSED "$tmp/err" || fail "probe fails"
no_password "probe fails"

runs "inherited PG variables" "$(url localhost:5432/postgres)" PGHOSTADDR=10.0.0.5 PGHOST=db.abc.supabase.co PGSERVICE=prod
! grep -q '^PG' "$PSQL_LOG" || fail "inherited PG variables reached psql"

for host in localhost 127.0.0.1 "[::1]"; do
  runs "$host" "$(url "$host:5432/postgres")"
done

[[ $failed -eq 0 ]] || exit 1
echo "SQL guard check passed"
