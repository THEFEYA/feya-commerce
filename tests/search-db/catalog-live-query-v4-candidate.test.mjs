import test, {before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import pg from 'pg';
import {catalogFixtureSQL} from './helpers/catalog-live-query-fixture.mjs';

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
const fixture=catalogFixtureSQL();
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
