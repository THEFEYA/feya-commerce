-- BOOTSTRAP FOR A SEPARATE EMPTY CUSTOMER AUTH PROJECT ONLY.
-- Deliberately outside supabase/migrations: do not apply to commerce.
begin;
do $guard$
begin
 if exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
           where n.nspname='public' and (c.relname like 'feya_commerce_%' or c.relname like 'feya_pay_%' or c.relname like 'feya_search_%')) then
  raise exception 'Customer bootstrap forbidden in commerce database';
 end if;
 if to_regclass('auth.users') is null then raise exception 'Dedicated Auth users table required';end if;
end $guard$;
create table public.feya_customer_saved_looks_v1 (
 customer_id uuid primary key references auth.users(id) on delete cascade,
 product_ids uuid[] not null default '{}'::uuid[],
 updated_at timestamptz not null default now(),
 constraint feya_saved_looks_bounded_v1 check (
  cardinality(product_ids)<=207 and case when cardinality(product_ids)=0 then true
  when array_ndims(product_ids)=1 then array_position(product_ids,null) is null else false end
 )
);
alter table public.feya_customer_saved_looks_v1 enable row level security;
alter table public.feya_customer_saved_looks_v1 force row level security;
revoke all on public.feya_customer_saved_looks_v1 from public, anon, authenticated, service_role;
grant select on public.feya_customer_saved_looks_v1 to authenticated;
grant insert(customer_id),update(product_ids,updated_at) on public.feya_customer_saved_looks_v1 to authenticated;
create policy saved_looks_own_read on public.feya_customer_saved_looks_v1 for select to authenticated
 using (customer_id=(select auth.uid()) and (select auth.jwt()->>'is_anonymous')='false');
create policy saved_looks_own_insert on public.feya_customer_saved_looks_v1 for insert to authenticated
 with check (customer_id=(select auth.uid()) and (select auth.jwt()->>'is_anonymous')='false');
create policy saved_looks_own_update on public.feya_customer_saved_looks_v1 for update to authenticated
 using (customer_id=(select auth.uid()) and (select auth.jwt()->>'is_anonymous')='false')
 with check (customer_id=(select auth.uid()) and (select auth.jwt()->>'is_anonymous')='false');

-- Atomic union/remove, scoped to verified JWT subject. No caller-supplied owner ID.
-- Invoker rights: this routine cannot bypass the policies above.
create function public.feya_customer_saved_looks_apply_v1(p_action text,p_ids uuid[])
 returns uuid[] language plpgsql security invoker set search_path='' as $fn$
declare owner_id uuid:=auth.uid(); existing_ids uuid[]; next_ids uuid[];
begin
 if owner_id is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then raise exception 'customer_required' using errcode='42501';end if;
 if p_action is null or p_action not in ('merge','remove') or p_ids is null or cardinality(p_ids)<1 or cardinality(p_ids)>207 or array_ndims(p_ids)<>1 or array_lower(p_ids,1)<>1 then
  raise exception 'invalid_saved_looks_command' using errcode='22023';
 end if;
 if array_position(p_ids,null) is not null or (p_action='remove' and cardinality(p_ids)<>1) then raise exception 'invalid_saved_looks_command' using errcode='22023';end if;
 insert into public.feya_customer_saved_looks_v1(customer_id) values(owner_id) on conflict(customer_id) do nothing;
 select product_ids into strict existing_ids from public.feya_customer_saved_looks_v1 where customer_id=owner_id for update;
 if p_action='merge' then
  select coalesce(array_agg(id order by first_pos),'{}'::uuid[]) into next_ids
  from (select id,min(pos) first_pos from unnest(p_ids||existing_ids) with ordinality as x(id,pos) group by id) unique_ids;
 else
  select coalesce(array_agg(id order by first_pos),'{}'::uuid[]) into next_ids
  from (select id,min(pos) first_pos from unnest(existing_ids) with ordinality as x(id,pos) where id<>p_ids[1] group by id) unique_ids;
 end if;
 if cardinality(next_ids)>207 then raise exception 'saved_looks_limit' using errcode='22023';end if;
 update public.feya_customer_saved_looks_v1 set product_ids=next_ids,updated_at=now() where customer_id=owner_id;
 return next_ids;
end $fn$;
revoke all on function public.feya_customer_saved_looks_apply_v1(text,uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.feya_customer_saved_looks_apply_v1(text,uuid[]) to authenticated;
commit;
