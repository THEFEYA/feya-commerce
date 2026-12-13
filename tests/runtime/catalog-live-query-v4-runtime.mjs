/** V4 candidate transport/performance proof in a disposable loopback Supabase.
 * No production credentials, project link, data or writes. No automatic deployment.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {performance} from 'node:perf_hooks';
import {createHash,randomUUID} from 'node:crypto';
import pg from 'pg';
import {createClient} from '@supabase/supabase-js';
import {catalogFixtureSQL} from '../search-db/helpers/catalog-live-query-fixture.mjs';

const out=resolve('runtime-results/catalog-live-query-v4.json');
const report={contract:'catalog_live_query_v4_postgrest_v1',commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),environment:'ephemeral_loopback_supabase_synthetic',production_connected:false,checks:[],limitations:['Synthetic approximate cardinalities and representative indexes, not a production restore or field CWV result.','Local HTTP/SQL timings do not establish hosted gateway or user-perceived p95.','Do not use this report alone as production cutover approval.']};
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(SUPABASE_|NEXT_PUBLIC_|FEYA_|OPENAI_|GOOGLE_|VERCEL_|PG[A-Z_])/.test(k))));
const cli=(args)=>execFileSync('supabase',args,{encoding:'utf8',env,maxBuffer:20*1024*1024,timeout:600000});
const v3='feya_storefront_product_cards_fast_v3',v4='feya_storefront_product_cards_fast_v4_candidate';
const shapeSQL=String.raw`
-- Synthetic row counts measured on production 2026-12-03 14:03 UTC.
-- No product facts, real identifiers, price values or private data copied.
insert into public.feya_commerce_product_drafts
select md5('unpublished:'||i)::uuid,i::text,null,'Synthetic excluded '||i,'draft','not_ready',true from generate_series(208,334)i;
insert into public.feya_commerce_content_drafts
select canonical_product_id,'en',card_title from public.feya_commerce_product_drafts where do_not_publish_flag;
insert into public.feya_commerce_media_drafts
select id,'https://example.invalid/gallery/'||g||'.jpg','gallery',false
from generate_series(1,2444)g join fixture_ids f on f.i=((g-1)%207)+1;
insert into public.feya_commerce_sellable_configurations
select id,true,false from generate_series(1,890)g join fixture_ids f on f.i=((g-1)%207)+1;
insert into public.feya_commerce_configuration_prices
select id,true,100,'confirmed' from generate_series(1,963)g join fixture_ids f on f.i=((g-1)%207)+1;
insert into public.feya_commerce_seo_pack_drafts_v1
select md5('historical-draft:'||i)::uuid,id,'archived','rejected','2026-09-01'::timestamptz,'2026-09-02'::timestamptz
from fixture_ids where i<=79;

delete from public.feya_search_membership_items_v1;
delete from public.feya_search_membership_snapshots_v1;
delete from public.feya_commerce_seo_pages_v1 where page_type='landing';
create temp table fixture_collections as select * from (values
(1,'bodysuits',30),(2,'burning-man-outfits',45),(3,'costume-belts',13),
(4,'costume-headpieces',34),(5,'costume-masks',11),(6,'festival-outfits',111),
(7,'festival-skirts',56),(8,'performance-costumes',96),(9,'rave-outfits',40),
(10,'shoulder-armor',80),(11,'synthetic-extra-1',24),(12,'synthetic-extra-2',24),
(13,'synthetic-extra-3',24),(14,'synthetic-extra-4',24),(15,'synthetic-extra-5',24),
(16,'synthetic-extra-6',21),(17,'synthetic-extra-7',21)
) as c(num,slug,member_count);
insert into public.feya_commerce_seo_pages_v1
select md5('fixture-collection:'||num)::uuid,'landing',null,'/collections/'||slug,'active','active' from fixture_collections;
insert into public.feya_search_membership_snapshots_v1
select md5('fixture-members:'||num)::uuid,md5('fixture-collection:'||num)::uuid,
case when num<=10 then 'feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926' else 'synthetic-other-revision' end
from fixture_collections;
insert into public.feya_search_membership_items_v1
select md5('fixture-members:'||c.num)::uuid,f.id,'eligible','confirmed'
from fixture_collections c cross join lateral generate_series(1,c.member_count)g
join fixture_ids f on f.i=((g+17*c.num-1)%207)+1;
insert into public.feya_commerce_seo_pages_v1
select md5('extra-page:'||i)::uuid,'landing',null,'/synthetic/'||i,'retired','inactive' from generate_series(1,48)i;
insert into public.feya_storefront_facet_snapshots_v1
select md5('old-facet:'||i)::uuid,'synthetic-old-'||i,'feya-storefront-facets-v4',207,repeat('c',64),'RETIRED' from generate_series(1,2)i;
insert into public.feya_storefront_facet_items_v1(facet_snapshot_id,canonical_product_id,style_values_json)
select md5('old-facet:'||g)::uuid,id,'["Synthetic historical"]'::jsonb from fixture_ids cross join generate_series(1,2)g;
-- Approximately production-shaped JSON payload, not copied real text.
update public.feya_storefront_product_card_snapshots_v1
set seo_title=repeat('Synthetic headline ',4),meta_description=repeat('Synthetic product description. ',6),
primary_image_alt='Synthetic primary photo',secondary_image_url='https://example.invalid/secondary/'||canonical_product_id||'.jpg',
hover_image_url='https://example.invalid/hover/'||canonical_product_id||'.jpg',
product_type='Costume',material='Synthetic material',color='Gold',min_price=card_display_price_amount,max_price=card_display_price_amount+40,
category_label='Synthetic category',world_label='Performance',canonical_color_label='Gold',media_count=8,has_video=false;
update public.feya_storefront_facet_items_v1 set
parent_components_json='["Top","Skirt","Shoulders"]'::jsonb,child_components_json='["Arm covers"]'::jsonb,
component_groups_json='["Synthetic set"]'::jsonb,component_values_json='["Top","Skirt","Shoulders"]'::jsonb,
sellable_component_values_json='["Full Set","Top","Skirt"]'::jsonb,event_values_json='["Festival","Stage"]'::jsonb,
persona_values_json='["Dancer"]'::jsonb,audience_values_json='["Women"]'::jsonb,material_values_json='["Synthetic"]'::jsonb;
-- Representative indexes for the query; not a physical restore of production statistics.
create index on public.feya_commerce_content_drafts(canonical_product_id,content_language);
create index on public.feya_commerce_media_drafts(canonical_product_id,assigned_role,use_publicly_flag);
create index on public.feya_commerce_sellable_configurations(canonical_product_id,is_public_candidate,is_sampler);
create index on public.feya_commerce_configuration_prices(canonical_product_id);
create index on public.feya_search_membership_items_v1(membership_snapshot_id,canonical_product_id);
create index on public.feya_storefront_facet_items_v1(facet_snapshot_id,canonical_product_id);
create index on public.feya_storefront_facet_snapshots_v1(snapshot_code);
-- All the tables below are synthetic, in a freshly initialized loopback Supabase.
-- Do not inherit local default public grants.
do $fixture_acl$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
    execute format('grant select on public.%I to service_role',t);
  end loop;
end
$fixture_acl$;
analyze;
`;
let work,db,started=false,origin,anon,key,sessionToken;
const secrets=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const sha=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
function loopback(raw,protocols,port){
  const u=new URL(raw);
  assert.ok(['localhost','127.0.0.1'].includes(u.hostname),'loopback only');
  assert.ok(protocols.includes(u.protocol));assert.equal(u.port,String(port));
  return u;
}
async function check(name,fn){
  try{await fn();report.checks.push({name,status:'pass'});console.log('PASS '+name);}
  catch(e){report.checks.push({name,status:'fail'});throw e;}
}
function summarize(values){
  const a=[...values].sort((a,b)=>a-b),p=x=>Math.round(a[Math.ceil(x*a.length)-1]*100)/100;
  return {n:a.length,p50:p(.50),p95:p(.95),p99:p(.99),min:p(1/a.length),max:p(1)};
}
let columns;
async function read(view,{token=key,apiKey=key}={}){
  assert.ok([v3,v4].includes(view));
  const url=new URL('/rest/v1/'+view,origin);
  url.searchParams.set('select',columns.join(','));
  url.searchParams.set('order','canonical_product_id.asc');
  const start=performance.now();
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9000),headers:{apikey:apiKey,authorization:'Bearer '+token,Accept:'application/json'}});
  const headersMs=performance.now()-start;
  const raw=await r.text(),rows=JSON.parse(raw);
  return {status:r.status,rows,totalMs:performance.now()-start,headersMs,bytes:Buffer.byteLength(raw)};
}
const valid=(r,n=207)=>{
  assert.equal(r.status,200);assert.ok(Array.isArray(r.rows));assert.equal(r.rows.length,n);
  assert.equal(new Set(r.rows.map(x=>x.canonical_product_id)).size,n);
  assert.ok(r.rows.every(x=>Object.keys(x).length===41));
};
let digest;
async function comparable(view){
  const r=await read(view);valid(r);assert.equal(sha(r.rows),digest,'ordered JSON parity');
  return {total:r.totalMs,headers:r.headersMs,bytes:r.bytes};
}
async function pair(n){
  const a=await read(v3),b=await read(v4);valid(a,n);valid(b,n);assert.deepEqual(a.rows,b.rows);return a.rows;
}
async function measure(mode,rounds,parallel){
  const a=[],b=[];
  for(let i=0;i<rounds;i++){
    // Alternate which version goes first. No overlap between the two variants.
    const order=i%2?[v4,v3]:[v3,v4];
    for(const view of order){
      const samples=await Promise.all(Array.from({length:parallel},()=>comparable(view)));
      (view===v3?a:b).push(...samples);
    }
  }
  const stats=list=>({total_ms:summarize(list.map(x=>x.total)),headers_ms:summarize(list.map(x=>x.headers)),response_bytes:summarize(list.map(x=>x.bytes))});
  const result={mode,parallel_per_variant:parallel,errors:0,v3:stats(a),v4:stats(b)};
  result.p95_total_improvement_pct=Math.round((1-result.v4.total_ms.p95/result.v3.total_ms.p95)*1000)/10;
  return result;
}
async function sqlPlan(view){
  const q=await db.query('explain (analyze,buffers,format json) select '+columns.join(',')+' from public.'+view+' order by canonical_product_id');
  const p=q.rows[0]['QUERY PLAN'][0];
  const work=[];function walk(n){if(n['Node Type']==='Aggregate')work.push({loops:n['Actual Loops'],subplan:n['Subplan Name']??null});for(const c of n.Plans||[])walk(c);}walk(p.Plan);
  return {planning:p['Planning Time'],execution:p['Execution Time'],total:p['Planning Time']+p['Execution Time'],aggregates:work};
}
try{
  await mkdir(resolve('runtime-results'),{recursive:true});
  assert.ok(!process.env.SUPABASE_ACCESS_TOKEN&&!process.env.SUPABASE_SERVICE_ROLE_KEY,'No cloud credentials allowed');
  execFileSync('docker',['info'],{stdio:'ignore'});
  const source=await readFile('lib/storefrontCardReadModelServer.ts','utf8');
  const select=source.match(/const CARD_SELECT = \[([\s\S]*?)\]\.join\(','\)/)?.[1];
  assert.ok(select,'Actual application select list required');
  columns=[...select.matchAll(/'([a-z0-9_]+)'/g)].map(m=>m[1]);
  assert.equal(columns.length,41);assert.equal(new Set(columns).size,41);
  const original=(await readFile('supabase/migrations/20261014214000_phase13_fast_pinned_card_live_eligibility_v3.sql','utf8')).match(/create view public\.feya_storefront_product_cards_fast_v3[\s\S]*?LEFT JOIN membership_codes mc ON mc\.canonical_product_id = s\.canonical_product_id;/i)?.[0];
  assert.ok(original);
  const candidate=await readFile('supabase/candidates/product_cards_fast_v4_candidate.sql','utf8');
  work=await mkdtemp(join(tmpdir(),'feya-catalog-v4-'));
  cli(['init','--workdir',work,'--yes']);
  const configFile=join(work,'supabase/config.toml');
  let config=await readFile(configFile,'utf8');
  config=config.replace(/^project_id = .*$/m,'project_id = "feya-catalog-v4-runtime"');
  await writeFile(configFile,config);
  started=true;
  cli(['start','--workdir',work,'--exclude','realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor']);
  const status=JSON.parse(cli(['status','--workdir',work,'-o','json']));
  origin=loopback(status.API_URL||status.api_url,['http:'],54321).origin;
  const dbURL=status.DB_URL||status.db_url;
  assert.equal(loopback(dbURL,['postgresql:','postgres:'],54322).pathname,'/postgres');
  anon=status.ANON_KEY||status.anon_key;key=status.SERVICE_ROLE_KEY||status.service_role_key;
  assert.ok(anon&&key);secrets.push(anon,key,dbURL);
  db=new pg.Client({connectionString:dbURL,statement_timeout:30000,connectionTimeoutMillis:5000});
  await db.connect();
  await check('Fresh local schema and synthetic aggregate-shaped fixture',async()=>{
    assert.equal((await db.query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
    await db.query(catalogFixtureSQL({existingSupabaseRoles:true}));
    await db.query(shapeSQL);
    const shape={feya_commerce_product_drafts:334,feya_commerce_content_drafts:334,feya_commerce_media_drafts:2651,feya_commerce_sellable_configurations:1097,feya_commerce_configuration_prices:1170,feya_commerce_seo_pack_drafts_v1:286,feya_commerce_seo_pages_v1:272,feya_search_membership_items_v1:678,feya_search_membership_snapshots_v1:17,feya_storefront_approved_product_bindings_v1:207,feya_storefront_facet_items_v1:621,feya_storefront_facet_snapshots_v1:3,feya_storefront_product_card_snapshots_v1:207};
    for(const [name,expected] of Object.entries(shape))assert.equal((await db.query('select count(*)::int n from public.'+name)).rows[0].n,expected,name);
    report.synthetic_table_counts=shape;
    await db.query(original+'\nrevoke all on public.'+v3+' from public,anon,authenticated,service_role; grant select on public.'+v3+' to service_role;');
    await db.query(candidate);
    await db.query("notify pgrst, 'reload schema'");
    report.postgres_version=(await db.query("select current_setting('server_version') version")).rows[0].version;
  });
  await check('Both actual SQL views available through the local PostgREST route',async()=>{
    for(const view of [v3,v4]){
      let ready=false;
      for(let i=0;i<40;i++){try{const r=await read(view);if(r.status===200&&r.rows.length===207){ready=true;break;}}catch{}await wait(250);}
      assert.ok(ready,'local API schema not ready for '+view);
    }
    const rows=await pair(207);digest=sha(rows);report.catalog_rows=rows.length;report.catalog_columns=columns.length;report.ordered_payload_sha256=digest;
  });
  await check('Anon and signed-in ordinary user cannot read either view',async()=>{
    const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
    const admin=createClient(origin,key,opts),ordinary=createClient(origin,anon,opts);
    const email='catalog-'+randomUUID()+'@example.invalid',password=randomUUID()+randomUUID();
    secrets.push(password);
    const created=await admin.auth.admin.createUser({email,password,email_confirm:true});
    assert.equal(created.error,null,'local auth fixture create');
    const login=await ordinary.auth.signInWithPassword({email,password});
    assert.equal(login.error,null,'local auth fixture sign-in');sessionToken=login.data.session?.access_token;
    assert.ok(sessionToken);secrets.push(sessionToken);
    for(const view of [v3,v4]){
      for(const token of [anon,sessionToken]){
        const r=await read(view,{token,apiKey:anon});
        assert.ok([401,403,404].includes(r.status),'unexpected public access');
        assert.ok(!Array.isArray(r.rows),'no catalog leak');
      }
    }
  });
  await check('Live source mutations are visible immediately via both views, no refresh or cron',async()=>{
    const id="md5('product:1')::uuid";
    // Mutations are committed to synthetic fixtures only so real HTTP can observe them.
    await db.query("update public.feya_commerce_product_drafts set do_not_publish_flag=true where canonical_product_id="+id);
    await pair(206);
    await db.query("update public.feya_commerce_product_drafts set do_not_publish_flag=false where canonical_product_id="+id);
    assert.equal(sha(await pair(207)),digest);
    const previous=(await db.query("select card_display_price_amount,primary_image_url from public.feya_storefront_product_card_snapshots_v1 where canonical_product_id="+id)).rows[0];
    await db.query("update public.feya_storefront_product_card_snapshots_v1 set card_display_price_amount=999.95,primary_image_url='https://example.invalid/changed.jpg' where canonical_product_id="+id);
    const changed=await pair(207);
    assert.ok(changed.some(x=>x.card_display_price_amount===999.95&&x.primary_image_url==='https://example.invalid/changed.jpg'));
    await db.query("update public.feya_storefront_product_card_snapshots_v1 set card_display_price_amount=$1,primary_image_url=$2 where canonical_product_id="+id,[previous.card_display_price_amount,previous.primary_image_url]);
    assert.equal(sha(await pair(207)),digest);
  });
  await check('Bounded paired HTTP benchmarks with full output verification on every response',async()=>{
    // Warm schema/connection cache first. No artificial timeout or latency changes.
    for(let i=0;i<3;i++){await comparable(v3);await comparable(v4);}
    report.http_benchmarks=[await measure('sequential_warm',30,1),await measure('parallel_burst',8,4)];
    console.log('CATALOG_HTTP_BENCHMARK '+JSON.stringify(report.http_benchmarks));
  });
  await check('SQL planning and execution measured separately using service role',async()=>{
    await db.query('set role service_role');
    try{
      const a=[],b=[];
      for(let i=0;i<30;i++){
        for(const view of (i%2?[v4,v3]:[v3,v4])){
          (view===v3?a:b).push(await sqlPlan(view));
        }
      }
      const s=x=>({planning_ms:summarize(x.map(y=>y.planning)),execution_ms:summarize(x.map(y=>y.execution)),total_ms:summarize(x.map(y=>y.total)),representative_aggregates:x[0].aggregates});
      report.sql_benchmarks={v3:s(a),v4:s(b)};
      console.log('CATALOG_SQL_BENCHMARK '+JSON.stringify(report.sql_benchmarks));
    }finally{await db.query('reset role');}
  });
  await check('Independent rollback removes V4 and leaves V3 API unchanged',async()=>{
    await db.query(await readFile('supabase/candidates/product_cards_fast_v4_candidate_rollback.sql','utf8'));
    await db.query("notify pgrst, 'reload schema'");
    assert.equal((await db.query("select to_regclass('public."+v4+"')::text name")).rows[0].name,null);
    const r=await read(v3);valid(r);assert.equal(sha(r.rows),digest);
    let gone=false;for(let i=0;i<40;i++){const r=await read(v4);if(r.status===404){gone=true;break;}await wait(250);}
    assert.ok(gone,'local schema cache still exposes removed candidate');
  });
  report.status='pass';
}catch(e){
  report.status='fail';let message=String(e.message).slice(0,1500);for(const secret of secrets)if(secret)message=message.replaceAll(secret,'[redacted]');
  report.error=message;console.error(message);process.exitCode=1;
}finally{
  await db?.end().catch(()=>{});
  if(started){try{cli(['stop','--workdir',work,'--no-backup']);}catch{report.cleanup='runner_teardown_required';process.exitCode=1;}}
  if(work)await rm(work,{recursive:true,force:true});
  await mkdir(resolve('runtime-results'),{recursive:true});
  await writeFile(out,JSON.stringify(report,null,2)+'\n');
}
