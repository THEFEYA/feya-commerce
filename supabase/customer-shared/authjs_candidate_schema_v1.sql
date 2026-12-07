-- EVALUATION ONLY: Auth.js community Supabase adapter, independent of Supabase Auth.
-- Install only in disposable CI until provider/UX/permissions/security and migration approved.
begin;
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
commit;
