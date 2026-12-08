-- F1b SUSPEND CANDIDATE: stops owner writes/reads of order progress and restores the F1a-2b customer read
-- (no "progress" field). Every recorded event is kept. No DROP.
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';
revoke execute on function public.feya_order_progress_record_v1(uuid,uuid,text,text,text,text),public.feya_order_progress_latest_v1(uuid[]) from service_role;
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
commit;
