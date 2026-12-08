/* Test-only transport, never imported by the application or used in deployment. */
'use strict';
const AUTH='https://abcdefghijklmnopqrst.supabase.co';
const COMMERCE='https://uvwxyzabcdefghijklmn.supabase.co';
const AUTH_KEY='sb_publishable_test_key_123456789'; // same synthetic placeholder as policy unit test
const SERVICE_KEY='not-a-credential-commerce-fixture';
const local=new URL(process.env.FEYA_TEST_CUSTOMER_LOCAL_AUTH||'');
if(local.origin!=='http://127.0.0.1:54321'||!process.env.FEYA_TEST_CUSTOMER_LOCAL_ANON)throw Error('Isolated customer fixture required');
if(process.env.VERCEL||process.env.CI!=='true')throw Error('Fixture is permitted only on isolated CI, not a deployment');
const localKey=process.env.FEYA_TEST_CUSTOMER_LOCAL_ANON;
const P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
const ids=[P,Q,...Array.from({length:205},(_,i)=>'30000000-0000-4000-8000-'+String(i+1).padStart(12,'0'))];
const rows=ids.map((id,i)=>({
 canonical_product_id:id,seo_page_id:id,source_draft_id:id,approved_content_sha256:'a'.repeat(64),source_release_ref:'synthetic-fixture',
 product_slug:i===0?'fixture-first-look':i===1?'fixture-second-look':'fixture-look-'+i,
 card_title:i===0?'Fixture first look':i===1?'Fixture second look':'Fixture look '+i,
 h1:'Fixture look '+i,seo_title:'Fixture look '+i,meta_description:'Synthetic catalog for isolated CI only',
 product_type:null,material:null,color:null,currency:'EUR',primary_image_url:'https://example.test/fixture.webp',
 primary_image_alt:null,secondary_image_url:null,hover_image_url:null,video_url:null,has_video:false,media_count:1,
 min_price:100,max_price:100,card_display_price_amount:100,category_label:null,world_label:null,canonical_color_label:null,color_options:[],
 parent_components_json:[],child_components_json:[],component_groups_json:[],component_values_json:[],sellable_component_values_json:[],
 event_values_json:[],style_values_json:[],persona_values_json:[],audience_values_json:[],material_values_json:[],
 membership_codes:[],facet_contract_version:'feya-storefront-facets-v4',facet_snapshot_hash:'b'.repeat(64)
}));
const original=globalThis.fetch;
globalThis.fetch=async(input,init)=>{
 const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 if(url.origin===AUTH){
  if(!(url.pathname.startsWith('/auth/v1/')||url.pathname.startsWith('/rest/v1/')))throw Error('Unapproved isolated Auth path');
  const req=new Request(input,init),headers=new Headers(req.headers);
  if(headers.get('apikey')!==AUTH_KEY)throw Error('Unexpected isolated Auth key');
  headers.set('apikey',localKey);
  if(headers.get('authorization')==='Bearer '+AUTH_KEY)headers.set('authorization','Bearer '+localKey);
  const body=['GET','HEAD'].includes(req.method)?undefined:await req.arrayBuffer();
  return original(local.origin+url.pathname+url.search,{method:req.method,headers,body,signal:req.signal,redirect:'error'});
 }
 if(url.origin===COMMERCE){
  const req=new Request(input,init);
  if(req.method==='GET'&&url.pathname==='/rest/v1/feya_storefront_product_cards_fast_v3'){
   if(req.headers.get('apikey')!==SERVICE_KEY||req.headers.get('authorization')!=='Bearer '+SERVICE_KEY)throw Error('Commerce fixture received an unexpected identity');
   return Response.json(rows,{headers:{'cache-control':'no-store'}});
  }
  return Response.json({code:'42P01',message:'Not part of isolated synthetic catalog'},{status:404});
 }
 if(['127.0.0.1','localhost','[::1]'].includes(url.hostname)||['data:','blob:'].includes(url.protocol))return original(input,init);
 throw Error('External network blocked by isolated customer fixture');
};
