-- ============================================================================
-- v3.3.0 — ledger rules in the database, and an import that fits the time limit.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Import
-- ----------------------------------------------------------------------------

-- One row per finished import: how a second import learns that the ledger
-- moved since its file was checked.
create table if not exists public.import_runs (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists import_runs_business_latest_idx
  on public.import_runs (business_id, id desc);

alter table public.import_runs enable row level security;

drop policy if exists "import_runs_select" on public.import_runs;
create policy "import_runs_select" on public.import_runs
  for select to authenticated
  using (public.has_role(business_id, 'viewer'));

drop policy if exists "import_runs_insert" on public.import_runs;
create policy "import_runs_insert" on public.import_runs
  for insert to authenticated
  with check (public.has_role(business_id, 'editor'));

grant select, insert on public.import_runs to authenticated;
revoke all on public.import_runs from anon;
revoke update, delete, truncate on public.import_runs from authenticated;


create or replace function public.import_entries(
  p_business_id uuid,
  p_customers jsonb,     -- [{"name", "phone"}] — the NEW customers
  p_transactions jsonb,  -- [{"customer_name","customer_phone","type","amount","occurred_at","note"}]
  p_updates jsonb,       -- [{"id", "old": {type, amount, occurred_at, note}, "new": {…}}]
  p_last_import bigint   -- newest import_runs.id the caller checked the file against
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  c_changed constant text := 'Some entries changed since you checked this file. Check it again.';
  c_archived constant text := 'Customer is archived. Restore them first.';
  v_updates jsonb := coalesce(p_updates, '[]'::jsonb);
  v_bad record;
  v_customers_created bigint;
  v_transactions_created bigint;
  v_transactions_updated bigint;
begin
  if not public.has_role(p_business_id, 'editor') then
    raise exception 'You do not have permission to change these items.' using errcode = '42501';
  end if;

  if jsonb_array_length(coalesce(p_transactions, '[]'::jsonb)) + jsonb_array_length(v_updates) > 10000 then
    raise exception 'An import can have at most 10,000 rows.' using errcode = '55000';
  end if;

  -- Not a waiting lock: the wait would count against the statement time limit.
  if not pg_try_advisory_xact_lock(hashtextextended(p_business_id::text, 0)) then
    raise exception 'Another import is running for this business. Wait a moment, then check the file again.'
      using errcode = '55000';
  end if;

  if (select max(id) from public.import_runs where business_id = p_business_id)
     is distinct from p_last_import then
    raise exception 'Another import finished after you checked this file. Check it again.'
      using errcode = '55000';
  end if;

  insert into public.customers (business_id, name, phone, created_by)
  select p_business_id, c.name, nullif(c.phone, ''), auth.uid()
    from jsonb_to_recordset(coalesce(p_customers, '[]'::jsonb)) as c(name text, phone text);
  get diagnostics v_customers_created = row_count;

  -- Matched on the key the client previewed on, lower(name) + phone, once per
  -- distinct key; the oldest customer wins.
  with entries as materialized (
    select *
      from rows from (
             jsonb_to_recordset(coalesce(p_transactions, '[]'::jsonb))
             as (customer_name text, customer_phone text, type text, amount numeric,
                 occurred_at timestamptz, note text)
           ) with ordinality
  ),
  matches as (
    select distinct on (k.name_key, k.phone_key)
           k.name_key, k.phone_key, c.id, c.archived_at is not null as archived
      from (select distinct lower(customer_name) as name_key,
                            coalesce(customer_phone, '') as phone_key
              from entries) k
      join public.customers c
        on c.business_id = p_business_id
       and c.deleted_at is null
       and lower(c.name) = k.name_key
       and coalesce(c.phone, '') = k.phone_key
     order by k.name_key, k.phone_key, c.created_at
  ),
  matched as materialized (
    select e.*, m.id as customer_id, m.archived
      from entries e
      left join matches m
        on m.name_key = lower(e.customer_name)
       and m.phone_key = coalesce(e.customer_phone, '')
  ),
  bad as materialized (
    select customer_name, customer_id
      from matched
     where customer_id is null or archived
     order by ordinality
     limit 1
  ),
  added as (
    insert into public.transactions (
      business_id, customer_id, type, amount, occurred_at, note, source, status, created_by
    )
    select p_business_id, customer_id, type::transaction_type, amount, occurred_at,
           nullif(note, ''), 'import'::transaction_source, 'active'::transaction_status, auth.uid()
      from matched
     where not exists (select 1 from bad)
    returning 1
  )
  select (select count(*) from added) as added,
         exists (select 1 from bad) as found,
         (select customer_name from bad) as customer_name,
         (select customer_id from bad) as customer_id
    into v_bad;

  if v_bad.found then
    if v_bad.customer_id is null then
      raise exception 'Import failed: no customer matched for "%"', v_bad.customer_name
        using errcode = '55000';
    end if;
    raise exception '%', c_archived using errcode = '55000';
  end if;
  v_transactions_created := v_bad.added;

  if (select count(*) <> count(distinct (u ->> 'id')::uuid) from jsonb_array_elements(v_updates) u) then
    raise exception '%', c_changed using errcode = '55000';
  end if;

  if exists (
    select 1
      from jsonb_array_elements(v_updates) u
      join public.transactions t on t.id = (u ->> 'id')::uuid and t.business_id = p_business_id
      join public.customers c on c.id = t.customer_id
     where c.archived_at is not null
  ) then
    raise exception '%', c_archived using errcode = '55000';
  end if;

  -- An entry matches only while it still holds every old value.
  update public.transactions t
     set type = (u.new ->> 'type')::transaction_type,
         amount = (u.new ->> 'amount')::numeric,
         occurred_at = (u.new ->> 'occurred_at')::timestamptz,
         note = case when (u.new ->> 'note') is not distinct from (u.old ->> 'note') then t.note
                     else nullif(u.new ->> 'note', '') end
    from jsonb_to_recordset(v_updates) as u(id uuid, old jsonb, new jsonb)
   where t.id = u.id
     and t.business_id = p_business_id
     and t.status <> 'voided'
     and t.type::text is not distinct from (u.old ->> 'type')
     and t.amount is not distinct from (u.old ->> 'amount')::numeric
     and t.occurred_at is not distinct from (u.old ->> 'occurred_at')::timestamptz
     and t.note is not distinct from (u.old ->> 'note');
  get diagnostics v_transactions_updated = row_count;
  if v_transactions_updated <> jsonb_array_length(v_updates) then
    raise exception '%', c_changed using errcode = '55000';
  end if;

  insert into public.import_runs (business_id) values (p_business_id);

  return jsonb_build_object(
    'customers_created', v_customers_created,
    'transactions_created', v_transactions_created,
    'transactions_updated', v_transactions_updated
  );
end;
$$;

revoke execute on function public.import_entries(uuid, jsonb, jsonb, jsonb, bigint) from public, anon;
grant execute on function public.import_entries(uuid, jsonb, jsonb, jsonb, bigint) to authenticated;


-- The old client's signature. It checked against nothing, so it passes the
-- current latest run: imports are still recorded and cannot overlap.
create or replace function public.import_history(
  p_business_id uuid,
  p_customers jsonb,
  p_transactions jsonb
)
returns jsonb
language sql
security invoker
set search_path = public
as $$
  select public.import_entries(
    p_business_id, p_customers, p_transactions, '[]'::jsonb,
    (select max(id) from public.import_runs where business_id = p_business_id)
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Guards
--    Like the actor stamps, they apply to signed-in users only: fixtures,
--    restore_deleted() and administrators pass. Triggers, not CHECK
--    constraints, so an old row that breaks a limit can still be voided.
-- ----------------------------------------------------------------------------

create or replace function public.stamp_transaction_actor()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_amount boolean := true;   -- which values are new, and so checked
  v_note boolean := true;
  v_date boolean := true;
  v_content boolean;
begin
  if v_uid is null or current_setting('bahikhata.restoring', true) = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'active';
    new.created_by := v_uid;
    new.updated_by := null;
    new.voided_at := null;
    new.voided_by := null;
    new.void_reason := null;
  else
    if new.id is distinct from old.id then
      raise exception 'An entry''s id cannot be changed.' using errcode = '55000';
    end if;

    v_content := (new.customer_id, new.type, new.amount, new.occurred_at, new.note)
      is distinct from (old.customer_id, old.type, old.amount, old.occurred_at, old.note);
    if old.status = 'voided' and v_content then
      raise exception 'This entry is voided. Restore it before changing it.' using errcode = '55000';
    end if;

    new.created_by := old.created_by;                       -- authorship never changes
    -- A CONTENT edit is attributed to the caller whatever the client sent (an Owner
    -- editing an Editor's entry becomes the editor of record). A forged non-null
    -- updated_by is replaced too. Void/restore change neither, so they leave
    -- updated_by alone.
    if v_content or (new.updated_by is not null and new.updated_by is distinct from old.updated_by) then
      new.updated_by := v_uid;
    else
      new.updated_by := old.updated_by;
    end if;

    if new.status = 'voided' and old.status = 'voided' then
      new.voided_at := old.voided_at;
      new.voided_by := old.voided_by;
      new.void_reason := old.void_reason;
    elsif new.status = 'voided' then
      new.voided_at := now();
      new.voided_by := v_uid;
    else
      new.voided_at := null;
      new.voided_by := null;
      new.void_reason := null;
      if old.status = 'voided' then
        new.status := case when old.updated_by is null then 'active' else 'edited' end;
      elsif v_content then
        new.status := 'edited';
      end if;
    end if;

    v_amount := new.amount is distinct from old.amount;
    v_note := new.note is distinct from old.note;
    v_date := new.occurred_at is distinct from old.occurred_at;
  end if;
  new.updated_at := now();

  -- NaN sorts above every number, so the upper limit refuses it.
  if v_amount and not (new.amount > 0 and new.amount <= 999999999.99 and new.amount = round(new.amount, 2)) then
    raise exception 'Amount must be above 0, up to 999,999,999.99, with at most two decimals.'
      using errcode = '22001';
  end if;
  if v_note and char_length(new.note) > 500 then
    raise exception 'A note can have at most 500 characters.' using errcode = '22001';
  end if;
  -- A day of margin: "today" in some time zones is ahead of the server.
  if v_date and new.occurred_at > now() + interval '1 day' then
    raise exception 'The date cannot be in the future.' using errcode = '22001';
  end if;
  return new;
end;
$$;

create or replace function public.record_transaction_revision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_changes jsonb := '{}'::jsonb;
  v_actor uuid;
begin
  -- Skip when restoring from deletion log
  if current_setting('bahikhata.restoring', true) = 'on' then
    return new;
  end if;

  -- Fallback actor order: auth.uid(), new.updated_by, new.voided_by
  v_actor := coalesce(auth.uid(), new.updated_by, new.voided_by);

  -- The content edit first, so it sorts before a void made by the same request.
  -- clock_timestamp(), not now(): the two rows need different times.
  if (old.customer_id, old.type, old.amount, old.occurred_at, old.note)
     is distinct from
     (new.customer_id, new.type, new.amount, new.occurred_at, new.note)
  then
    if old.customer_id is distinct from new.customer_id then
      v_changes := v_changes || jsonb_build_object('customer_id', jsonb_build_object('from', old.customer_id, 'to', new.customer_id));
    end if;
    if old.type is distinct from new.type then
      v_changes := v_changes || jsonb_build_object('type', jsonb_build_object('from', old.type, 'to', new.type));
    end if;
    if old.amount is distinct from new.amount then
      v_changes := v_changes || jsonb_build_object('amount', jsonb_build_object('from', old.amount, 'to', new.amount));
    end if;
    if old.occurred_at is distinct from new.occurred_at then
      v_changes := v_changes || jsonb_build_object('occurred_at', jsonb_build_object('from', old.occurred_at, 'to', new.occurred_at));
    end if;
    if old.note is distinct from new.note then
      v_changes := v_changes || jsonb_build_object('note', jsonb_build_object('from', old.note, 'to', new.note));
    end if;

    insert into public.transaction_revisions
      (business_id, transaction_id, action, changes, changed_by, changed_at)
    values (new.business_id, new.id, 'edit', v_changes, v_actor, clock_timestamp());
  end if;

  if old.status is distinct from 'voided' and new.status = 'voided' then
    insert into public.transaction_revisions
      (business_id, transaction_id, action, reason, changed_by, changed_at)
    values (new.business_id, new.id, 'void', new.void_reason,
            coalesce(auth.uid(), new.voided_by, new.updated_by), clock_timestamp());
  elsif old.status = 'voided' and new.status is distinct from 'voided' then
    insert into public.transaction_revisions
      (business_id, transaction_id, action, changed_by, changed_at)
    values (new.business_id, new.id, 'restore', v_actor, clock_timestamp());
  end if;

  return new;
end;
$$;

create or replace function public.stamp_customer_actor()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name boolean := true;
begin
  if v_uid is null or current_setting('bahikhata.restoring', true) = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.deleted_at is not null or new.deleted_by is not null then
      raise exception 'A customer cannot be marked as deleted this way.' using errcode = '55000';
    end if;
    new.created_by := v_uid;
  else
    if (new.deleted_at, new.deleted_by) is distinct from (old.deleted_at, old.deleted_by) then
      raise exception 'A customer cannot be marked as deleted this way.' using errcode = '55000';
    end if;
    new.created_by := old.created_by;
    v_name := new.name is distinct from old.name;
  end if;

  if v_name and char_length(btrim(new.name)) not between 1 and 100 then
    raise exception 'Customer name must be 1 to 100 characters.' using errcode = '22001';
  end if;
  return new;
end;
$$;

-- transfer_ownership() is security definer, so current_user is its owner there.
create or replace function public.guard_business_owner()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null and current_user in ('authenticated', 'anon')
     and new.owner_id is distinct from old.owner_id then
    raise exception 'Ownership can only change through a transfer.' using errcode = '55000';
  end if;
  return new;
end;
$$;

drop trigger if exists businesses_guard_owner on public.businesses;
create trigger businesses_guard_owner
  before update on public.businesses
  for each row execute function public.guard_business_owner();

create or replace function public.stamp_invitation_actor()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or current_setting('bahikhata.restoring', true) = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.invited_by := v_uid;
  else
    new.invited_by := old.invited_by;
  end if;
  return new;
end;
$$;

drop trigger if exists business_invitations_stamp_actor on public.business_invitations;
create trigger business_invitations_stamp_actor
  before insert or update on public.business_invitations
  for each row execute function public.stamp_invitation_actor();

revoke execute on function public.guard_business_owner() from public, anon, authenticated;
revoke execute on function public.stamp_invitation_actor() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Functions and indexes
-- ----------------------------------------------------------------------------

-- The membership functions lock the business row before reading any role, as
-- transfer_ownership() does, so a role cannot change under them.
create or replace function public.leave_business(p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform 1 from public.businesses where id = p_business_id for update;

  if exists (
    select 1 from public.business_members
     where business_id = p_business_id
       and user_id = (select auth.uid())
       and role = 'owner'
  ) then
    raise exception 'Owners cannot leave. Transfer ownership first, or delete the business.'
      using errcode = '42501';
  end if;

  delete from public.business_members
   where business_id = p_business_id
     and user_id = (select auth.uid());
end;
$$;

create or replace function public.change_member_role(
  p_business_id uuid,
  p_user_id uuid,
  p_new_role business_role
)
returns public.business_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member public.business_members;
begin
  perform 1 from public.businesses where id = p_business_id for update;

  if not public.has_role(p_business_id, 'owner') then
    raise exception 'Only the owner can change roles.'
      using errcode = '42501';
  end if;

  if p_new_role = 'owner' then
    raise exception 'Ownership cannot be transferred this way.'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from public.business_members
     where business_id = p_business_id
       and user_id = p_user_id
       and role = 'owner'
  ) then
    raise exception 'The owner role cannot be changed.'
      using errcode = '42501';
  end if;

  update public.business_members
     set role = p_new_role
   where business_id = p_business_id
     and user_id = p_user_id
  returning * into v_member;

  if v_member.user_id is null then
    raise exception 'This person is not a member of the business.'
      using errcode = '42501';
  end if;

  return v_member;
end;
$$;

-- Also cancels the pending invitations to and from the removed member: either
-- could be used to get back in.
create or replace function public.remove_member(
  p_business_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform 1 from public.businesses where id = p_business_id for update;

  if not public.has_role(p_business_id, 'owner') then
    raise exception 'Only the owner can remove members.'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from public.business_members
     where business_id = p_business_id
       and user_id = p_user_id
       and role = 'owner'
  ) then
    raise exception 'The owner cannot be removed.'
      using errcode = '42501';
  end if;

  delete from public.business_members
   where business_id = p_business_id
     and user_id = p_user_id;

  update public.business_invitations
     set status = 'revoked'
   where business_id = p_business_id
     and status = 'pending'
     and (email = (select lower(email) from public.profiles where id = p_user_id)
          or invited_by = p_user_id);
end;
$$;

create or replace function public.delete_customer_permanently(
  p_customer_id uuid,
  p_business_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer public.customers;
  v_transactions jsonb;
  v_count bigint;
  v_balance numeric;
  v_log_id uuid;
begin
  select * into v_customer
    from public.customers
   where id = p_customer_id
   for update;

  if v_customer.id is null or v_customer.business_id <> p_business_id then
    raise exception 'Customer not found.' using errcode = 'P0002';
  end if;

  if not public.has_role(v_customer.business_id, 'owner') then
    raise exception 'Only the owner can delete a customer.' using errcode = '42501';
  end if;

  -- Waits for an edit in progress, so the snapshot holds its result. Id order,
  -- so two callers cannot lock each other out.
  perform 1 from public.transactions where customer_id = v_customer.id order by id for update;

  select coalesce(jsonb_agg(to_jsonb(t) order by t.occurred_at, t.id), '[]'::jsonb),
         count(*),
         coalesce(sum(case when t.type = 'charge' then t.amount else -t.amount end)
                  filter (where t.status in ('active', 'edited')), 0)
    into v_transactions, v_count, v_balance
    from public.transactions t
   where t.customer_id = v_customer.id;

  insert into public.deletion_log
    (business_id, entity_type, entity_id, label, summary, snapshot, deleted_by)
  values (
    v_customer.business_id,
    'customer',
    v_customer.id,
    v_customer.name,
    jsonb_build_object('transaction_count', v_count, 'balance', v_balance, 'phone', v_customer.phone),
    jsonb_build_object('customer', to_jsonb(v_customer), 'transactions', v_transactions),
    (select auth.uid())
  )
  returning id into v_log_id;

  -- The transactions FK has no ON DELETE CASCADE, so both deletes are explicit.
  delete from public.transactions where customer_id = v_customer.id;
  delete from public.customers where id = v_customer.id;

  return v_log_id;
end;
$$;

create or replace function public.bulk_set_transactions_voided(
  p_business_id uuid,
  p_ids uuid[],
  p_voided boolean,
  p_reason text default null
)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_tx_id uuid;
  v_cust_id uuid;
  v_status transaction_status;
  v_cust_archived boolean;
  v_count int := 0;
  v_expected int := 0;
begin
  if cardinality(p_ids) > 100 then
    raise exception 'Cannot act on more than 100 items at a time.' using errcode = '54000';
  end if;
  if p_ids is null or cardinality(p_ids) = 0 then
    return 0;
  end if;

  v_expected := (select count(distinct x) from unnest(p_ids) as x);

  if p_voided and p_reason is not null and char_length(p_reason) > 200 then
    raise exception 'Reason must be 200 characters or fewer.' using errcode = '22001';
  end if;

  foreach v_id in array p_ids loop
    select t.id, t.customer_id, t.status, (c.archived_at is not null)
      into v_tx_id, v_cust_id, v_status, v_cust_archived
      from public.transactions t
      join public.customers c on c.id = t.customer_id
     where t.id = v_id and t.business_id = p_business_id;

    if not found then
      raise exception 'Transaction not found or not in this business: %', v_id using errcode = 'P0002';
    end if;

    if p_voided and v_cust_archived then
      raise exception 'Cannot void transaction for archived customer: %', v_id using errcode = '55000';
    end if;
  end loop;

  if p_voided then
    -- Checked here: with everything voided already, the update proves nothing.
    if not public.has_role(p_business_id, 'editor') then
      raise exception 'You do not have permission to change these items.'
        using errcode = '42501';
    end if;

    -- Already voided entries keep their first time, person and reason.
    update public.transactions
       set status = 'voided'::transaction_status,
           voided_at = now(),
           voided_by = (select auth.uid()),
           void_reason = nullif(btrim(p_reason), ''),
           updated_at = now()
     where id = any(p_ids)
       and business_id = p_business_id
       and status <> 'voided';
    get diagnostics v_count = row_count;
    return v_count;
  else
    if not public.has_role(p_business_id, 'editor') then
      raise exception 'You do not have permission to change these items.'
        using errcode = '42501';
    end if;

    foreach v_id in array p_ids loop
      begin
        perform public.restore_transaction(v_id, p_business_id);
      exception
        when others then
          if not public.has_role(p_business_id, 'editor') then
            raise exception 'You do not have permission to change these items.' using errcode = '42501';
          end if;
          raise exception 'Could not restore transaction %: %', v_id, sqlerrm using errcode = sqlstate;
      end;
      v_count := v_count + 1;
    end loop;
    return v_count;
  end if;
end;
$$;

create index if not exists transactions_customer_idx
  on public.transactions (customer_id);
create index if not exists transaction_revisions_transaction_idx
  on public.transaction_revisions (transaction_id, changed_at desc);

notify pgrst, 'reload schema';

commit;
