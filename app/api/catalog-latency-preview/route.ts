// TEMPORARY, PROTECTED PREVIEW ONLY. NEVER MERGE.
// Exact branch/project/region/short TTL + high entropy hashed tickets.
// Do not log request URL, ticket, credentials or response body. No writes.
import 'server-only';
import {connection} from 'next/server';
import {createHash,timingSafeEqual} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {createClient} from '@supabase/supabase-js';

export const maxDuration=60;
const branch="perf/catalog-dublin-readonly-probe-20261203";
const project='prj_ePIymo4sUG33wrRjHBxWrSlaxPID';
const expires=1796313138036;
const tickets=["249722af018ac4b132626abb4cf4cad506dc35bb163e4b72d216d618f6c8b2a8","fb2854f067de447fc42d8b036590328c5041dbe827ac0bb079f12118fd6550b6","d2e6b00d3ede4605b8fa304f631c4c6b75dd8c6a6d7acb1862b20eeb131fae3a"] as const;
const used=new Set<number>(); // best-effort per isolate; short expiry and SSO are the access boundaries.
let active=false;
const origin='https://ysnizcgzhdwdfdkjkhud.supabase.co';
const columns=["canonical_product_id","seo_page_id","source_draft_id","approved_content_sha256","source_release_ref","product_slug","card_title","h1","seo_title","meta_description","product_type","material","color","currency","primary_image_url","primary_image_alt","secondary_image_url","hover_image_url","video_url","has_video","media_count","min_price","max_price","card_display_price_amount","category_label","world_label","canonical_color_label","color_options","parent_components_json","child_components_json","component_groups_json","component_values_json","sellable_component_values_json","event_values_json","style_values_json","persona_values_json","audience_values_json","material_values_json","membership_codes","facet_contract_version","facet_snapshot_hash"];
const select=columns.join(',');
const names={v3:'feya_storefront_product_cards_fast_v3',v4:'feya_storefront_product_cards_fast_v4_candidate'} as const;
type Variant=keyof typeof names;
type Sample={total_ms:number,headers_ms:number|null,upstream_ms:number|null,bytes:number};
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer'};
const deny=()=>new Response(null,{status:404,headers});
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
export function HEAD(){return deny();}
export async function GET(request:Request){
  await connection();
  if(process.env.VERCEL!=='1'||process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_PROJECT_ID!==project||process.env.VERCEL_GIT_COMMIT_REF!==branch||process.env.VERCEL_REGION!=='dub1'||Date.now()>=expires)return deny();
  const values=new URL(request.url).searchParams.getAll('ticket');
  if(values.length!==1||!(/^[a-f0-9]{64}$/).test(values[0]))return deny();
  const digest=createHash('sha256').update(values[0]).digest();
  const batch=tickets.findIndex(hash=>timingSafeEqual(digest,Buffer.from(hash,'hex')));
  if(batch<0||active||used.has(batch))return deny();
  used.add(batch);active=true;
  const samples:{v3:Sample[];v4:Sample[]}={v3:[],v4:[]};
  let calls=0,parityHash:string|null=null;
  const deadline=Math.min(Date.now()+45000,expires);
  let code='preflight';
  try{
    if(!process.env.SUPABASE_SERVICE_ROLE_KEY||!process.env.NEXT_PUBLIC_SUPABASE_URL||new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin!==origin)throw new Error('environment_mismatch');
    const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
    async function read(variant:Variant):Promise<Sample>{
      if(calls>=22||Date.now()>=deadline)throw new Error('budget_exhausted');
      let n=0,headerMs:number|null=null,upstreamMs:number|null=null;
      const start=performance.now();
      const client=createClient(origin,key!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:async(input,init)=>{
        n++;calls++;
        const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
        if(n!==1||calls>22||Date.now()>=deadline||url.origin!==origin||url.pathname!=='/rest/v1/'+names[variant]||(init?.method||'GET').toUpperCase()!=='GET')throw new Error('unexpected_request');
        const response=await fetch(input,{...init,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(Math.max(1,Math.min(4500,deadline-Date.now())))});
        headerMs=performance.now()-start;
        const upstream=response.headers.get('x-envoy-upstream-service-time');
        upstreamMs=upstream&&/^[0-9]{1,5}$/.test(upstream)?Number(upstream):null;
        return response;
      }}});
      const {data,error,status}=await client.from(names[variant]).select(select).order('canonical_product_id',{ascending:true});
      const total=performance.now()-start;
      if(error||status!==200||n!==1)throw new Error('read_failed');
      const raw:unknown=data;
      if(!Array.isArray(raw)||raw.length!==207||raw.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw new Error('shape_failed');
      const rows=raw as Record<string,unknown>[];
      if(new Set(rows.map(row=>row.canonical_product_id)).size!==207||rows.some(row=>Object.keys(row).length!==41||columns.some(c=>!(c in row))))throw new Error('shape_failed');
      const body=JSON.stringify(rows);
      const hash=createHash('sha256').update(body).digest('hex');
      if(parityHash===null)parityHash=hash;
      if(hash!==parityHash)throw new Error('parity_failed_or_source_changed');
      await wait(120);
      return {total_ms:Math.round(total*100)/100,headers_ms:headerMs,upstream_ms:upstreamMs,bytes:Buffer.byteLength(body)};
    }
    code='warmup';await read('v3');await read('v4');
    code='measured';
    for(let i=0;i<10;i++){
      const order:Variant[]=(i+batch)%2?['v4','v3']:['v3','v4'];
      for(const variant of order)samples[variant].push(await read(variant));
    }
    const result={status:'pass',batch:batch+1,region:process.env.VERCEL_REGION,commit:process.env.VERCEL_GIT_COMMIT_SHA,rows:207,columns:41,requests:calls,ordered_payload_match:true,errors:0,body_sha256:parityHash,samples};
    console.log('FEYA_DUBLIN_CATALOG_PROBE '+JSON.stringify(result));
    return Response.json(result,{headers});
  }catch(error){
    const reason=error instanceof Error&&/^(environment_mismatch|budget_exhausted|unexpected_request|read_failed|shape_failed|parity_failed_or_source_changed)$/.test(error.message)?error.message:'blocked';
    const result={status:'blocked',batch:batch+1,region:process.env.VERCEL_REGION,reason,phase:code,requests:calls,completed:{v3:samples.v3.length,v4:samples.v4.length}};
    console.warn('FEYA_DUBLIN_CATALOG_PROBE '+JSON.stringify(result));
    return Response.json(result,{status:503,headers});
  }finally{active=false;}
}
