-- Rollback for 20261202123000_collection_cards_snapshot_v1.sql.
-- Deploy the app reverting to the direct fast_v2 read first (or rely on its automatic fallback),
-- then drop the snapshot objects. fast_v2 and its sources are not modified by either step.
select cron.unschedule('feya-collection-cards-snapshot-refresh-1m');
select cron.unschedule('feya-collection-cards-snapshot-nightly');
do $$
declare t text;
begin
  foreach t in array array[
    'feya_commerce_configuration_prices','feya_commerce_content_drafts','feya_commerce_media_drafts',
    'feya_commerce_product_drafts','feya_commerce_sellable_configurations','feya_commerce_seo_pack_drafts_v1',
    'feya_commerce_seo_pages_v1','feya_commerce_source_price_rows','feya_search_membership_items_v1',
    'feya_search_membership_snapshots_v1','feya_storefront_approved_product_bindings_v1',
    'feya_storefront_facet_items_v1','feya_storefront_facet_snapshots_v1','feya_storefront_product_card_snapshots_v1'
  ] loop
    execute format('drop trigger if exists feya_collection_cards_dirty_v1 on public.%I', t);
  end loop;
end;
$$;
drop function if exists public.feya_fn_collection_cards_read_v1(uuid[]);
drop function if exists public.feya_fn_refresh_collection_cards_snapshot_v1();
drop function if exists public.feya_fn_mark_collection_cards_dirty_v1();
drop table if exists public.feya_storefront_collection_cards_changes_v1;
drop table if exists public.feya_storefront_collection_cards_snapshot_v1;
