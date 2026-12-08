-- F1a-2b CANDIDATE: a signed-in customer sees the paid orders placed with the email they verified by code.
-- Owner decision 2026-12-08 13:25 CET ("оплаченные заказы появлялись в кабинете автоматически по подтверждённому e-mail").
-- MANUAL, NOT AN AUTOMATIC MIGRATION. Requires F1a-2 (20261208120056). Replaces the body of one service-only function;
-- signature, owner and grants are kept. No table, payment, legacy auth or exposed-schema change.
-- The email is read from next_auth.users (unique, normalised, emailVerified set by the OTP flow), never taken from the caller.
-- Rollback: orders_by_email_rollback_candidate_v1.sql restores the F1a-2 body. ADR: docs/customer/F1A2_ORDERS_PROFILE_ADR_20261208.md §Addendum.
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';
do $preflight$
begin
 if to_regprocedure('public.feya_customer_orders_read_v1(text,text)') is null or to_regclass('feya_customer_v1.order_links') is null
  or to_regclass('next_auth.users') is null or to_regclass('public.feya_pay_orders_v1') is null then
  raise exception 'F1a-2 base missing; stop';
 end if;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
  and p.proname='feya_customer_orders_read_v1' and p.prosrc like '%verified_email%') then
  raise exception 'F1a-2b already applied; reconcile before proceeding';
 end if;
end $preflight$;

-- Definer: service_role cannot read payment orders; this reads fixed buyer-safe columns and the verified email only.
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
   'shipping_method',o.snapshot#>>'{delivery,method}','country_code',o.country_code) j
  from public.feya_pay_orders_v1 o
  left join feya_customer_v1.order_links l on l.order_id=o.order_id and l.customer_id=owner_id
  where (l.order_id is not null
    or (verified_email is not null and o.kind in ('customer','test') and o.status in ('paid','partially_refunded','refunded')
     and o.buyer_email is not null and lower(btrim(o.buyer_email))=verified_email))
   -- one order, one customer: an order already linked to someone else is never shown here.
   and not exists(select 1 from feya_customer_v1.order_links z where z.order_id=o.order_id and z.customer_id<>owner_id)
  order by o.created_at desc limit 50) x),'[]'::jsonb);
end $fn$;

do $verify$
declare f oid:='public.feya_customer_orders_read_v1(text,text)'::regprocedure; bad text; definer boolean; owner_name text; cfg text[];
begin
 select p.prosecdef,pg_get_userbyid(p.proowner),p.proconfig into definer,owner_name,cfg from pg_proc p where p.oid=f;
 if not definer or owner_name<>'postgres' or cfg is null or not ('search_path=""'=any(cfg)) then
  raise exception 'Unexpected security mode on orders read';
 end if;
 select string_agg(a.grantee::regrole::text,',') into bad from pg_proc p
 cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 where p.oid=f and a.grantee not in (p.proowner,'service_role'::regrole::oid);
 if bad is not null then raise exception 'Unexpected direct customer ACL on orders read: %',bad;end if;
 if has_function_privilege('anon',f,'execute') or has_function_privilege('authenticated',f,'execute')
  or not has_function_privilege('service_role',f,'execute') then
  raise exception 'Unexpected direct customer ACL on orders read';
 end if;
end $verify$;
commit;
