#!/usr/bin/env bash
# The cases one transaction cannot show: two sessions at once, and the import's time limit.
# Run only by run-sql-tests.sh, which checks DATABASE_URL first and applies the migrations.
# These cases commit their own fixtures, so the database is not reusable afterwards.
set -euo pipefail
[[ "${BAHIKHATA_SQL_RUNNER:-}" == "1" ]] || {
  echo "REFUSED: run scripts/run-sql-tests.sh, which checks the database first" >&2
  exit 2
}

PSQL=(psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -q -At)

# check-sql-guard.sh runs the runner against a stand-in psql that has no database behind it.
[[ "$("${PSQL[@]}" -c 'select 1')" == "1" ]] || {
  echo "==> no database behind psql; concurrency cases skipped"
  exit 0
}

failed=0
fail() {
  echo "FAIL: $1"
  failed=1
}

echo "==> perf: 10,000-row imports under the 8 s statement limit"
# Each import is rolled back, so both meet the same business with 10,000 entries.
perf_sql=$(
  cat <<'SQL'
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data)
values ('eeeeeeee-0000-0000-0000-000000000001', 'perf@example.com', '{"full_name":"Perf"}');
insert into public.businesses (id, owner_id, name)
values ('eeeeeeee-0000-0000-0000-00000000000b', 'eeeeeeee-0000-0000-0000-000000000001', 'Perf');
insert into public.customers (business_id, name, phone, created_by)
select 'eeeeeeee-0000-0000-0000-00000000000b', 'Perf ' || g, '0' || g, 'eeeeeeee-0000-0000-0000-000000000001'
  from generate_series(1, 500) g;
insert into public.transactions (business_id, customer_id, type, amount, occurred_at, created_by)
select c.business_id, c.id, 'charge', 10, now() - interval '30 days', c.created_by
  from public.customers c, generate_series(1, 20)
 where c.business_id = 'eeeeeeee-0000-0000-0000-00000000000b';
analyze;

create table public.v33_perf (name text, customers text, entries text);
insert into public.v33_perf
select 'existing customers', '[]',
       jsonb_agg(jsonb_build_object('customer_name', 'Perf ' || (g % 500 + 1), 'customer_phone', '0' || (g % 500 + 1),
         'type', 'charge', 'amount', 12.5, 'occurred_at', '2024-01-10T10:00:00Z', 'note', 'row ' || g))::text
  from generate_series(1, 10000) g;
insert into public.v33_perf
select 'new customers',
       (select jsonb_agg(jsonb_build_object('name', 'New ' || g, 'phone', '9' || g)) from generate_series(1, 2000) g)::text,
       jsonb_agg(jsonb_build_object('customer_name', 'New ' || (g % 2000 + 1), 'customer_phone', '9' || (g % 2000 + 1),
         'type', 'payment', 'amount', 12.5, 'occurred_at', '2024-01-10T10:00:00Z', 'note', 'row ' || g))::text
  from generate_series(1, 10000) g;
grant select on public.v33_perf to authenticated;
SQL
)
"${PSQL[@]}" <<<"$perf_sql"

for name in 'existing customers' 'new customers'; do
  # statement_timeout is what fails an import over 8 s.
  out=$("${PSQL[@]}" -v name="$name" <<'SQL'
begin;
select set_config('request.jwt.claims', '{"sub":"eeeeeeee-0000-0000-0000-000000000001","email":"perf@example.com"}', true) \g /dev/null
set local role authenticated;
set local statement_timeout = '8s';
select clock_timestamp() as started \gset
select public.import_entries('eeeeeeee-0000-0000-0000-00000000000b', customers::jsonb, entries::jsonb, '[]', null) ->> 'transactions_created' as added
  from public.v33_perf where name = :'name' \gset
select format('perf 10,000 rows, %s: %s entries in %s ms', :'name', :'added', round(extract(epoch from clock_timestamp() - :'started'::timestamptz) * 1000));
rollback;
SQL
  ) || fail "perf, $name: the import did not finish within 8 s"
  echo "$out"
  [[ $out == *": 10000 entries in "* ]] || fail "perf, $name: expected 10000 entries added"
done

echo "==> races: two sessions at once"
"${PSQL[@]}" <<'SQL'
create table public.v33_race_done (at timestamptz default now());
SQL

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# A business of its own for each case: owner <n>1, editor <n>2, one customer with one entry of 10.
owner() { echo "eeeeeeee-0000-0000-000$1-000000000001"; }
member() { echo "eeeeeeee-0000-0000-000$1-000000000002"; }
biz() { echo "eeeeeeee-0000-0000-000$1-00000000000b"; }
customer() { echo "eeeeeeee-0000-0000-000$1-00000000000c"; }
entry() { echo "eeeeeeee-0000-0000-000$1-00000000000d"; }

fixture() {
  "${PSQL[@]}" <<SQL
insert into auth.users (id, email) values ('$(owner "$1")', 'owner$1@example.com'), ('$(member "$1")', 'member$1@example.com');
insert into public.businesses (id, owner_id, name) values ('$(biz "$1")', '$(owner "$1")', 'Race $1');
insert into public.business_members (business_id, user_id, role) values ('$(biz "$1")', '$(member "$1")', 'editor')
  on conflict do nothing;
insert into public.customers (id, business_id, name, created_by) values ('$(customer "$1")', '$(biz "$1")', 'Asha', '$(owner "$1")');
insert into public.transactions (id, business_id, customer_id, type, amount, occurred_at, created_by)
values ('$(entry "$1")', '$(biz "$1")', '$(customer "$1")', 'charge', 10, now(), '$(owner "$1")');
SQL
}

# One signed-in request: user id, statement.
as() {
  printf "begin;\nselect set_config('request.jwt.claims', '{\"sub\":\"%s\"}', true) \\\\g /dev/null\nset local role authenticated;\n%s;\n" "$1" "$2"
}

# race <A user> <A statement> <B user> <B statement>
# A runs and holds its transaction open until B is waiting on a lock, or has already
# finished; then it commits. Leaves B's output in $b_out, its exit status in $b_status,
# and 1 in $b_waited if B was seen waiting on a lock.
race() {
  "${PSQL[@]}" -c 'truncate public.v33_race_done'
  {
    as "$1" "$2"
    cat <<'SQL'
reset role;
select pg_advisory_lock(33033) \g /dev/null
do $$
begin
  for i in 1..200 loop
    perform pg_stat_clear_snapshot();
    exit when exists (select 1 from pg_stat_activity where application_name = 'v33b' and wait_event_type = 'Lock')
           or exists (select 1 from public.v33_race_done);
    perform pg_sleep(0.05);
  end loop;
end $$;
select pg_stat_clear_snapshot() \g /dev/null
select 'B_WAITED' from pg_stat_activity where application_name = 'v33b' and wait_event_type = 'Lock';
commit;
SQL
  } | "${PSQL[@]}" >"$work/a" 2>&1 &
  local a=$!
  until [[ "$("${PSQL[@]}" -c "select count(*) from pg_locks where locktype = 'advisory' and objid = 33033")" == "1" ]]; do
    kill -0 "$a" 2>/dev/null || break
    sleep 0.05
  done
  b_status=0
  b_out=$({ as "$3" "$4"; echo 'commit;'; } | PGAPPNAME=v33b "${PSQL[@]}" 2>&1) || b_status=$?
  "${PSQL[@]}" -c 'insert into public.v33_race_done default values'
  wait "$a" || fail "session A: $(cat "$work/a")"
  b_waited=0
  if grep -q B_WAITED "$work/a"; then b_waited=1; fi
}

# B must have waited for A, then succeeded, or been refused with exactly the text in $2.
check_b() {
  [[ $b_waited == 1 ]] || fail "$1: session B was never seen waiting on a lock"
  if [[ -z $2 ]]; then
    [[ $b_status == 0 ]] || fail "$1: session B failed: $b_out"
  elif [[ $b_status == 0 || $b_out != *"ERROR:  $2"* ]]; then
    fail "$1: session B expected '$2', got status $b_status: $b_out"
  fi
}

one_owner() {
  [[ "$("${PSQL[@]}" -c "select count(*) = 1 and bool_and(m.user_id = b.owner_id)
      from public.business_members m join public.businesses b on b.id = m.business_id
     where m.business_id = '$(biz "$1")' and m.role = 'owner'")" == "t" ]]
}

# owner_race <n> <name> <order> <user of the other call: owner|member> <the other call> <B's refusal, or ''>
owner_race() {
  local n=$1 transfer before=$failed
  failed=0
  fixture "$n"
  transfer="select public.transfer_ownership('$(biz "$n")', '$(member "$n")')"
  if [[ $3 == transfer-first ]]; then
    race "$(owner "$n")" "$transfer" "$("$4" "$n")" "$5"
  else
    race "$("$4" "$n")" "$5" "$(owner "$n")" "$transfer"
  fi
  check_b "$2, $3" "$6"
  one_owner "$n" || fail "$2, $3: the owner row and owner_id disagree"
  # An expected success must have moved the business, or a transfer that did nothing would pass.
  if [[ -z $6 ]]; then
    [[ "$("${PSQL[@]}" -c "select owner_id from public.businesses where id = '$(biz "$n")'")" == "$(member "$n")" ]] ||
      fail "$2, $3: the business did not move to the new owner"
  fi
  [[ $failed == 1 ]] || echo "ok: $2, $3"
  failed=$((failed | before))
}

leave() { echo "select public.leave_business('$(biz "$1")')"; }
remove() { echo "select public.remove_member('$(biz "$1")', '$(member "$1")')"; }
demote() { echo "select public.change_member_role('$(biz "$1")', '$(member "$1")', 'viewer')"; }
gone='Choose a member of this business.'
owner_race 1 'transfer vs leave' transfer-first member "$(leave 1)" 'Owners cannot leave. Transfer ownership first, or delete the business.'
owner_race 2 'transfer vs remove' transfer-first owner "$(remove 2)" 'Only the owner can remove members.'
owner_race 3 'transfer vs role change' transfer-first owner "$(demote 3)" 'Only the owner can change roles.'
owner_race 4 'transfer vs leave' transfer-second member "$(leave 4)" "$gone"
owner_race 5 'transfer vs remove' transfer-second owner "$(remove 5)" "$gone"
# A viewer can be made owner, so here the transfer goes through.
owner_race 6 'transfer vs role change' transfer-second owner "$(demote 6)" ''

fixture 7
race "$(member 7)" "update public.transactions set amount = 20 where id = '$(entry 7)'" \
  "$(owner 7)" "select public.delete_customer_permanently('$(customer 7)', '$(biz 7)')"
check_b 'delete customer vs edit' ''
"${PSQL[@]}" >/dev/null <<SQL || fail "delete vs edit: restoring failed"
$(as "$(owner 7)" "select public.restore_deleted(id) from public.deletion_log where entity_id = '$(customer 7)'")
commit;
SQL
amount=$("${PSQL[@]}" -c "select amount::int from public.transactions where id = '$(entry 7)'")
if [[ $amount == 20 ]]; then
  [[ $b_waited == 1 && $b_status == 0 ]] && echo "ok: delete customer vs edit"
else
  fail "delete customer vs edit: restored amount '$amount', expected 20"
fi

fixture 8
# Before this release there is only import_history, which is what old clients call.
import_call() {
  local rows="'[{\"customer_name\":\"Asha\",\"type\":\"charge\",\"amount\":1,\"occurred_at\":\"2024-01-01\",\"note\":\"imported\"}]'"
  if [[ "$("${PSQL[@]}" -c "select to_regprocedure('public.import_entries(uuid,jsonb,jsonb,jsonb,bigint)') is null")" == "t" ]]; then
    echo "select public.import_history('$(biz 8)', '[]', $rows)"
  else
    echo "select public.import_entries('$(biz 8)', '[]', $rows, '[]', null)"
  fi
}
import=$(import_call)
race "$(owner 8)" "$import" "$(member 8)" "$import"
during=$b_out
after=$({ as "$(member 8)" "$import"; echo 'commit;'; } | "${PSQL[@]}" 2>&1) || true
rows=$("${PSQL[@]}" -c "select count(*) from public.transactions where business_id = '$(biz 8)' and note = 'imported'")
if [[ $b_waited == 0 && $during == *"ERROR:  Another import is running"* && $after == *"Another import finished"* && $rows == 1 ]]; then
  echo "ok: two imports"
else
  fail "two imports: rows $rows; while open: $during; after: $after"
fi

echo "==> pre-check: finds the rows the new rules would refuse"
"${PSQL[@]}" >/dev/null <<SQL
insert into public.transactions (business_id, customer_id, type, amount, note, status, occurred_at, created_by) values
  ('$(biz 8)', '$(customer 8)', 'charge', -1, null, 'active', now() + interval '30 days', '$(owner 8)'),
  ('$(biz 8)', '$(customer 8)', 'charge', 1, repeat('x', 501), 'voided', now(), '$(owner 8)');
insert into public.business_invitations (business_id, email, role, invited_by)
values ('$(biz 8)', 'member8@example.com', 'viewer', '$(owner 8)');
update public.businesses set owner_id = '$(member 7)' where id = '$(biz 7)';
SQL
expected='amounts outside the limits|1
names and notes outside the limits|1
dates more than a day ahead|1
voided entries without a void time|1
businesses whose owner row differs from owner_id|1
pending invitations to current members|1'
found=$("${PSQL[@]}" -f supabase/tests/v33_precheck.sql | tr -d '\r')
[[ $found == "$expected" ]] || fail "pre-check: $found"

[[ $failed -eq 0 ]] || exit 1
echo "==> concurrency cases passed"
