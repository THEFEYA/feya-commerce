import test, {before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import pg from 'pg';

// Native CI PostgreSQL 17.6 or isolated PGlite. Never connect to a real project.
const native=process.env.FEYA_TEST_DATABASE_URL;
if(native){
  const u=new URL(native);
  assert.ok(['127.0.0.1','localhost'].includes(u.hostname));
  assert.equal(u.pathname,'/feya_test');
}
const v3='public.feya_storefront_product_cards_fast_v3';
const v4='public.feya_storefront_product_cards_fast_v4_candidate';
const root=new URL('../../',import.meta.url);
const migration=await readFile(new URL('supabase/migrations/20261014214000_phase13_fast_pinned_card_live_eligibility_v3.sql',root),'utf8');
const candidate=await readFile(new URL('supabase/candidates/product_cards_fast_v4_candidate.sql',root),'utf8');
const rollback=await readFile(new URL('supabase/candidates/product_cards_fast_v4_candidate_rollback.sql',root),'utf8');
const original=migration.match(/create view public\.feya_storefront_product_cards_fast_v3[\s\S]*?LEFT JOIN membership_codes mc ON mc\.canonical_product_id = s\.canonical_product_id;/i)?.[0];
const candidateBody=original?.replace('create view '+v3,'create view '+v4).replace('membership_codes AS (','membership_codes AS MATERIALIZED (');
let db;
const fixture=`
create role anon;
create role authenticated;
create role service_role bypassrls;
grant usage on schema public to anon,authenticated,service_role;
-- Reproduce the actual Supabase default grants, not an artificially safe ACL.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on tables to anon,authenticated;
create function public.feya_commerce_slugify(input_text text) returns text language sql immutable as $f$
  select coalesce(nullif(btrim(regexp_replace(regexp_replace(lower(coalesce(input_text,'')),'[^a-z0-9]+','-','g'),'(^-+|-+$)','','g'),'-'),''),'product')
$f$;
create table public.feya_commerce_product_drafts(canonical_product_id uuid primary key,matched_etsy_listing_id text,draft_site_title text,card_title text,publish_status text,readiness_status text,do_not_publish_flag boolean);
create table public.feya_commerce_content_drafts(canonical_product_id uuid,content_language text,card_title text);
create table public.feya_commerce_media_drafts(canonical_product_id uuid,source_image_url text,assigned_role text,use_publicly_flag boolean);
create table public.feya_commerce_sellable_configurations(canonical_product_id uuid,is_sampler boolean,is_public_candidate boolean);
create table public.feya_commerce_configuration_prices(canonical_product_id uuid,sampler_excluded_flag boolean,public_price_amount numeric(12,2),price_status text);
create table public.feya_commerce_seo_pack_drafts_v1(id uuid primary key,canonical_product_id uuid,status text,review_status text,updated_at timestamptz,archived_at timestamptz);
create table public.feya_commerce_seo_pages_v1(seo_page_id uuid primary key,page_type text,canonical_product_id uuid,url_path text,lifecycle_state text,portfolio_status text);
create table public.feya_search_membership_items_v1(membership_snapshot_id uuid,canonical_product_id uuid,eligibility_status text,orderability_status text);
create table public.feya_search_membership_snapshots_v1(membership_snapshot_id uuid primary key,seo_page_id uuid,source_revision text);
create table public.feya_storefront_approved_product_bindings_v1(canonical_product_id uuid primary key,seo_page_id uuid,draft_id uuid,content_sha256 text,source_release_ref text,product_slug_snapshot text,draft_updated_at_snapshot timestamptz,url_path_snapshot text);
create table public.feya_storefront_facet_items_v1(facet_snapshot_id uuid,canonical_product_id uuid,parent_components_json jsonb,child_components_json jsonb,component_groups_json jsonb,event_values_json jsonb,style_values_json jsonb,persona_values_json jsonb,component_values_json jsonb,audience_values_json jsonb,material_values_json jsonb,sellable_component_values_json jsonb);
create table public.feya_storefront_facet_snapshots_v1(facet_snapshot_id uuid primary key,snapshot_code text,facet_contract_version text,product_count integer,snapshot_hash text,snapshot_status text);
create table public.feya_storefront_product_card_snapshots_v1(canonical_product_id uuid primary key,seo_page_id uuid,draft_id uuid,content_sha256 text,source_release_ref text,product_slug text,card_title text,h1 text,seo_title text,meta_description text,product_type text,material text,color text,currency text,primary_image_url text,primary_image_alt text,secondary_image_url text,hover_image_url text,video_url text,has_video boolean,media_count integer,min_price numeric,max_price numeric,card_display_price_amount numeric,category_label text,world_label text,canonical_color_label text,color_options jsonb);
-- Only synthetic product facts and IDs. No buyer, credentials or real commerce data.
create temp table fixture_ids as select i,md5('product:'||i)::uuid id,md5('page:'||i)::uuid page,md5('draft:'||i)::uuid draft,'fixture-'||i||'-'||i slug from generate_series(1,207) i;
insert into public.feya_commerce_product_drafts select id,i::text,null,'Fixture '||i,'draft','ready_candidate',false from fixture_ids;
insert into public.feya_commerce_content_drafts select id,'en','Fixture '||i from fixture_ids;
insert into public.feya_commerce_media_drafts select id,'https://example.invalid/'||i||'.jpg','product_card_primary',true from fixture_ids;
insert into public.feya_commerce_sellable_configurations select id,false,true from fixture_ids;
insert into public.feya_commerce_configuration_prices select id,false,100+i,'confirmed' from fixture_ids;
insert into public.feya_commerce_seo_pack_drafts_v1 select draft,id,'approved_draft','approved','2026-09-24T00:00:00Z'::timestamptz,null from fixture_ids;
insert into public.feya_commerce_seo_pages_v1 select page,'product',id,'/shop/'||slug,'active','active' from fixture_ids;
insert into public.feya_storefront_approved_product_bindings_v1 select id,page,draft,repeat('a',64),'fixture-release',slug,'2026-09-24T00:00:00Z'::timestamptz,'/shop/'||slug from fixture_ids;
insert into public.feya_storefront_product_card_snapshots_v1(canonical_product_id,seo_page_id,draft_id,content_sha256,source_release_ref,product_slug,card_title,h1,primary_image_url,card_display_price_amount,currency,color_options)
select id,page,draft,repeat('a',64),'fixture-release',slug,'Fixture '||i,'Fixture '||i,'https://example.invalid/'||i||'.jpg',100+i,'EUR','["Gold"]'::jsonb from fixture_ids;
insert into public.feya_storefront_facet_snapshots_v1 values(md5('facet')::uuid,'feya-n7-20260928-v3','feya-storefront-facets-v4',207,repeat('b',64),'PREVIEW');
insert into public.feya_storefront_facet_items_v1(facet_snapshot_id,canonical_product_id,style_values_json) select md5('facet')::uuid,id,'["Futuristic"]'::jsonb from fixture_ids;
insert into public.feya_commerce_seo_pages_v1 values
(md5('rave')::uuid,'landing',null,'/collections/rave-outfits','active','active'),
(md5('skirt')::uuid,'landing',null,'/collections/festival-skirts','active','active'),
(md5('unknown')::uuid,'landing',null,'/collections/unmapped','active','active');
insert into public.feya_search_membership_snapshots_v1 values
(md5('rave-members')::uuid,md5('rave')::uuid,'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926'),
(md5('skirt-members')::uuid,md5('skirt')::uuid,'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926'),
(md5('unknown-members')::uuid,md5('unknown')::uuid,'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926'),
(md5('old-members')::uuid,md5('rave')::uuid,'old-source');
insert into public.feya_search_membership_items_v1 values
(md5('rave-members')::uuid,md5('product:1')::uuid,'eligible','confirmed'),
(md5('rave-members')::uuid,md5('product:1')::uuid,'eligible','confirmed'),
(md5('skirt-members')::uuid,md5('product:1')::uuid,'eligible','confirmed'),
(md5('unknown-members')::uuid,md5('product:2')::uuid,'eligible','confirmed'),
(md5('old-members')::uuid,md5('product:3')::uuid,'eligible','confirmed'),
(md5('rave-members')::uuid,md5('product:4')::uuid,'eligible','unknown'),
(md5('rave-members')::uuid,md5('product:5')::uuid,'ineligible','confirmed');
`;
before(async()=>{
  assert.ok(original&&candidateBody);
  if(native){
    const c=new pg.Client({connectionString:native,connectionTimeoutMillis:5000});
    await c.connect();
    db={exec:s=>c.query(s),query:(s,p)=>c.query(s,p),close:()=>c.end()};
    assert.equal((await db.query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
  }else db=await PGlite.create();
  await db.exec(fixture);
  await db.exec(original+'\nrevoke all on '+v3+' from public,anon,authenticated,service_role; grant select on '+v3+' to service_role;');
  await db.exec(candidate);
});
after(async()=>{await db?.close();});
const q=async(s,p)=>(await db.query(s,p)).rows;
const n=async(view)=>Number((await q('select count(*)::int n from '+view))[0].n);
async function parity(expected){
  const rows=await q(`with a as materialized(select to_jsonb(o) row from ${v3} o),
    b as materialized(select to_jsonb(p) row from ${v4} p)
    select (select count(*)::int from a) old_n,(select count(*)::int from b) new_n,
    (select count(*)::int from (select row from a except all select row from b) x) missing,
    (select count(*)::int from (select row from b except all select row from a) x) extra`);
  assert.deepEqual(rows[0],{old_n:expected,new_n:expected,missing:0,extra:0});
}
async function mutate(sql,expected,check){
  await db.exec('begin');
  try{await db.exec(sql);await parity(expected);if(check)await check();}
  finally{await db.exec('rollback');}
}
test('candidate has exactly one intentional definition change; full 41-column and role parity',async()=>{
  assert.ok(candidate.includes(candidateBody));
  assert.equal((original.match(/membership_codes AS \(/g)||[]).length,1);
  await parity(207);
  const a=await q(`select membership_codes from ${v4} where canonical_product_id=md5('product:1')::uuid`);
  assert.deepEqual(a[0].membership_codes,['FESTIVAL_SKIRTS','RAVE_OUTFITS']);
  for(const i of [2,3,4,5,6]){
    const b=await q(`select membership_codes from ${v4} where canonical_product_id=md5('product:'||$1::text)::uuid`,[i]);
    assert.deepEqual(b[0].membership_codes,[]);
  }
  await db.exec('set role service_role');
  try{await parity(207);}finally{await db.exec('reset role');}
});
test('service reader has SELECT only even with Supabase default grants; public roles denied',async()=>{
  for(const [role,allowed] of [['service_role',true],['anon',false],['authenticated',false]]){
    const a=await q(`select has_table_privilege($1,$2,'SELECT') read,has_table_privilege($1,$2,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') write`,[role,v4]);
    assert.deepEqual(a[0],{read:allowed,write:false});
    if(!allowed){
      await db.exec('set role '+role);
      try{await assert.rejects(q('select * from '+v4),/permission denied/i);}
      finally{await db.exec('reset role');}
    }
  }
});
test('unpublish, slug drift, expired approval, missing media/configuration/price and facet removal remain immediate',async()=>{
  const id="md5('product:1')::uuid";
  for(const statement of [
    `update public.feya_commerce_product_drafts set do_not_publish_flag=true where canonical_product_id=${id}`,
    `update public.feya_commerce_content_drafts set card_title='changed slug' where canonical_product_id=${id}`,
    `update public.feya_commerce_seo_pack_drafts_v1 set updated_at=updated_at+interval '1 second' where canonical_product_id=${id}`,
    `update public.feya_commerce_media_drafts set use_publicly_flag=false where canonical_product_id=${id}`,
    `update public.feya_commerce_sellable_configurations set is_public_candidate=false where canonical_product_id=${id}`,
    `update public.feya_commerce_configuration_prices set price_status='missing_price' where canonical_product_id=${id}`,
    `delete from public.feya_storefront_facet_items_v1 where canonical_product_id=${id}`,
    `delete from public.feya_storefront_approved_product_bindings_v1 where canonical_product_id=${id}`,
  ])await mutate(statement,206);
  await parity(207);
});
test('membership and pinned display price/media change immediately, without a refresh job',async()=>{
  await mutate("insert into public.feya_search_membership_items_v1 values(md5('rave-members')::uuid,md5('product:6')::uuid,'eligible','confirmed')",207,async()=>{
    assert.deepEqual((await q(`select membership_codes from ${v4} where canonical_product_id=md5('product:6')::uuid`))[0].membership_codes,['RAVE_OUTFITS']);
  });
  await mutate("update public.feya_storefront_product_card_snapshots_v1 set card_display_price_amount=999.95,primary_image_url='https://example.invalid/changed.jpg' where canonical_product_id=md5('product:1')::uuid",207,async()=>{
    const r=(await q(`select card_display_price_amount::text price,primary_image_url image from ${v4} where canonical_product_id=md5('product:1')::uuid`))[0];
    assert.deepEqual(r,{price:'999.95',image:'https://example.invalid/changed.jpg'});
  });
});
test('independent rollback removes candidate only; incomplete or drifted source cannot install it',async()=>{
  await db.exec(rollback);
  assert.equal(await n(v3),207);
  assert.equal((await q("select to_regclass($1)::text name",[v4]))[0].name,null);
  await db.exec("update public.feya_commerce_product_drafts set do_not_publish_flag=true where canonical_product_id=md5('product:1')::uuid");
  try{
    await assert.rejects(db.exec(candidate),/FEYA_V4_PARITY_FAILED/);
    await db.exec('rollback; reset role;');
    assert.equal((await q("select to_regclass($1)::text name",[v4]))[0].name,null);
  }finally{await db.exec("update public.feya_commerce_product_drafts set do_not_publish_flag=false where canonical_product_id=md5('product:1')::uuid");}
  assert.equal(await n(v3),207);
  // Change the source definition while preserving all fields and rows; guard must reject.
  await db.exec(original.replace('create view','create or replace view').replace('membership_codes AS (','membership_codes AS NOT MATERIALIZED ('));
  try{
    await assert.rejects(db.exec(candidate),/FEYA_V4_DEFINITION_DRIFT/);
    await db.exec('rollback; reset role;');
    assert.equal((await q("select to_regclass($1)::text name",[v4]))[0].name,null);
  }finally{await db.exec(original.replace('create view','create or replace view'));}
  assert.equal(await n(v3),207);
  await db.exec(candidate);
  await parity(207);
});
