-- F1a HOSTED INSTALL CANDIDATE. MANUAL, NOT AN AUTOMATIC MIGRATION.
-- Do not apply without exact owner approval, current backup/ownership checks and
-- verified hosted preview prerequisites. Creates only new customer objects.
-- Source components are the already-tested prototype SQL files.
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';
do $preflight$
begin
 if exists(select 1 from pg_namespace where nspname in ('next_auth','feya_customer_v1')) then
  raise exception 'Customer namespace already exists; stop and reconcile';
 end if;
 if to_regclass('public.feya_customer_saved_looks_v1') is not null or exists(
  select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
  and (p.proname like 'feya_customer_shared_%' or p.proname like 'feya_customer_otp_%')) then
  raise exception 'Existing customer authority detected; stop';
 end if;
 if (select count(*) from pg_roles where rolname in ('anon','authenticated','service_role'))<>3
  or not exists(select 1 from pg_roles where rolname='service_role' and rolbypassrls) then
  raise exception 'Expected Supabase database roles missing';
 end if;
end $preflight$;

-- Source: supabase/customer-shared/customer_data_prototype_v1.sql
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

-- Source: supabase/customer-shared/authjs_candidate_schema_v1.sql
do $guard$
begin
 if exists(select 1 from pg_namespace where nspname='next_auth') then
  raise exception 'Existing next_auth authority must be reconciled';
 end if;
 if not exists(select 1 from pg_roles where rolname='service_role' and rolbypassrls) then
  raise exception 'Expected server-only role missing';
 end if;
end $guard$;
create schema next_auth;
revoke all on schema next_auth from public, anon, authenticated, service_role;
grant usage on schema next_auth to service_role;
-- Exact names expected by the pinned community adapter; no relationship to auth.users.
create table next_auth.users (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 name text,
 email text not null unique check (email=lower(btrim(email)) and length(email) between 3 and 254),
 "emailVerified" timestamptz,
 image text
);
create table next_auth.sessions (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 expires timestamptz not null,
 "sessionToken" text not null unique,
 "userId" uuid not null references next_auth.users(id) on delete cascade
);
create index next_auth_sessions_user_idx on next_auth.sessions("userId");
create index next_auth_sessions_expires_idx on next_auth.sessions(expires);
-- The adapter supplies getUserByAccount/linkAccount; the proof enables email only, no OAuth.
create table next_auth.accounts (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 type text not null,
 provider text not null,
 "providerAccountId" text not null,
 "userId" uuid not null references next_auth.users(id) on delete cascade,
 refresh_token text,access_token text,expires_at bigint,token_type text,scope text,
 id_token text,session_state text,oauth_token_secret text,oauth_token text,
 unique(provider,"providerAccountId")
);
create index next_auth_accounts_user_idx on next_auth.accounts("userId");
create table next_auth.verification_tokens (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 identifier text not null,
 token text not null unique,
 expires timestamptz not null,
 unique(identifier,token)
);
create index next_auth_verification_expiry_idx on next_auth.verification_tokens(expires);
alter table next_auth.users enable row level security;
alter table next_auth.users force row level security;
alter table next_auth.sessions enable row level security;
alter table next_auth.sessions force row level security;
alter table next_auth.accounts enable row level security;
alter table next_auth.accounts force row level security;
alter table next_auth.verification_tokens enable row level security;
alter table next_auth.verification_tokens force row level security;
revoke all on all tables in schema next_auth from public, anon, authenticated, service_role;
grant select,insert,update,delete on next_auth.users,next_auth.sessions,next_auth.accounts,next_auth.verification_tokens to service_role;
-- No JWT bridge, no authenticated policies, no public functions or grant changes.

-- Source: supabase/customer-shared/authjs_otp_prototype_v1.sql
do $guard$
begin
 if to_regclass('next_auth.users') is null or to_regclass('next_auth.sessions') is null then
  raise exception 'Independent Auth.js schema required';
 end if;
 if to_regclass('next_auth.otp_challenges') is not null or to_regclass('next_auth.otp_global_limit') is not null then
  raise exception 'Reconcile existing OTP authority before bootstrap';
 end if;
end $guard$;
create table next_auth.otp_challenges (
 identifier text primary key check (identifier=lower(btrim(identifier)) and length(identifier) between 3 and 254),
 challenge_id uuid not null,
 expires_at timestamptz not null,
 state text not null check (state in ('reserved','ready','consumed','invalid')),
 token_hash text check (token_hash is null or token_hash ~ '^[0-9a-f]{64}$'),
 attempts integer not null default 0 check (attempts between 0 and 5),
 window_start timestamptz not null,
 send_count integer not null check(send_count between 1 and 5),
 last_sent_at timestamptz not null,
 check ((state='ready')=(token_hash is not null))
);
create table next_auth.otp_global_limit (
 singleton boolean primary key default true check(singleton),
 hour_start timestamptz not null,
 hour_count integer not null check(hour_count between 0 and 30),
 day_start timestamptz not null,
 day_count integer not null check(day_count between 0 and 100)
);
alter table next_auth.otp_challenges enable row level security;
alter table next_auth.otp_challenges force row level security;
alter table next_auth.otp_global_limit enable row level security;
alter table next_auth.otp_global_limit force row level security;
revoke all on next_auth.otp_challenges,next_auth.otp_global_limit from public,anon,authenticated,service_role;
grant select,insert,update on next_auth.otp_challenges,next_auth.otp_global_limit to service_role;

-- Serialize send reservations via one global row, then the recipient row.
-- Pilot: 60s cooldown, 5 sends per recipient/hour, 30 global/hour, 100 global/day.
-- Fixed windows are explicit, not a sliding-window claim.
create function public.feya_customer_otp_reserve_v1(p_identifier text)
returns uuid language plpgsql security invoker set search_path='' as $fn$
declare t timestamptz:=clock_timestamp(); g next_auth.otp_global_limit%rowtype;
 c next_auth.otp_challenges%rowtype; found_recipient boolean; ch uuid:=gen_random_uuid();
 hc integer; dc integer; ec integer; hs timestamptz; ds timestamptz; es timestamptz;
begin
 if p_identifier is null or p_identifier<>lower(btrim(p_identifier)) or length(p_identifier) not between 3 and 254
 or p_identifier !~ '^[a-z0-9.!#$%&''*+/=?^_{}|~-]+@[a-z0-9.-]+\.[a-z]{2,63}$' then
  raise exception 'invalid_otp_identifier' using errcode='22023';
 end if;
 insert into next_auth.otp_global_limit(singleton,hour_start,hour_count,day_start,day_count)
 values(true,t,0,t,0) on conflict(singleton) do nothing;
 select * into strict g from next_auth.otp_global_limit where singleton for update;
 hs:=case when t>=g.hour_start+interval '1 hour' then t else g.hour_start end;
 ds:=case when t>=g.day_start+interval '1 day' then t else g.day_start end;
 hc:=case when hs<>g.hour_start then 0 else g.hour_count end;
 dc:=case when ds<>g.day_start then 0 else g.day_count end;
 if hc>=30 or dc>=100 then return null;end if;
 select * into c from next_auth.otp_challenges where identifier=p_identifier for update;
 found_recipient:=found;
 if found_recipient then
  es:=case when t>=c.window_start+interval '1 hour' then t else c.window_start end;
  ec:=case when es<>c.window_start then 0 else c.send_count end;
  if c.last_sent_at+interval '60 seconds'>t or ec>=5 then return null;end if;
 else es:=t;ec:=0;end if;
 update next_auth.otp_global_limit set hour_start=hs,hour_count=hc+1,day_start=ds,day_count=dc+1 where singleton;
 -- Replace the previous challenge, never let old codes remain usable.
 insert into next_auth.otp_challenges(identifier,challenge_id,expires_at,state,token_hash,attempts,window_start,send_count,last_sent_at)
 values(p_identifier,ch,t+interval '5 minutes','reserved',null,0,es,ec+1,t)
 on conflict(identifier) do update set challenge_id=excluded.challenge_id,expires_at=excluded.expires_at,
 state='reserved',token_hash=null,attempts=0,window_start=excluded.window_start,send_count=excluded.send_count,last_sent_at=excluded.last_sent_at;
 return ch;
end $fn$;

-- Auth.js supplies the already hashed verification token, never the clear code.
create function public.feya_customer_otp_store_v1(p_identifier text,p_challenge uuid,p_hash text,p_expires timestamptz)
returns boolean language plpgsql security invoker set search_path='' as $fn$
begin
 if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' or p_expires is null or p_expires<=clock_timestamp() then return false;end if;
 update next_auth.otp_challenges set token_hash=p_hash,state='ready',expires_at=least(expires_at,p_expires)
 where identifier=p_identifier and challenge_id=p_challenge and state='reserved' and expires_at>clock_timestamp();
 return found;
end $fn$;

-- Row lock makes attempt charging, expiry, and one-time consumption atomic.
-- Wrong guesses return NULL rather than raising and rolling back the counter.
create function public.feya_customer_otp_consume_v1(p_identifier text,p_challenge uuid,p_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $fn$
declare c next_auth.otp_challenges%rowtype; n integer;
begin
 if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return null;end if;
 select * into c from next_auth.otp_challenges where identifier=p_identifier and challenge_id=p_challenge for update;
 if not found or c.state<>'ready' then return null;end if;
 if c.expires_at<=clock_timestamp() or c.attempts>=5 then
  update next_auth.otp_challenges set token_hash=null,state='invalid' where identifier=p_identifier;return null;
 end if;
 n:=c.attempts+1;
 if c.token_hash=p_hash then
  update next_auth.otp_challenges set attempts=n,token_hash=null,state='consumed' where identifier=p_identifier;
  return jsonb_build_object('identifier',p_identifier,'token',p_hash,'expires',c.expires_at);
 end if;
 update next_auth.otp_challenges set attempts=n,token_hash=case when n>=5 then null else token_hash end,
 state=case when n>=5 then 'invalid' else 'ready' end where identifier=p_identifier;
 return null;
end $fn$;

create function public.feya_customer_otp_invalidate_v1(p_identifier text,p_challenge uuid)
returns boolean language plpgsql security invoker set search_path='' as $fn$
begin
 update next_auth.otp_challenges set state='invalid',token_hash=null
 where identifier=p_identifier and challenge_id=p_challenge and state in ('reserved','ready');
 return found;
end $fn$;
revoke all on function public.feya_customer_otp_reserve_v1(text) from public,anon,authenticated,service_role;
revoke all on function public.feya_customer_otp_store_v1(text,uuid,text,timestamptz) from public,anon,authenticated,service_role;
revoke all on function public.feya_customer_otp_consume_v1(text,uuid,text) from public,anon,authenticated,service_role;
revoke all on function public.feya_customer_otp_invalidate_v1(text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.feya_customer_otp_reserve_v1(text) to service_role;
grant execute on function public.feya_customer_otp_store_v1(text,uuid,text,timestamptz) to service_role;
grant execute on function public.feya_customer_otp_consume_v1(text,uuid,text) to service_role;
grant execute on function public.feya_customer_otp_invalidate_v1(text,uuid) to service_role;

-- Verify the complete new namespace only. Existing commerce ACLs are not changed.
do $verify$
declare r record; role_name text; signature text; fn oid; unexpected integer;
begin
 if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
     where n.nspname in ('next_auth','feya_customer_v1') and c.relkind='r')<>8 then
  raise exception 'Unexpected customer table inventory';
 end if;
 if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
     where n.nspname in ('next_auth','feya_customer_v1') and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity)<>8 then
  raise exception 'Customer RLS verification failed';
 end if;
 if (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
     where n.nspname='public' and (p.proname like 'feya_customer_shared_%' or p.proname like 'feya_customer_otp_%'))<>7 then
  raise exception 'Unexpected customer RPC inventory';
 end if;
 foreach role_name in array array['anon','authenticated'] loop
  if has_schema_privilege(role_name,'next_auth','USAGE,CREATE') or has_schema_privilege(role_name,'feya_customer_v1','USAGE,CREATE') then
   raise exception 'Customer schema available to untrusted role %',role_name;
  end if;
  for r in select c.oid from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where n.nspname in ('next_auth','feya_customer_v1') and c.relkind='r' loop
   if has_table_privilege(role_name,r.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') or has_any_column_privilege(role_name,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') then
    raise exception 'Customer table privilege available to untrusted role %',role_name;
   end if;
  end loop;
 end loop;
 -- No unexpected direct grantee on new schemas/tables/functions, including PUBLIC.
 select count(*) into unexpected from (
  select a.grantee,n.nspowner as owner_oid
  from pg_namespace n cross join lateral aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a
  where n.nspname in ('next_auth','feya_customer_v1')
  union all
  select a.grantee,c.relowner from pg_class c join pg_namespace n on n.oid=c.relnamespace
  cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
  where n.nspname in ('next_auth','feya_customer_v1') and c.relkind='r'
  union all
  select a.grantee,c.relowner from pg_attribute t join pg_class c on c.oid=t.attrelid join pg_namespace n on n.oid=c.relnamespace
  cross join lateral aclexplode(t.attacl) a
  where n.nspname in ('next_auth','feya_customer_v1') and t.attnum>0 and not t.attisdropped
  union all
  select a.grantee,p.proowner from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
  where n.nspname='public' and (p.proname like 'feya_customer_shared_%' or p.proname like 'feya_customer_otp_%')
 ) grants
 where grants.grantee<>grants.owner_oid and grants.grantee<>(select oid from pg_roles where rolname='service_role');
 if unexpected<>0 then raise exception 'Unexpected direct customer ACL';end if;
 foreach signature in array array['public.feya_customer_shared_resolve_v1(text,text)','public.feya_customer_shared_saved_read_v1(text,text)','public.feya_customer_shared_saved_apply_v1(text,text,text,uuid[])','public.feya_customer_otp_reserve_v1(text)','public.feya_customer_otp_store_v1(text,uuid,text,timestamptz)','public.feya_customer_otp_consume_v1(text,uuid,text)','public.feya_customer_otp_invalidate_v1(text,uuid)'] loop
  fn:=to_regprocedure(signature);
  if fn is null or not exists(select 1 from pg_proc p where p.oid=fn and not p.prosecdef and exists(select 1 from unnest(p.proconfig) as s(v) where s.v like 'search_path=%')) then
   raise exception 'Missing or unsafe customer RPC %',signature;
  end if;
  if not has_function_privilege('service_role',fn,'EXECUTE')
    or has_function_privilege('anon',fn,'EXECUTE') or has_function_privilege('authenticated',fn,'EXECUTE') then
   raise exception 'Customer RPC grants incorrect %',signature;
  end if;
 end loop;
 if not has_schema_privilege('service_role','next_auth','USAGE') or not has_schema_privilege('service_role','feya_customer_v1','USAGE') then
  raise exception 'Required server schema privilege missing';
 end if;
end $verify$;

commit;
