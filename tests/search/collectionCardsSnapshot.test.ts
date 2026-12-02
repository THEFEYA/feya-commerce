import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=(path:string)=>readFileSync(path,'utf8');
const migration=read('supabase/migrations/20261202123000_collection_cards_snapshot_v1.sql');
const rollback=read('supabase/rollback/collection_cards_snapshot_v1_disable.sql');

// Every base table behind fast_v2 (recursive pg_rewrite dependencies on 2026-12-02).
const SOURCES=[
  'feya_commerce_configuration_prices','feya_commerce_content_drafts','feya_commerce_media_drafts',
  'feya_commerce_product_drafts','feya_commerce_sellable_configurations','feya_commerce_seo_pack_drafts_v1',
  'feya_commerce_seo_pages_v1','feya_commerce_source_price_rows','feya_search_membership_items_v1',
  'feya_search_membership_snapshots_v1','feya_storefront_approved_product_bindings_v1',
  'feya_storefront_facet_items_v1','feya_storefront_facet_snapshots_v1','feya_storefront_product_card_snapshots_v1',
];

test('snapshot is an exact copy of fast_v2 and every source table marks it dirty',()=>{
  assert.ok(migration.includes('create table public.feya_storefront_collection_cards_snapshot_v1 as\n  select * from public.feya_storefront_collection_cards_fast_v2 with no data;'));
  for(const table of SOURCES){
    assert.ok(migration.includes(`'${table}'`),table);
    assert.ok(rollback.includes(`'${table}'`),`rollback ${table}`);
  }
  assert.ok(migration.includes('after insert or update or delete or truncate'));
  assert.ok(migration.includes('for each statement execute function public.feya_fn_mark_collection_cards_dirty_v1()'));
});

test('refresh consumes visible changes before reading the live view',()=>{
  const body=migration.slice(migration.indexOf('create function public.feya_fn_refresh_collection_cards_snapshot_v1'));
  const consume=body.indexOf('delete from public.feya_storefront_collection_cards_changes_v1');
  const rebuild=body.indexOf('select * from public.feya_storefront_collection_cards_fast_v2');
  assert.ok(consume>0&&rebuild>consume,'changes must be consumed before the snapshot is rebuilt');
  assert.ok(body.includes('pg_advisory_xact_lock'));
});

test('reader serves the snapshot only when clean and populated, otherwise the live view',()=>{
  const body=migration.slice(migration.indexOf('create function public.feya_fn_collection_cards_read_v1'));
  assert.ok(body.includes('if not exists (select 1 from public.feya_storefront_collection_cards_changes_v1)'));
  assert.ok(body.includes('and exists (select 1 from public.feya_storefront_collection_cards_snapshot_v1)'));
  assert.ok(body.includes('from public.feya_storefront_collection_cards_fast_v2 v'));
  assert.ok(body.includes('security invoker'));
});

test('snapshot objects stay private to the service role',()=>{
  assert.ok(migration.includes('enable row level security'));
  assert.ok(migration.includes('revoke all on public.feya_storefront_collection_cards_snapshot_v1 from public, anon, authenticated;'));
  assert.ok(migration.includes('revoke all on function public.feya_fn_collection_cards_read_v1(uuid[]) from public, anon, authenticated;'));
  assert.ok(migration.includes('grant execute on function public.feya_fn_collection_cards_read_v1(uuid[]) to service_role;'));
  assert.ok(!/grant [^;]* to (anon|authenticated)/.test(migration));
});

test('collection pages read the snapshot first and keep the direct fast_v2 read as fallback',()=>{
  const reader=read('lib/collectionCardFastReadModel.ts');
  const source=read('lib/searchLandingPageServer.ts');
  assert.ok(reader.includes("COLLECTION_SNAPSHOT_READER='feya_fn_collection_cards_read_v1'"));
  const rpc=source.indexOf('.rpc(COLLECTION_SNAPSHOT_READER,{p_ids:ids})');
  const fallback=source.indexOf('.from(COLLECTION_FAST_VIEW)');
  assert.ok(rpc>0&&fallback>rpc);
  assert.ok(source.includes('COLLECTION_SNAPSHOT_READER_FALLBACK'));
  assert.ok(source.includes('SEARCH_LANDING_STOREFRONT_PARITY_FAILED'));
});
