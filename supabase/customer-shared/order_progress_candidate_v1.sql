-- F1b CANDIDATE: production and shipping progress recorded by the owner, shown to the customer in "My orders".
-- MANUAL, NOT AN AUTOMATIC MIGRATION. Requires F1a-2b (20261208123251). Additive: one append-only private table,
-- two service-only definer functions, and the customer read gains a "progress" field (latest event only; no actor).
-- No change to payment tables, payment functions, legacy auth or exposed schemas. Paid is never shipped by implication:
-- only an explicit owner event moves an order to in_production / shipped / delivered.
-- Suspend (data kept): order_progress_suspend_candidate_v1.sql. ADR: docs/customer/F1B_ORDER_PROGRESS_ADR_20261208.md
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';
do $preflight$
begin
 if to_regclass('feya_customer_v1.order_links') is null or to_regclass('public.feya_pay_orders_v1') is null
  or to_regprocedure('public.feya_customer_orders_read_v1(text,text)') is null then
  raise exception 'F1a-2 base missing; stop';
 end if;
 if not exists(select 1 from pg_proc where oid='public.feya_customer_orders_read_v1(text,text)'::regprocedure and prosrc like '%verified_email%') then
  raise exception 'F1a-2b (orders by verified email) must be installed first';
 end if;
 if to_regclass('feya_customer_v1.order_progress_events') is not null or exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname in ('feya_order_progress_record_v1','feya_order_progress_latest_v1')) then
  raise exception 'F1b objects already exist; reconcile before proceeding';
 end if;
end $preflight$;

create table feya_customer_v1.order_progress_events (
 seq bigint generated always as identity primary key,
 request_id uuid not null unique,
 order_id uuid not null,
 stage text not null check (stage in ('in_production','shipped','delivered')),
 carrier text check (carrier is null or carrier in ('ukrposhta','nova_poshta','dhl','ups','other')),
 tracking_number text check (tracking_number is null or tracking_number ~ '^[A-Z0-9-]{4,40}$'),
 actor text not null check (length(actor) between 1 and 200),
 occurred_at timestamptz not null default now(),
 check ((stage='in_production' and carrier is null and tracking_number is null) or (stage='shipped' and carrier is not null) or stage='delivered')
);
-- No FK into the payment authority by design (no RI triggers on payment tables); eligibility is checked by the writer.
create index order_progress_order_idx on feya_customer_v1.order_progress_events(order_id,seq desc);
create function feya_customer_v1.order_progress_append_only() returns trigger language plpgsql set search_path='' as $t$
begin raise exception 'feya_progress_history_immutable'; end $t$;
create trigger order_progress_append_only before update or delete on feya_customer_v1.order_progress_events
 for each row execute function feya_customer_v1.order_progress_append_only();
create trigger order_progress_no_truncate before truncate on feya_customer_v1.order_progress_events
 for each statement execute function feya_customer_v1.order_progress_append_only();
alter table feya_customer_v1.order_progress_events enable row level security;
alter table feya_customer_v1.order_progress_events force row level security;
revoke all on feya_customer_v1.order_progress_events from public,anon,authenticated,service_role;
revoke all on function feya_customer_v1.order_progress_append_only() from public,anon,authenticated,service_role;

-- Owner write (called by the server after owner authentication). Idempotent per request_id.
create function public.feya_order_progress_record_v1(p_request_id uuid,p_order_id uuid,p_stage text,p_carrier text,p_tracking text,p_actor text)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare o_kind text; o_status text; c text:=nullif(lower(btrim(p_carrier)),''); t text:=nullif(upper(regexp_replace(coalesce(p_tracking,''),'\s','','g')),'');
 done feya_customer_v1.order_progress_events%rowtype;
begin
 if p_request_id is null or p_order_id is null or p_actor is null or length(btrim(p_actor)) not between 1 and 200
  or p_stage is null or p_stage not in ('in_production','shipped','delivered') then
  raise exception 'feya_progress_invalid' using errcode='22023';
 end if;
 select * into done from feya_customer_v1.order_progress_events where request_id=p_request_id;
 if found then
  if done.order_id<>p_order_id or done.stage<>p_stage then raise exception 'feya_progress_request_reused' using errcode='22023';end if;
  return jsonb_build_object('ok',true,'replayed',true,'stage',done.stage,'carrier',done.carrier,'tracking_number',done.tracking_number,'occurred_at',done.occurred_at);
 end if;
 select kind,status into o_kind,o_status from public.feya_pay_orders_v1 where order_id=p_order_id;
 if o_kind is null then raise exception 'feya_progress_order_not_found' using errcode='22023';end if;
 if o_kind not in ('customer','test') or o_status not in ('paid','partially_refunded') then
  raise exception 'feya_progress_order_not_eligible' using errcode='22023';
 end if;
 if p_stage='in_production' then c:=null;t:=null;
 elsif p_stage='shipped' and c is null then raise exception 'feya_progress_carrier_required' using errcode='22023';
 elsif p_stage='delivered' and c is null then
  select e.carrier,e.tracking_number into c,t from feya_customer_v1.order_progress_events e
  where e.order_id=p_order_id and e.stage='shipped' order by e.seq desc limit 1;
 end if;
 if c is not null and c not in ('ukrposhta','nova_poshta','dhl','ups','other') then raise exception 'feya_progress_invalid' using errcode='22023';end if;
 if t is not null and t !~ '^[A-Z0-9-]{4,40}$' then raise exception 'feya_progress_tracking_invalid' using errcode='22023';end if;
 insert into feya_customer_v1.order_progress_events(request_id,order_id,stage,carrier,tracking_number,actor)
 values(p_request_id,p_order_id,p_stage,c,t,btrim(p_actor)) returning * into done;
 return jsonb_build_object('ok',true,'replayed',false,'stage',done.stage,'carrier',done.carrier,'tracking_number',done.tracking_number,'occurred_at',done.occurred_at);
end $fn$;

-- Owner read: latest progress (with actor and event count) for up to 200 orders shown in the owner console.
create function public.feya_order_progress_latest_v1(p_order_ids uuid[])
returns jsonb language sql stable security definer set search_path='' as $fn$
 select coalesce(jsonb_object_agg(x.order_id::text,jsonb_build_object('stage',x.stage,'carrier',x.carrier,'tracking_number',x.tracking_number,
  'occurred_at',x.occurred_at,'actor',x.actor,'events',x.n)),'{}'::jsonb)
 from (select distinct on (e.order_id) e.order_id,e.stage,e.carrier,e.tracking_number,e.occurred_at,e.actor,count(*) over (partition by e.order_id) n
  from feya_customer_v1.order_progress_events e
  where cardinality(coalesce(p_order_ids,'{}'::uuid[])) between 1 and 200 and e.order_id=any(p_order_ids)
  order by e.order_id,e.seq desc) x;
$fn$;

-- Customer read gains the latest progress (stage, carrier, tracking number, date). Body otherwise identical to F1a-2b.
create or replace function public.feya_customer_orders_read_v1(p_issuer text,p_subject text)
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare owner_id uuid; verified_email text;
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 -- Only the independent OTP issuer maps subject to a next_auth user id.
 if p_issuer='authjs:otp-v1' and p_subject ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
  select u.email into verified_email from next_auth.users u where u.id=p_subject::uuid and u."emailVerified" is not null;
 end if;
 return coalesce((select jsonb_agg(x.j order by x.created_at desc) from (
  select o.created_at,jsonb_build_object('order_number',o.order_number,'kind',o.kind,'status',o.status,'currency',o.currency,
   'total_minor',o.total_minor,'merchandise_minor',o.merchandise_minor,'extras_minor',o.extras_minor,
   'shipping_minor',o.shipping_minor,'remote_minor',o.remote_minor,'handling_minor',o.handling_minor,
   'refunded_minor',o.refunded_minor,'created_at',o.created_at,'paid_at',o.paid_at,'linked_at',l.linked_at,
   'lines',coalesce((select jsonb_agg(jsonb_build_object('title',li->>'title','option',li->>'option_label',
     'color',li->>'color','size',li->>'size','quantity',(li->>'quantity')::integer,
     'line_minor',(li->>'line_minor')::bigint,'image',li->>'image'))
     from jsonb_array_elements(case when jsonb_typeof(o.snapshot->'lines')='array' then o.snapshot->'lines' else '[]'::jsonb end) li),'[]'::jsonb),
   'extras',coalesce(o.snapshot->'extras','[]'::jsonb),
   'shipping_method',o.snapshot#>>'{delivery,method}','country_code',o.country_code,
   -- F1b: latest owner-recorded progress; actor and history stay internal.
   'progress',(select jsonb_build_object('stage',e.stage,'carrier',e.carrier,'tracking_number',e.tracking_number,'updated_at',e.occurred_at)
     from feya_customer_v1.order_progress_events e where e.order_id=o.order_id order by e.seq desc limit 1)) j
  from public.feya_pay_orders_v1 o
  left join feya_customer_v1.order_links l on l.order_id=o.order_id and l.customer_id=owner_id
  where (l.order_id is not null
    or (verified_email is not null and o.kind in ('customer','test') and o.status in ('paid','partially_refunded','refunded')
     and o.buyer_email is not null and lower(btrim(o.buyer_email))=verified_email))
   -- one order, one customer: an order already linked to someone else is never shown here.
   and not exists(select 1 from feya_customer_v1.order_links z where z.order_id=o.order_id and z.customer_id<>owner_id)
  order by o.created_at desc limit 50) x),'[]'::jsonb);
end $fn$;

revoke all on function public.feya_order_progress_record_v1(uuid,uuid,text,text,text,text),public.feya_order_progress_latest_v1(uuid[])
 from public,anon,authenticated,service_role;
grant execute on function public.feya_order_progress_record_v1(uuid,uuid,text,text,text,text),public.feya_order_progress_latest_v1(uuid[]) to service_role;

do $verify$
declare bad text;
begin
 if not exists(select 1 from pg_class where oid='feya_customer_v1.order_progress_events'::regclass and relrowsecurity and relforcerowsecurity) then
  raise exception 'Unexpected RLS on order progress';
 end if;
 select string_agg(distinct a.grantee::regrole::text,',') into bad from pg_class c
 cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
 where c.oid='feya_customer_v1.order_progress_events'::regclass and a.grantee<>c.relowner;
 if bad is not null then raise exception 'Unexpected direct customer ACL on order progress: %',bad;end if;
 select string_agg(p.oid::regprocedure::text,',') into bad from pg_proc p
 where p.oid in ('public.feya_order_progress_record_v1(uuid,uuid,text,text,text,text)'::regprocedure,'public.feya_order_progress_latest_v1(uuid[])'::regprocedure,
  'public.feya_customer_orders_read_v1(text,text)'::regprocedure)
  and (not p.prosecdef or pg_get_userbyid(p.proowner)<>'postgres' or p.proconfig is null or not ('search_path=""'=any(p.proconfig))
   or has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute')
   or not has_function_privilege('service_role',p.oid,'execute')
   or exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee not in (p.proowner,'service_role'::regrole::oid)));
 if bad is not null then raise exception 'Unexpected direct customer ACL or security mode on %',bad;end if;
 if has_function_privilege('service_role','feya_customer_v1.order_progress_append_only()','execute') then
  raise exception 'Unexpected direct customer ACL on trigger function';
 end if;
end $verify$;
commit;
