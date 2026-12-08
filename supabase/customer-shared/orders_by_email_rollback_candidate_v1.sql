-- F1a-2b ROLLBACK CANDIDATE: restores the F1a-2 (20261208120056) body of feya_customer_orders_read_v1
-- (orders linked by receipt token only). Signature, owner and grants are kept. Data is not touched.
begin;
set local lock_timeout='3s';
set local statement_timeout='60s';
create or replace function public.feya_customer_orders_read_v1(p_issuer text,p_subject text)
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
commit;
