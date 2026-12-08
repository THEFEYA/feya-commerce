-- Dedicated empty customer-auth project ONLY. Never apply to commerce.
begin;
do $guard$
begin
 if exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
           where n.nspname='public' and (c.relname like 'feya_commerce_%' or c.relname like 'feya_pay_%' or c.relname like 'feya_search_%')) then
  raise exception 'Customer bootstrap forbidden in commerce database';
 end if;
 if to_regclass('auth.users') is null then raise exception 'Dedicated Auth users table required';end if;
end $guard$;
create schema feya_customer_pilot;
revoke all on schema feya_customer_pilot from public, anon, authenticated, service_role;
grant usage on schema feya_customer_pilot to supabase_auth_admin;
create table feya_customer_pilot.allowed_email (
 email text primary key check (email=pg_catalog.lower(pg_catalog.btrim(email)) and pg_catalog.length(email) between 3 and 254)
);
alter table feya_customer_pilot.allowed_email enable row level security;
revoke all on feya_customer_pilot.allowed_email from public, anon, authenticated, service_role;
grant select on feya_customer_pilot.allowed_email to supabase_auth_admin;
create policy pilot_hook_read on feya_customer_pilot.allowed_email for select to supabase_auth_admin using (true);
-- Empty allowlist intentionally denies all creation until an operator adds approved pilot addresses.
create function feya_customer_pilot.before_user_created(event jsonb)
returns jsonb language plpgsql stable security invoker set search_path='' as $fn$
begin
 if (event->'user'->'app_metadata'->>'provider')='email' and exists(
  select 1 from feya_customer_pilot.allowed_email
  where email=pg_catalog.lower(pg_catalog.btrim(event->'user'->>'email'))
 ) then return '{}'::jsonb;end if;
 return pg_catalog.jsonb_build_object('error',pg_catalog.jsonb_build_object('http_code',403,'message','Sign-up is not enabled for this address.'));
end $fn$;
revoke all on function feya_customer_pilot.before_user_created(jsonb) from public, anon, authenticated, service_role;
grant execute on function feya_customer_pilot.before_user_created(jsonb) to supabase_auth_admin;
commit;
