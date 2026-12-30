-- Run BEFORE applying 20270101000000_v33_integrity_and_import.sql. Read-only.
-- Counts the stored rows the new rules would refuse to have written again.
-- None of them blocks the migration; a count above 0 is worth a look first.
begin transaction read only;

select 'amounts outside the limits' as check_name, count(*) as rows
  from public.transactions
 where not (amount > 0 and amount <= 999999999.99 and amount = round(amount, 2))
union all
select 'names and notes outside the limits',
       (select count(*) from public.customers where char_length(btrim(name)) not between 1 and 100)
     + (select count(*) from public.transactions where char_length(note) > 500)
union all
select 'dates more than a day ahead', count(*)
  from public.transactions
 where occurred_at > now() + interval '1 day'
union all
select 'voided entries without a void time', count(*)
  from public.transactions
 where status = 'voided' and voided_at is null
union all
select 'businesses whose owner row differs from owner_id', count(*)
  from public.businesses b
 where (select array_agg(m.user_id) from public.business_members m
         where m.business_id = b.id and m.role = 'owner')
       is distinct from array[b.owner_id]
union all
select 'pending invitations to current members', count(*)
  from public.business_invitations i
 where i.status = 'pending'
   and exists (select 1 from public.business_members m
                 join public.profiles p on p.id = m.user_id
                where m.business_id = i.business_id and lower(p.email) = i.email);

commit;
