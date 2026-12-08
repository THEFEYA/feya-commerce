-- PROTOTYPE ONLY: shared-project customer data, NOT an Auth provider or live migration.
-- Keep outside supabase/migrations until exact migration, rollback and review are approved.
-- Deliberately never create a new LOGIN role, change existing grants or touch auth.users.
begin;
do $guard$
begin
 if exists(select 1 from pg_namespace where nspname='feya_customer_v1')
 or to_regclass('public.feya_customer_saved_looks_v1') is not null then
  raise exception 'Customer schema already exists; reconcile the authoritative storage before proceeding';
 end if;
 if not exists(select 1 from pg_roles where rolname='service_role' and rolbypassrls) then
  raise exception 'Expected server-only service role not available';
 end if;
end $guard$;
create schema feya_customer_v1;
revoke all on schema feya_customer_v1 from public, anon, authenticated, service_role;
grant usage on schema feya_customer_v1 to service_role;

-- Stable customer UUID independent of the authentication provider.
-- No emails, passwords, bearer tokens or payment data in this initial mapping.
create table feya_customer_v1.identities (
 customer_id uuid primary key default pg_catalog.gen_random_uuid(),
 issuer text not null check (issuer ~ '^[a-z0-9][a-z0-9:._/-]{0,127}$'),
 subject text not null check (length(subject) between 1 and 256 and subject=btrim(subject)),
 created_at timestamptz not null default now(),
 unique(issuer,subject)
);
create table feya_customer_v1.saved_looks (
 customer_id uuid primary key references feya_customer_v1.identities(customer_id) on delete cascade,
 product_ids uuid[] not null default '{}'::uuid[],
 updated_at timestamptz not null default now(),
 check (cardinality(product_ids)<=207 and case when cardinality(product_ids)=0 then true
  when array_ndims(product_ids)=1 then array_lower(product_ids,1)=1 and array_position(product_ids,null) is null else false end)
);
alter table feya_customer_v1.identities enable row level security;
alter table feya_customer_v1.identities force row level security;
alter table feya_customer_v1.saved_looks enable row level security;
alter table feya_customer_v1.saved_looks force row level security;
revoke all on all tables in schema feya_customer_v1 from public, anon, authenticated, service_role;
grant select on feya_customer_v1.identities,feya_customer_v1.saved_looks to service_role;
grant insert(issuer,subject) on feya_customer_v1.identities to service_role;
grant insert(customer_id),update(product_ids,updated_at) on feya_customer_v1.saved_looks to service_role;

-- RPCs are narrow server entrypoints in the existing Data API schema.
-- SECURITY INVOKER: no escalation, no new public privileges.
-- Inputs must originate from server-verified independent identity, never request JSON.
create function public.feya_customer_shared_resolve_v1(p_issuer text,p_subject text)
returns uuid language plpgsql security invoker set search_path='' as $fn$
declare owner_id uuid;
begin
 if p_issuer is null or p_issuer !~ '^[a-z0-9][a-z0-9:._/-]{0,127}$'
 or p_subject is null or length(p_subject) not between 1 and 256 or p_subject<>btrim(p_subject) then
  raise exception 'invalid_verified_subject' using errcode='22023';
 end if;
 insert into feya_customer_v1.identities(issuer,subject) values(p_issuer,p_subject)
 on conflict(issuer,subject) do nothing;
 select customer_id into strict owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 return owner_id;
end $fn$;

create function public.feya_customer_shared_saved_read_v1(p_issuer text,p_subject text)
returns uuid[] language plpgsql stable security invoker set search_path='' as $fn$
declare owner_id uuid; ids uuid[];
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 select product_ids into ids from feya_customer_v1.saved_looks where customer_id=owner_id;
 return coalesce(ids,'{}'::uuid[]);
end $fn$;

create function public.feya_customer_shared_saved_apply_v1(p_issuer text,p_subject text,p_action text,p_ids uuid[])
returns uuid[] language plpgsql security invoker set search_path='' as $fn$
declare owner_id uuid; existing_ids uuid[]; next_ids uuid[];
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 if p_action is null or p_action not in ('merge','remove') or p_ids is null or cardinality(p_ids)<1 or cardinality(p_ids)>207 or array_ndims(p_ids)<>1 or array_lower(p_ids,1)<>1 then
  raise exception 'invalid_saved_looks_command' using errcode='22023';
 end if;
 if array_position(p_ids,null) is not null or (p_action='remove' and cardinality(p_ids)<>1) then raise exception 'invalid_saved_looks_command' using errcode='22023';end if;
 insert into feya_customer_v1.saved_looks(customer_id) values(owner_id) on conflict(customer_id) do nothing;
 select product_ids into strict existing_ids from feya_customer_v1.saved_looks where customer_id=owner_id for update;
 if p_action='merge' then
  select coalesce(array_agg(id order by first_pos),'{}'::uuid[]) into next_ids
  from (select id,min(pos) first_pos from unnest(p_ids||existing_ids) with ordinality as x(id,pos) group by id) unique_ids;
 else
  select coalesce(array_agg(id order by first_pos),'{}'::uuid[]) into next_ids
  from (select id,min(pos) first_pos from unnest(existing_ids) with ordinality as x(id,pos) where id<>p_ids[1] group by id) unique_ids;
 end if;
 if cardinality(next_ids)>207 then raise exception 'saved_looks_limit' using errcode='22023';end if;
 update feya_customer_v1.saved_looks set product_ids=next_ids,updated_at=now() where customer_id=owner_id;
 return next_ids;
end $fn$;
revoke all on function public.feya_customer_shared_resolve_v1(text,text) from public, anon, authenticated, service_role;
revoke all on function public.feya_customer_shared_saved_read_v1(text,text) from public, anon, authenticated, service_role;
revoke all on function public.feya_customer_shared_saved_apply_v1(text,text,text,uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.feya_customer_shared_resolve_v1(text,text) to service_role;
grant execute on function public.feya_customer_shared_saved_read_v1(text,text) to service_role;
grant execute on function public.feya_customer_shared_saved_apply_v1(text,text,text,uuid[]) to service_role;
commit;
