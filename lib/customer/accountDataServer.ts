import 'server-only';
import type {NextRequest} from 'next/server';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {SupabaseAdapter} from '@auth/supabase-adapter';
import {json} from '@/lib/payments/access';
import {sha256} from '@/lib/payments/runtime';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {sharedRequestTrusted,type SharedPreviewConfig} from './sharedPreviewPolicy';
import {createSharedOtpFlow,SHARED_CUSTOMER_SESSION} from './sharedOtpFlow';
import {customerOtpStore} from './sharedOtpStore';
import {createCustomerGmailDelivery} from './sharedGmailDelivery';
import {accountOrders,isSampleOrdersEnabled,profileInput,receiptProofs,type AccountOrder} from './accountDataContract';
import {SAMPLE_ORDERS} from './sampleOrders';

function cookie(request:NextRequest,name:string){const v=request.cookies.getAll(name);return v.length===1?v[0].value:null;}
/** Server-verified identity only: issuer/subject/email never come from the request body. */
async function signedIn(request:NextRequest,cfg:SharedPreviewConfig){
 const trusted=createClient(cfg.supabaseUrl,cfg.serviceRoleKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const flow=createSharedOtpFlow({adapter:SupabaseAdapter({url:cfg.supabaseUrl,secret:cfg.serviceRoleKey}),store:customerOtpStore(trusted),secret:cfg.secret,origin:cfg.origin,emails:cfg.emails,deliver:createCustomerGmailDelivery(cfg.gmail)});
 const current=await flow.identity(cookie(request,SHARED_CUSTOMER_SESSION));
 return current?{trusted,identity:current.identity}:null;
}
type Handler=(ctx:NonNullable<Awaited<ReturnType<typeof signedIn>>>)=>Promise<Response>;
async function guarded(request:NextRequest,cfg:SharedPreviewConfig,mutation:boolean,run:Handler){
 if(!sharedRequestTrusted(request.headers,cfg,mutation))return json({ok:false,code:'same_origin_required'},403);
 try{
  const ctx=await signedIn(request,cfg);
  if(!ctx)return json({ok:false,code:'sign_in_required'},401);
  return await run(ctx);
 }catch(e){return e instanceof BodyError?json({ok:false,code:'invalid_request'},e.status):json({ok:false,code:'account_unavailable'},503);}
}
const who=(i:{issuer:string;subject:string})=>({p_issuer:i.issuer,p_subject:i.subject});

export const profileGet=(r:NextRequest,c:SharedPreviewConfig)=>guarded(r,c,false,async({trusted,identity})=>{
 const {data,error}=await trusted.rpc('feya_customer_profile_read_v1',who(identity));
 return error?json({ok:false,code:'account_unavailable'},503):json({ok:true,profile:data});
});
export const profilePost=(r:NextRequest,c:SharedPreviewConfig)=>guarded(r,c,true,async({trusted,identity})=>{
 const input=profileInput(await readLimitedJson(r,512));
 if(!input)return json({ok:false,code:'invalid_profile'},400);
 const {data,error}=await trusted.rpc('feya_customer_profile_write_v1',{...who(identity),p_display_name:input.display_name,p_measurement_unit:input.measurement_unit});
 if(error)return json({ok:false,code:error.code==='22023'?'invalid_profile':'account_unavailable'},error.code==='22023'?400:503);
 return json({ok:true,profile:data});
});
/** Real orders from the database (linked by receipt or matched to the verified email). On the protected review
 *  build only, labelled sample orders are appended for design review; they never reach the export or the database. */
async function readOrders(trusted:SupabaseClient,identity:{issuer:string;subject:string}):Promise<AccountOrder[]|null>{
 const {data,error}=await trusted.rpc('feya_customer_orders_read_v1',who(identity));
 const orders=error?null:accountOrders(data);
 return orders&&isSampleOrdersEnabled(process.env)?[...orders,...SAMPLE_ORDERS]:orders;
}
export const ordersGet=(r:NextRequest,c:SharedPreviewConfig)=>guarded(r,c,false,async({trusted,identity})=>{
 const orders=await readOrders(trusted,identity);
 return orders?json({ok:true,orders}):json({ok:false,code:'account_unavailable'},503);
});
/** Orders remembered by this browser (sent automatically after sign-in): possession of each receipt token + the verified session email. */
export const ordersPost=(r:NextRequest,c:SharedPreviewConfig)=>guarded(r,c,true,async({trusted,identity})=>{
 const body=await readLimitedJson(r,4096) as Record<string,unknown>|null;
 if(!body||typeof body!=='object'||body.action!=='claim'||Object.keys(body).length!==2)return json({ok:false,code:'invalid_request'},400);
 const proofs=receiptProofs(body.receipts);
 if(!proofs)return json({ok:false,code:'invalid_request'},400);
 let added=0;
 for(const proof of proofs){
  const {data,error}=await trusted.rpc('feya_customer_order_claim_v1',{...who(identity),p_email:identity.email,p_access_sha256:sha256(proof.access_token)});
  if(error)return json({ok:false,code:'account_unavailable'},503);
  if((data as {ok?:unknown})?.ok===true)added++;
 }
 const orders=await readOrders(trusted,identity);
 // Count only: never say which token, order or email did not match.
 return orders?json({ok:true,added,not_added:proofs.length-added,orders}):json({ok:false,code:'account_unavailable'},503);
});
export const privacyGet=(r:NextRequest,c:SharedPreviewConfig)=>guarded(r,c,false,async({trusted,identity})=>{
 const {data,error}=await trusted.rpc('feya_customer_privacy_export_v1',who(identity));
 if(error||!data)return json({ok:false,code:'account_unavailable'},503);
 const response=json({format:'thefeya-customer-export-v1',exported_at:new Date().toISOString(),email:identity.email,...(data as object)});
 response.headers.set('Content-Disposition','attachment; filename="thefeya-account-data.json"');
 return response;
});
export const privacyPost=(r:NextRequest,c:SharedPreviewConfig)=>guarded(r,c,true,async({trusted,identity})=>{
 const body=await readLimitedJson(r,256) as Record<string,unknown>|null;
 if(!body||body.action!=='request_deletion'||Object.keys(body).length!==1)return json({ok:false,code:'invalid_request'},400);
 const {data,error}=await trusted.rpc('feya_customer_privacy_deletion_request_v1',who(identity));
 return error?json({ok:false,code:'account_unavailable'},503):json({ok:true,request:data});
});
