-- Collection product-card snapshot v1 (owner approval 2026-12-02 13:27 Europe/Madrid, option B in #145).
--
-- Problem: every legacy /collections/* page reads public.feya_storefront_collection_cards_fast_v2,
-- a 15-join view (mean 242 ms, max 6.2 s). After each deploy the page caches are cold and a burst
-- of parallel collection renders exceeded the 8 s PostgREST statement_timeout (10 x 500 on 2026-12-02).
--
-- Design (additive, exact, fail-safe):
--   * feya_storefront_collection_cards_snapshot_v1: physical copy of fast_v2 with identical columns.
--   * feya_storefront_collection_cards_changes_v1: one row per write statement on any fast_v2 source
--     table (statement-level triggers). Rows are inserted inside the writer's transaction, so they are
--     visible exactly when the source change is visible.
--   * feya_fn_refresh_collection_cards_snapshot_v1(): consumes the change rows it can see FIRST, then
--     rebuilds the snapshot from the live view (later snapshot), so a change committed during a refresh
--     always leaves a change row behind and keeps the snapshot marked dirty.
--   * feya_fn_collection_cards_read_v1(ids): returns snapshot rows only while no change row exists and
--     the snapshot is populated; otherwise it returns the live fast_v2 rows (previous behaviour).
--   * pg_cron refreshes within a minute of a change, plus a nightly safety refresh.
-- fast_v2, its 207 approved source records, Product Truth, Home/Shop read models and prices are untouched.

create table public.feya_storefront_collection_cards_snapshot_v1 as
  select * from public.feya_storefront_collection_cards_fast_v2 with no data;
alter table public.feya_storefront_collection_cards_snapshot_v1
  add constraint feya_storefront_collection_cards_snapshot_v1_pkey primary key (canonical_product_id);
comment on table public.feya_storefront_collection_cards_snapshot_v1 is
  'Exact physical copy of feya_storefront_collection_cards_fast_v2 for collection pages. Never edit by hand; rebuilt by feya_fn_refresh_collection_cards_snapshot_v1(). If fast_v2 is redefined, recreate this table from it.';

create table public.feya_storefront_collection_cards_changes_v1 (
  change_id bigint generated always as identity primary key,
  source_table text not null,
  changed_at timestamptz not null default now()
);
comment on table public.feya_storefront_collection_cards_changes_v1 is
  'Pending source changes for the collection card snapshot. Non-empty = snapshot dirty, readers use the live view.';

alter table public.feya_storefront_collection_cards_snapshot_v1 enable row level security;
alter table public.feya_storefront_collection_cards_changes_v1 enable row level security;
revoke all on public.feya_storefront_collection_cards_snapshot_v1 from public, anon, authenticated;
revoke all on public.feya_storefront_collection_cards_changes_v1 from public, anon, authenticated;
grant select on public.feya_storefront_collection_cards_snapshot_v1 to service_role;
grant select on public.feya_storefront_collection_cards_changes_v1 to service_role;

create function public.feya_fn_mark_collection_cards_dirty_v1()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.feya_storefront_collection_cards_changes_v1(source_table) values (tg_table_name);
  return null;
end;
$$;
revoke all on function public.feya_fn_mark_collection_cards_dirty_v1() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'feya_commerce_configuration_prices',
    'feya_commerce_content_drafts',
    'feya_commerce_media_drafts',
    'feya_commerce_product_drafts',
    'feya_commerce_sellable_configurations',
    'feya_commerce_seo_pack_drafts_v1',
    'feya_commerce_seo_pages_v1',
    'feya_commerce_source_price_rows',
    'feya_search_membership_items_v1',
    'feya_search_membership_snapshots_v1',
    'feya_storefront_approved_product_bindings_v1',
    'feya_storefront_facet_items_v1',
    'feya_storefront_facet_snapshots_v1',
    'feya_storefront_product_card_snapshots_v1'
  ] loop
    execute format(
      'create trigger feya_collection_cards_dirty_v1 after insert or update or delete or truncate on public.%I '
      'for each statement execute function public.feya_fn_mark_collection_cards_dirty_v1()', t);
  end loop;
end;
$$;

create function public.feya_fn_refresh_collection_cards_snapshot_v1()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consumed integer;
  v_rows integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('feya_collection_cards_snapshot_v1', 0));
  -- 1) consume the changes visible now; 2) rebuild from a later snapshot of the live view.
  delete from public.feya_storefront_collection_cards_changes_v1 where true;
  get diagnostics v_consumed = row_count;
  delete from public.feya_storefront_collection_cards_snapshot_v1 where true;
  insert into public.feya_storefront_collection_cards_snapshot_v1
    select * from public.feya_storefront_collection_cards_fast_v2;
  get diagnostics v_rows = row_count;
  return jsonb_build_object('consumed_changes', v_consumed, 'rows', v_rows, 'refreshed_at', now());
end;
$$;
revoke all on function public.feya_fn_refresh_collection_cards_snapshot_v1() from public, anon, authenticated, service_role;

create function public.feya_fn_collection_cards_read_v1(p_ids uuid[])
returns setof public.feya_storefront_collection_cards_snapshot_v1
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not exists (select 1 from public.feya_storefront_collection_cards_changes_v1)
     and exists (select 1 from public.feya_storefront_collection_cards_snapshot_v1) then
    return query
      select s.* from public.feya_storefront_collection_cards_snapshot_v1 s
      where s.canonical_product_id = any(p_ids);
  else
    return query
      select v.* from public.feya_storefront_collection_cards_fast_v2 v
      where v.canonical_product_id = any(p_ids);
  end if;
end;
$$;
revoke all on function public.feya_fn_collection_cards_read_v1(uuid[]) from public, anon, authenticated;
grant execute on function public.feya_fn_collection_cards_read_v1(uuid[]) to service_role;

select public.feya_fn_refresh_collection_cards_snapshot_v1();

select cron.schedule(
  'feya-collection-cards-snapshot-refresh-1m',
  '* * * * *',
  $cron$select public.feya_fn_refresh_collection_cards_snapshot_v1() where exists (select 1 from public.feya_storefront_collection_cards_changes_v1)$cron$
);
select cron.schedule(
  'feya-collection-cards-snapshot-nightly',
  '47 3 * * *',
  $cron$select public.feya_fn_refresh_collection_cards_snapshot_v1()$cron$
);
