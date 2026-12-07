-- Store the immutable amount and currency used by the buyer and PayPal.
-- Existing EUR order rows and service-role permissions remain in place.
begin;
alter table public.feya_pay_orders_v1
  drop constraint feya_pay_orders_v1_currency_check,
  add constraint feya_pay_orders_v1_currency_check check (currency in ('EUR','CHF','USD'));

create or replace function public.feya_pay_order_create_v1(p_payload jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  p public.feya_pay_provider_v1%rowtype;
  o public.feya_pay_orders_v1%rowtype;
  v_currency text; v_kind text; v_key uuid; v_req text; v_lines jsonb; v_extras jsonb; line jsonb;
  v_merch bigint := 0; v_extra bigint := 0; v_qty integer := 0; v_unit bigint; v_q integer;
  v_number text; v_recent integer; v_ip text;
  required constant text[] := array['idempotency_key','request_sha256','kind','engine','environment',
    'config_version','amounts','snapshot','snapshot_sha256','access_token_sha256'];
  k text;
begin
  if p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>120000 then
    raise exception 'feya_pay_order_payload_invalid';
  end if;
  foreach k in array required loop
    if not (p_payload ? k) then raise exception 'feya_pay_order_payload_invalid'; end if;
  end loop;
  v_kind := p_payload->>'kind';
  if v_kind not in ('customer','test') then raise exception 'feya_pay_order_kind_invalid'; end if;
  -- Older orders and clients predate explicit presentment and used EUR.
  v_currency := coalesce(p_payload#>>'{snapshot,currency}', 'EUR');
  if v_currency not in ('EUR','CHF','USD')
     or coalesce(p_payload#>>'{snapshot,amounts,currency}','EUR') is distinct from v_currency
     or (v_currency='CHF' and p_payload->>'country_code' is distinct from 'CH')
     or (v_currency<>'EUR' and nullif(p_payload#>>'{snapshot,market_price_version}','') is null) then
    raise exception 'feya_pay_order_currency_invalid';
  end if;
  v_key := (p_payload->>'idempotency_key')::uuid;
  v_req := p_payload->>'request_sha256';
  if v_req !~ '^[0-9a-f]{64}$' then raise exception 'feya_pay_order_payload_invalid'; end if;

  perform pg_advisory_xact_lock(hashtextextended('feya-pay-order:'||v_key::text,0));
  select * into o from public.feya_pay_orders_v1 where idempotency_key=v_key;
  if found then
    if o.request_sha256<>v_req or o.currency<>v_currency then return jsonb_build_object('ok',false,'code','idempotency_conflict'); end if;
    return jsonb_build_object('ok',true,'replayed',true,'order_id',o.order_id,'order_number',o.order_number,
      'status',o.status,'provider_order_id',o.provider_order_id,'total_minor',o.total_minor,
      'invoice_id',o.invoice_id,'custom_id',o.custom_id);
  end if;

  if p_payload->'quote_matches' = 'false'::jsonb then
    return jsonb_build_object('ok',false,'code','checkout_quote_changed');
  end if;
  select * into p from public.feya_pay_provider_v1 where id=1 for share;
  if (p_payload->>'config_version')::bigint is distinct from p.config_version
     or p_payload->>'engine' is distinct from p.engine
     or p_payload->>'environment' is distinct from p.environment then
    return jsonb_build_object('ok',false,'code','provider_configuration_changed');
  end if;
  if v_kind='customer' and not p.active then
    return jsonb_build_object('ok',false,'code','payments_not_active');
  end if;
  if v_kind='test' and p.active then
    return jsonb_build_object('ok',false,'code','pause_payments_before_test');
  end if;
  if p.store_key_vault_id is null or p.payee_email is null then
    return jsonb_build_object('ok',false,'code','provider_not_configured');
  end if;

  v_ip := p_payload->>'client_ip_sha256';
  if v_ip is not null then
    if v_ip !~ '^[0-9a-f]{64}$' then raise exception 'feya_pay_order_payload_invalid'; end if;
    select count(*) into v_recent from public.feya_pay_orders_v1
     where client_ip_sha256=v_ip and created_at>now()-interval '15 minutes';
    if v_recent>=8 then return jsonb_build_object('ok',false,'code','rate_limited'); end if;
  end if;

  v_lines := p_payload#>'{snapshot,lines}';
  v_extras := coalesce(p_payload#>'{snapshot,extras}','[]'::jsonb);
  if jsonb_typeof(v_lines)<>'array' or jsonb_array_length(v_lines) not between 1 and 40
     or jsonb_typeof(v_extras)<>'array' or jsonb_array_length(v_extras)>45 then
    raise exception 'feya_pay_order_lines_invalid';
  end if;
  for line in select value from jsonb_array_elements(v_lines) loop
    v_unit := (line->>'unit_minor')::bigint; v_q := (line->>'quantity')::integer;
    if v_unit is null or v_unit<1 or v_q is null or v_q<1 or v_q>100
       or (line->>'line_minor')::bigint is distinct from v_unit*v_q then
      raise exception 'feya_pay_order_line_arithmetic_invalid';
    end if;
    v_merch := v_merch+v_unit*v_q; v_qty := v_qty+v_q;
  end loop;
  for line in select value from jsonb_array_elements(v_extras) loop
    if (line->>'amount_minor')::bigint is null or (line->>'amount_minor')::bigint<0 then
      raise exception 'feya_pay_order_extra_invalid';
    end if;
    v_extra := v_extra+(line->>'amount_minor')::bigint;
  end loop;
  if (p_payload#>>'{amounts,merchandise_minor}')::bigint is distinct from v_merch
     or (p_payload#>>'{amounts,extras_minor}')::bigint is distinct from v_extra then
    raise exception 'feya_pay_order_totals_mismatch';
  end if;

  v_number := 'FEYA-'||nextval('public.feya_pay_order_number_seq_v1')::text;
  insert into public.feya_pay_orders_v1(
    order_number,kind,engine,environment,config_version,currency,
    merchandise_minor,extras_minor,shipping_minor,remote_minor,handling_minor,tax_minor,total_minor,
    item_quantity,snapshot,snapshot_sha256,buyer_email,buyer_name,country_code,
    expected_payee_email,expected_payee_merchant_id,custom_id,invoice_id,idempotency_key,request_sha256,
    client_ip_sha256,access_token_sha256)
  values(
    v_number,v_kind,p.engine,p.environment,p.config_version,v_currency,
    v_merch,v_extra,
    (p_payload#>>'{amounts,shipping_minor}')::bigint,
    (p_payload#>>'{amounts,remote_minor}')::bigint,
    (p_payload#>>'{amounts,handling_minor}')::bigint,
    0,
    (p_payload#>>'{amounts,total_minor}')::bigint,
    v_qty,p_payload->'snapshot',p_payload->>'snapshot_sha256',
    nullif(lower(btrim(p_payload->>'buyer_email')),''),
    nullif(btrim(p_payload->>'buyer_name'),''),
    nullif(p_payload->>'country_code',''),
    p.payee_email,
    case when p.payee_verified_version=p.config_version then p.payee_merchant_id end,
    -- Seller Online store identification, as documented for CMS integrations:
    -- "<order reference>;opencart:<personal key>". The key never leaves the DB/server.
    left(v_number||';opencart:'||public.feya_pay_vault_get_v1(p.store_key_vault_id),127),
    v_number,
    v_key,v_req,v_ip,p_payload->>'access_token_sha256')
  returning * into o;

  if v_kind='test' then
    update public.feya_pay_provider_v1 set test_order_id=o.order_id where id=1;
  end if;
  return jsonb_build_object('ok',true,'replayed',false,'order_id',o.order_id,'order_number',o.order_number,
    'status',o.status,'provider_order_id',null,'total_minor',o.total_minor,
    'invoice_id',o.invoice_id,'custom_id',o.custom_id);
end $$;

create or replace function public.feya_pay_record_refund_v1(p_payload jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  cap public.feya_pay_transactions_v1%rowtype;
  o public.feya_pay_orders_v1%rowtype;
  v_kind text; v_id text; v_parent text; v_env text; v_amount bigint; v_status text; v_total bigint;
begin
  v_kind := p_payload->>'kind'; v_id := p_payload->>'transaction_id';
  v_parent := p_payload->>'capture_id'; v_env := p_payload->>'environment';
  v_amount := (p_payload->>'amount_minor')::bigint; v_status := upper(coalesce(p_payload->>'status',''));
  if v_kind not in ('refund','reversal') or v_id !~ '^[A-Za-z0-9-]{6,64}$'
     or v_parent !~ '^[A-Za-z0-9-]{6,64}$' or v_env not in ('sandbox','live')
     or v_amount is null or v_amount<0 or length(v_status) not between 1 and 40 then
    raise exception 'feya_pay_refund_invalid';
  end if;
  select * into cap from public.feya_pay_transactions_v1
   where environment=v_env and kind='capture' and provider_txn_id=v_parent;
  if not found then return jsonb_build_object('ok',false,'code','capture_not_found'); end if;
  select * into o from public.feya_pay_orders_v1 where order_id=cap.order_id for update;
  if coalesce(p_payload->>'currency','EUR') is distinct from o.currency or cap.currency is distinct from o.currency then
    return jsonb_build_object('ok',false,'code','currency_mismatch');
  end if;
  insert into public.feya_pay_transactions_v1(order_id,environment,kind,provider_txn_id,parent_txn_id,
    status,amount_minor,currency,matched,source)
  values(o.order_id,v_env,v_kind,v_id,v_parent,v_status,v_amount,o.currency,true,
    coalesce(p_payload->>'source','webhook'))
  on conflict(environment,kind,provider_txn_id) do update set status=excluded.status,
    amount_minor=excluded.amount_minor,updated_at=now();
  if v_kind='reversal' then
    update public.feya_pay_orders_v1 set status='reversed',updated_at=now() where order_id=o.order_id;
  else
    select coalesce(sum(amount_minor),0) into v_total from public.feya_pay_transactions_v1
     where order_id=o.order_id and kind='refund' and status in ('COMPLETED','REFUNDED');
    update public.feya_pay_orders_v1 set refunded_minor=v_total,
      status=case when v_total>=o.total_minor then 'refunded' when v_total>0 then 'partially_refunded' else status end,
      updated_at=now()
     where order_id=o.order_id;
  end if;
  perform public.feya_pay_audit_write_v1('provider',coalesce(p_payload->>'source','webhook'),'order_'||v_kind,
    jsonb_build_object('order_number',o.order_number,'amount_minor',v_amount));
  return jsonb_build_object('ok',true,'order_number',o.order_number);
end $$;
commit;
