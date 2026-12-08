-- F1a-2 CANDIDATE: profile, verified order claim/history, privacy self-service.
-- MANUAL, NOT AN AUTOMATIC MIGRATION. Do not apply without exact owner approval of this file.
-- Additive only: three new tables in the private feya_customer_v1 schema and six service-only
-- functions. No change to payment tables, legacy auth, grants of existing objects or exposed schemas.
-- ADR: docs/customer/F1A2_ORDERS_PROFILE_ADR_20261208.md
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';
do $preflight$
begin
 if to_regclass('feya_customer_v1.identities') is null or to_regclass('next_auth.users') is null then
  raise exception 'F1a base customer schema missing; stop';
 end if;
 if to_regclass('feya_customer_v1.profiles') is not null or to_regclass('feya_customer_v1.order_links') is not null
  or to_regclass('feya_customer_v1.privacy_requests') is not null or exists(
  select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
  ('feya_customer_profile_read_v1','feya_customer_profile_write_v1','feya_customer_order_claim_v1',
   'feya_customer_orders_read_v1','feya_customer_privacy_export_v1','feya_customer_privacy_deletion_request_v1')) then
  raise exception 'F1a-2 objects already exist; reconcile before proceeding';
 end if;
 if to_regclass('public.feya_pay_orders_v1') is null then raise exception 'Payment order authority missing; stop';end if;
 if not exists(select 1 from pg_roles where rolname='service_role' and rolbypassrls) then
  raise exception 'Expected server-only service role not available';
 end if;
end $preflight$;

create table feya_customer_v1.profiles (
 customer_id uuid primary key references feya_customer_v1.identities(customer_id) on delete cascade,
 display_name text check (display_name is null or (length(display_name) between 1 and 80
  and display_name=btrim(display_name) and display_name !~ '[[:cntrl:]]')),
 measurement_unit text not null default 'cm' check (measurement_unit in ('cm','in')),
 updated_at timestamptz not null default now()
);
-- One payment order can belong to one customer only. No FK into the payment authority by design
-- (no RI triggers on payment tables); existence is validated by the claim function.
create table feya_customer_v1.order_links (
 order_id uuid primary key,
 customer_id uuid not null references feya_customer_v1.identities(customer_id) on delete restrict,
 method text not null check (method='receipt_token_and_verified_email_v1'),
 linked_at timestamptz not null default now()
);
create index order_links_customer_idx on feya_customer_v1.order_links(customer_id,linked_at desc);
create table feya_customer_v1.privacy_requests (
 request_id uuid primary key default pg_catalog.gen_random_uuid(),
 customer_id uuid not null references feya_customer_v1.identities(customer_id) on delete restrict,
 kind text not null check (kind in ('export','deletion')),
 status text not null check (status in ('received','completed','rejected')),
 created_at timestamptz not null default now(),
 closed_at timestamptz,
 check ((status='received')=(closed_at is null))
);
create unique index privacy_one_open_deletion on feya_customer_v1.privacy_requests(customer_id)
 where kind='deletion' and status='received';
alter table feya_customer_v1.profiles enable row level security;
alter table feya_customer_v1.profiles force row level security;
alter table feya_customer_v1.order_links enable row level security;
alter table feya_customer_v1.order_links force row level security;
alter table feya_customer_v1.privacy_requests enable row level security;
alter table feya_customer_v1.privacy_requests force row level security;
revoke all on feya_customer_v1.profiles,feya_customer_v1.order_links,feya_customer_v1.privacy_requests
 from public,anon,authenticated,service_role;
grant select,insert on feya_customer_v1.profiles to service_role;
grant update(display_name,measurement_unit,updated_at) on feya_customer_v1.profiles to service_role;
grant select,insert on feya_customer_v1.privacy_requests to service_role;
-- order_links: written and read only by the two definer functions below.

create function public.feya_customer_profile_read_v1(p_issuer text,p_subject text)
returns jsonb language plpgsql stable security invoker set search_path='' as $fn$
declare owner_id uuid; p feya_customer_v1.profiles%rowtype;
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 select * into p from feya_customer_v1.profiles where customer_id=owner_id;
 return jsonb_build_object('display_name',p.display_name,'measurement_unit',coalesce(p.measurement_unit,'cm'));
end $fn$;

create function public.feya_customer_profile_write_v1(p_issuer text,p_subject text,p_display_name text,p_measurement_unit text)
returns jsonb language plpgsql security invoker set search_path='' as $fn$
declare owner_id uuid; n text:=nullif(btrim(p_display_name),'');
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 if p_measurement_unit is null or p_measurement_unit not in ('cm','in')
  or (n is not null and (length(n)>80 or n ~ '[[:cntrl:]]')) then
  raise exception 'invalid_profile' using errcode='22023';
 end if;
 insert into feya_customer_v1.profiles(customer_id,display_name,measurement_unit) values(owner_id,n,p_measurement_unit)
 on conflict(customer_id) do update set display_name=excluded.display_name,measurement_unit=excluded.measurement_unit,updated_at=now();
 return jsonb_build_object('display_name',n,'measurement_unit',p_measurement_unit);
end $fn$;

-- Definer: service_role has no SELECT on payment orders; this reads fixed columns only.
-- Every refusal is the same answer: no oracle for token, order or email existence.
create function public.feya_customer_order_claim_v1(p_issuer text,p_subject text,p_email text,p_access_sha256 text)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare owner_id uuid; o_id uuid; o_number text; o_kind text; o_status text; o_email text; holder uuid;
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 if p_access_sha256 is null or p_access_sha256 !~ '^[0-9a-f]{64}$' or p_email is null
  or p_email<>lower(btrim(p_email)) or length(p_email) not between 3 and 254 then
  return jsonb_build_object('ok',false,'code','not_claimable');
 end if;
 select order_id,order_number,kind,status,buyer_email into o_id,o_number,o_kind,o_status,o_email
 from public.feya_pay_orders_v1 where access_token_sha256=p_access_sha256;
 if o_id is null or o_kind<>'customer' or o_status not in ('paid','partially_refunded','refunded')
  or o_email is null or lower(btrim(o_email))<>p_email then
  return jsonb_build_object('ok',false,'code','not_claimable');
 end if;
 insert into feya_customer_v1.order_links(order_id,customer_id,method)
 values(o_id,owner_id,'receipt_token_and_verified_email_v1') on conflict(order_id) do nothing;
 select customer_id into holder from feya_customer_v1.order_links where order_id=o_id;
 if holder is distinct from owner_id then return jsonb_build_object('ok',false,'code','not_claimable');end if;
 return jsonb_build_object('ok',true,'order_number',o_number);
end $fn$;

-- Buyer-safe projection (same fields as feya_pay_order_for_buyer_v1 + refunded_minor, linked_at).
create function public.feya_customer_orders_read_v1(p_issuer text,p_subject text)
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare owner_id uuid;
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 return coalesce((select jsonb_agg(x.j order by x.created_at desc) from (
  select o.created_at,jsonb_build_object('order_number',o.order_number,'status',o.status,'currency',o.currency,
   'total_minor',o.total_minor,'merchandise_minor',o.merchandise_minor,'extras_minor',o.extras_minor,
   'shipping_minor',o.shipping_minor,'remote_minor',o.remote_minor,'handling_minor',o.handling_minor,
   'refunded_minor',o.refunded_minor,'created_at',o.created_at,'paid_at',o.paid_at,'linked_at',l.linked_at,
   'lines',coalesce((select jsonb_agg(jsonb_build_object('title',li->>'title','option',li->>'option_label',
     'color',li->>'color','size',li->>'size','quantity',(li->>'quantity')::integer,
     'line_minor',(li->>'line_minor')::bigint,'image',li->>'image'))
     from jsonb_array_elements(case when jsonb_typeof(o.snapshot->'lines')='array' then o.snapshot->'lines' else '[]'::jsonb end) li),'[]'::jsonb),
   'extras',coalesce(o.snapshot->'extras','[]'::jsonb),
   'shipping_method',o.snapshot#>>'{delivery,method}','country_code',o.country_code) j
  from feya_customer_v1.order_links l join public.feya_pay_orders_v1 o on o.order_id=l.order_id
  where l.customer_id=owner_id order by o.created_at desc limit 50) x),'[]'::jsonb);
end $fn$;

create function public.feya_customer_privacy_export_v1(p_issuer text,p_subject text)
returns jsonb language plpgsql security invoker set search_path='' as $fn$
declare owner_id uuid; created timestamptz; result jsonb;
begin
 select customer_id,created_at into owner_id,created from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 insert into feya_customer_v1.privacy_requests(customer_id,kind,status,closed_at) values(owner_id,'export','completed',now());
 result:=jsonb_build_object('customer_since',created,
  'profile',public.feya_customer_profile_read_v1(p_issuer,p_subject),
  'saved_product_ids',coalesce((select to_jsonb(product_ids) from feya_customer_v1.saved_looks where customer_id=owner_id),'[]'::jsonb),
  'orders',public.feya_customer_orders_read_v1(p_issuer,p_subject),
  'privacy_requests',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'status',status,'created_at',created_at,'closed_at',closed_at) order by created_at)
    from feya_customer_v1.privacy_requests where customer_id=owner_id),'[]'::jsonb));
 return result;
end $fn$;

create function public.feya_customer_privacy_deletion_request_v1(p_issuer text,p_subject text)
returns jsonb language plpgsql security invoker set search_path='' as $fn$
declare owner_id uuid; r feya_customer_v1.privacy_requests%rowtype;
begin
 select customer_id into owner_id from feya_customer_v1.identities where issuer=p_issuer and subject=p_subject;
 if owner_id is null then raise exception 'customer_required' using errcode='42501';end if;
 insert into feya_customer_v1.privacy_requests(customer_id,kind,status) values(owner_id,'deletion','received')
 on conflict(customer_id) where kind='deletion' and status='received' do nothing;
 select * into strict r from feya_customer_v1.privacy_requests where customer_id=owner_id and kind='deletion' and status='received';
 return jsonb_build_object('status',r.status,'created_at',r.created_at);
end $fn$;

revoke all on function public.feya_customer_profile_read_v1(text,text),public.feya_customer_profile_write_v1(text,text,text,text),
 public.feya_customer_order_claim_v1(text,text,text,text),public.feya_customer_orders_read_v1(text,text),
 public.feya_customer_privacy_export_v1(text,text),public.feya_customer_privacy_deletion_request_v1(text,text)
 from public,anon,authenticated,service_role;
grant execute on function public.feya_customer_profile_read_v1(text,text),public.feya_customer_profile_write_v1(text,text,text,text),
 public.feya_customer_order_claim_v1(text,text,text,text),public.feya_customer_orders_read_v1(text,text),
 public.feya_customer_privacy_export_v1(text,text),public.feya_customer_privacy_deletion_request_v1(text,text)
 to service_role;

do $verify$
declare bad text;
begin
 select string_agg(c.relname,',') into bad from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='feya_customer_v1' and c.relname in ('profiles','order_links','privacy_requests')
  and (not c.relrowsecurity or not c.relforcerowsecurity
   or has_table_privilege('anon',c.oid,'select,insert,update,delete') or has_table_privilege('authenticated',c.oid,'select,insert,update,delete')
   or exists(select 1 from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
    and (has_column_privilege('anon',c.oid,a.attnum,'select,insert,update') or has_column_privilege('authenticated',c.oid,a.attnum,'select,insert,update')))
   or has_table_privilege('service_role',c.oid,'delete') or has_table_privilege('service_role',c.oid,'truncate'));
 if bad is not null then raise exception 'Unexpected direct customer ACL or RLS on %',bad;end if;
 -- Only the owner and service_role may appear in any ACL of the new tables, columns and functions.
 select string_agg(distinct c.relname,',') into bad from pg_class c join pg_namespace n on n.oid=c.relnamespace
 cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
 where n.nspname='feya_customer_v1' and c.relname in ('profiles','order_links','privacy_requests')
  and a.grantee not in (c.relowner,'service_role'::regrole::oid);
 if bad is not null then raise exception 'Unexpected direct customer ACL on %',bad;end if;
 select string_agg(distinct c.relname,',') into bad from pg_class c join pg_namespace n on n.oid=c.relnamespace
 join pg_attribute att on att.attrelid=c.oid and att.attnum>0 and not att.attisdropped and att.attacl is not null
 cross join lateral aclexplode(att.attacl) a
 where n.nspname='feya_customer_v1' and c.relname in ('profiles','order_links','privacy_requests')
  and a.grantee not in (c.relowner,'service_role'::regrole::oid);
 if bad is not null then raise exception 'Unexpected direct customer ACL on columns of %',bad;end if;
 select string_agg(distinct p.proname,',') into bad from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 where n.nspname='public' and p.proname in ('feya_customer_profile_read_v1','feya_customer_profile_write_v1','feya_customer_order_claim_v1',
  'feya_customer_orders_read_v1','feya_customer_privacy_export_v1','feya_customer_privacy_deletion_request_v1')
  and a.grantee not in (p.proowner,'service_role'::regrole::oid);
 if bad is not null then raise exception 'Unexpected direct customer ACL on function %',bad;end if;
 if has_table_privilege('service_role','feya_customer_v1.order_links','select,insert,update') then
  raise exception 'Unexpected direct customer ACL: order_links must be definer-only';
 end if;
 select string_agg(p.proname,',') into bad from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('feya_customer_profile_read_v1','feya_customer_profile_write_v1','feya_customer_order_claim_v1',
  'feya_customer_orders_read_v1','feya_customer_privacy_export_v1','feya_customer_privacy_deletion_request_v1')
  and (has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute')
   or not has_function_privilege('service_role',p.oid,'execute') or p.proconfig is null
   or not ('search_path=""'=any(p.proconfig)));
 if bad is not null then raise exception 'Unexpected direct customer ACL on function %',bad;end if;
 if (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
  and p.proname in ('feya_customer_order_claim_v1','feya_customer_orders_read_v1') and p.prosecdef)<>2
  or (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
  and p.proname in ('feya_customer_profile_read_v1','feya_customer_profile_write_v1','feya_customer_privacy_export_v1','feya_customer_privacy_deletion_request_v1') and p.prosecdef)<>0 then
  raise exception 'Unexpected security mode on F1a-2 functions';
 end if;
end $verify$;
commit;
