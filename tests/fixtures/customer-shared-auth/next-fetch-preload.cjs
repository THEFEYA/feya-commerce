/* CI-only network boundary for the real shared-preview Next app. Never deployed or imported by app code. */
'use strict';
const COMMERCE='https://uvwxyzabcdefghijklmn.supabase.co';
const SERVICE_KEY='not-a-credential-commerce-fixture',ANON_KEY='not-a-credential-commerce-anon';
const local=new URL(process.env.FEYA_TEST_SHARED_API||'');
const service=process.env.FEYA_TEST_SHARED_SERVICE,anon=process.env.FEYA_TEST_SHARED_ANON;
if(process.env.VERCEL||process.env.CI!=='true'||local.origin!=='http://127.0.0.1:54321'||!service||!anon)throw Error('Isolated shared fixture required');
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
 if(url.origin===COMMERCE){
  const req=new Request(input,init),headers=new Headers(req.headers);
  const key=headers.get('apikey'),bearer=headers.get('authorization');
  if(req.method==='GET'&&url.pathname==='/rest/v1/feya_storefront_product_cards_fast_v3'){
   if(key!==SERVICE_KEY||bearer!=='Bearer '+SERVICE_KEY)throw Error('Unexpected catalog identity');
   return Response.json(rows,{headers:{'cache-control':'no-store'}});
  }
  const authTable=/^\/rest\/v1\/(?:users|sessions|accounts|verification_tokens)$/.test(url.pathname);
  const customerRpc=/^\/rest\/v1\/rpc\/feya_customer_(?:shared_(?:resolve|saved_read|saved_apply)|otp_(?:reserve|store|consume|invalidate))_v1$/.test(url.pathname);
  if((authTable||customerRpc)&&key===SERVICE_KEY&&bearer==='Bearer '+SERVICE_KEY){
   headers.set('apikey',service);headers.set('authorization','Bearer '+service);
   const body=['GET','HEAD'].includes(req.method)?undefined:await req.arrayBuffer();
   return original(local.origin+url.pathname+url.search,{method:req.method,headers,body,signal:req.signal,redirect:'error'});
  }
  // Old Auth is a distinct, anonymous local provider; never send customer bearer to it.
  if(url.pathname.startsWith('/auth/v1/')&&key===ANON_KEY){
   headers.set('apikey',anon);if(bearer==='Bearer '+ANON_KEY)headers.set('authorization','Bearer '+anon);
   const body=['GET','HEAD'].includes(req.method)?undefined:await req.arrayBuffer();
   return original(local.origin+url.pathname+url.search,{method:req.method,headers,body,signal:req.signal,redirect:'error'});
  }
  return Response.json({code:'42P01',message:'Outside isolated fixture'},{status:404});
 }
 if(url.href==='https://oauth2.googleapis.com/token'){
  const req=new Request(input,init);
  if(req.method!=='POST'||req.redirect!=='error')throw Error('Unexpected token request');
  const body=new URLSearchParams(await req.text());
  if(body.get('grant_type')!=='refresh_token'||body.get('client_id')!=='fixture.apps.googleusercontent.com'||body.get('refresh_token')!=='fixture-not-a-refresh-token')throw Error('Unexpected fixture authorization');
  return Response.json({access_token:'fixture-access-token-only',token_type:'Bearer',scope:'https://www.googleapis.com/auth/gmail.send'});
 }
 if(url.href==='https://gmail.googleapis.com/gmail/v1/users/me/messages/send'){
  const req=new Request(input,init);
  if(req.method!=='POST'||req.redirect!=='error'||req.headers.get('authorization')!=='Bearer fixture-access-token-only')throw Error('Unexpected mail request');
  return original('http://127.0.0.1:3103/send',{method:'POST',headers:{'content-type':'application/json'},body:await req.text(),signal:req.signal,redirect:'error'});
 }
 if(['127.0.0.1','localhost','[::1]'].includes(url.hostname)||['data:','blob:'].includes(url.protocol))return original(input,init);
 throw Error('External network blocked by shared fixture');
};
