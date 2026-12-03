// OWNER-APPROVED, one-off preview build benchmark. NEVER merge this branch.
// No public API endpoint; no data writes or secrets/payloads in logs.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {createClient} from '@supabase/supabase-js';

const branch='perf/catalog-v4-hosted-benchmark-20261203';
if(process.env.VERCEL!=='1'||process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!==branch){
  console.log('FEYA_HOSTED_CATALOG_BENCHMARK_SKIP: not the dedicated preview build');
  process.exit(0);
}
const expectedOrigin='https://ysnizcgzhdwdfdkjkhud.supabase.co';
const variants={v3:'feya_storefront_product_cards_fast_v3',v4:'feya_storefront_product_cards_fast_v4_candidate'};
const count=30;
const deadline=performance.now()+110000;
let calls=0;
let digest=null;
let failure='preflight';
let phase='preflight';
const results={v3:[],v4:[]};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function stats(values){
  const a=values.filter(x=>typeof x==='number'&&Number.isFinite(x)).sort((x,y)=>x-y);
  if(!a.length)return {n:0};
  const p=x=>Math.round(a[Math.ceil(a.length*x)-1]*100)/100;
  return {n:a.length,p50:p(.5),p95:p(.95),p99:p(.99),min:p(1/a.length),max:p(1)};
}
try{
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw Error('environment_missing');
  const origin=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
  if(origin!==expectedOrigin)throw Error('unexpected_project');
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const source=await readFile('lib/storefrontCardReadModelServer.ts','utf8');
  if(!source.includes("STOREFRONT_CARD_READ_MODEL_V1 = 'feya_storefront_product_cards_fast_v3'"))throw Error('reader_drift');
  const select=source.match(/const CARD_SELECT = \[([\s\S]*?)\]\.join\(','\)/)?.[1];
  if(!select)throw Error('select_drift');
  const columns=[...select.matchAll(/'([a-z0-9_]+)'/g)].map(m=>m[1]);
  if(columns.length!==41||new Set(columns).size!==41)throw Error('column_drift');
  async function sample(name){
    phase=name;
    if(performance.now()>deadline||calls>=64)throw Error('bounded_budget_exhausted');
    let requestCount=0,headersMs=null,gatewayMs=null;
    const started=performance.now();
    const client=createClient(origin,key,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      global:{fetch:async(input,init)=>{
        requestCount++;
        if(requestCount!==1||++calls>64)throw Error('unexpected_additional_fetch');
        const u=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
        if(u.origin!==expectedOrigin||u.pathname!=='/rest/v1/'+variants[name]||(init?.method||'GET').toUpperCase()!=='GET')throw Error('unexpected_target');
        const r=await fetch(input,{...init,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)});
        headersMs=performance.now()-started;
        const upstream=r.headers.get('x-envoy-upstream-service-time');
        gatewayMs=upstream&&/^[0-9]{1,5}$/.test(upstream)?Number(upstream):null;
        return r;
      }}
    });
    const {data,error,status}=await client.from(variants[name]).select(columns.join(',')).order('canonical_product_id',{ascending:true});
    const elapsed=performance.now()-started;
    if(error||status!==200||requestCount!==1)throw Error('read_failed_'+String(status||0)+'_'+(/^[0-9A-Z]{5}$/.test(error?.code||'')?error.code:'unknown'));
    if(!Array.isArray(data)||data.length!==207||new Set(data.map(x=>x.canonical_product_id)).size!==207||data.some(x=>Object.keys(x).length!==41||columns.some(k=>!(k in x))))throw Error('catalog_shape_mismatch');
    const json=JSON.stringify(data);
    const hash=createHash('sha256').update(json).digest('hex');
    if(digest===null)digest=hash;
    if(hash!==digest)throw Error('ordered_payload_mismatch_or_source_changed');
    const result={elapsed,headersMs,gatewayMs,bytes:Buffer.byteLength(json)};
    await wait(180);
    return result;
  }
  // Warm connections, then AB/BA interleaving. NO parallelism on production.
  for(let i=0;i<2;i++){await sample('v3');await sample('v4');}
  for(let i=0;i<count;i++){
    for(const name of (i%2?['v4','v3']:['v3','v4']))results[name].push(await sample(name));
  }
  const summarize=a=>({total_ms:stats(a.map(x=>x.elapsed)),headers_ms:stats(a.map(x=>x.headersMs)),gateway_ms:stats(a.map(x=>x.gatewayMs)),bytes:stats(a.map(x=>x.bytes))});
  const v3=summarize(results.v3),v4=summarize(results.v4);
  console.log('FEYA_HOSTED_CATALOG_BENCHMARK '+JSON.stringify({status:'pass',commit:process.env.VERCEL_GIT_COMMIT_SHA||null,source:'vercel_preview_build_to_hosted_postgrest',rows:207,columns:41,ordered_payload_match:true,requests:calls,errors:0,warmups_per_variant:2,v3,v4,p95_improvement_pct:Math.round((1-v4.total_ms.p95/v3.total_ms.p95)*1000)/10}));
}catch(e){
  // Never emit arbitrary error messages, URLs, headers, response bodies or keys.
  const code=String(e?.message||'');
  const safe=/^(environment_missing|unexpected_project|reader_drift|select_drift|column_drift|bounded_budget_exhausted|unexpected_additional_fetch|unexpected_target|catalog_shape_mismatch|ordered_payload_mismatch_or_source_changed|read_failed_[0-9]{1,3}_[A-Z0-9a-z]{1,7})$/.test(code)?code:'unexpected_error';
  console.log('FEYA_HOSTED_CATALOG_BENCHMARK '+JSON.stringify({status:'blocked',code:safe,phase,requests:calls,completed:{v3:results.v3.length,v4:results.v4.length}}));
  process.exitCode=1;
}
