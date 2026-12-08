-- F1a OTP adapter prototype, disposable proof only.
-- Apply after authjs_candidate_schema_v1.sql. Not a hosted migration.
begin;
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
commit;
