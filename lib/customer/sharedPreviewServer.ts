import 'server-only';
import {type NextRequest,type NextResponse} from 'next/server';
import {SupabaseAdapter} from '@auth/supabase-adapter';
import {createClient} from '@supabase/supabase-js';
import {json} from '@/lib/payments/access';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {customerCommand} from './customerPreviewPolicy';
import {sharedRequestTrusted,type SharedPreviewConfig} from './sharedPreviewPolicy';
import {createSharedOtpFlow,SHARED_CUSTOMER_SESSION,SHARED_CUSTOMER_CHALLENGE,SHARED_CUSTOMER_PATH} from './sharedOtpFlow';
import {customerOtpStore} from './sharedOtpStore';
import {createCustomerGmailDelivery} from './sharedGmailDelivery';
import {currentLookCards,normalizeSavedLookIds,savedLooksCommand,savedLooksProjection} from './savedLooksContract';

const cookieOptions={httpOnly:true,secure:true,sameSite:'strict' as const,path:SHARED_CUSTOMER_PATH};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function cookie(request:NextRequest,name:string){
 const values=request.cookies.getAll(name);
 return values.length===1?values[0].value:null;
}
function clear(response:NextResponse,name:string){response.cookies.set(name,'',{...cookieOptions,maxAge:0,expires:new Date(0)});}
function context(cfg:SharedPreviewConfig){
 // Privileged existing server role stays here, never in browser or a client JWT.
 const trusted=createClient(cfg.supabaseUrl,cfg.serviceRoleKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const flow=createSharedOtpFlow({adapter:SupabaseAdapter({url:cfg.supabaseUrl,secret:cfg.serviceRoleKey}),store:customerOtpStore(trusted),secret:cfg.secret,origin:cfg.origin,emails:cfg.emails,deliver:createCustomerGmailDelivery(cfg.gmail)});
 return {trusted,flow};
}
function inputError(e:unknown,code:string){return e instanceof BodyError?json({ok:false,code:'invalid_request'},e.status):json({ok:false,code},503);}

export async function sharedSessionGet(request:NextRequest,cfg:SharedPreviewConfig){
 if(!sharedRequestTrusted(request.headers,cfg,false))return json({ok:false,code:'same_origin_required'},403);
 try{
  const {flow}=context(cfg),current=await flow.identity(cookie(request,SHARED_CUSTOMER_SESSION));
  return json({ok:true,enabled:true,customer:current?{email:current.identity.email}:null});
 }catch{return json({ok:false,code:'session_unavailable'},503);}
}
export async function sharedSessionPost(request:NextRequest,cfg:SharedPreviewConfig){
 if(!sharedRequestTrusted(request.headers,cfg,true))return json({ok:false,code:'same_origin_required'},403);
 try{
  const command=customerCommand(await readLimitedJson(request,1024));
  if(!command)return json({ok:false,code:'invalid_request'},400);
  const {flow,trusted}=context(cfg),raw=cookie(request,SHARED_CUSTOMER_SESSION);
  if(command.action==='logout'){
   await flow.logout(raw);const response=json({ok:true});
   clear(response,SHARED_CUSTOMER_SESSION);clear(response,SHARED_CUSTOMER_CHALLENGE);return response;
  }
  // An authenticated customer must sign out explicitly before another identity is established.
  if(await flow.identity(raw))return json({ok:false,code:'already_signed_in'},409);
  if(command.action==='start'){
   const started=await flow.start(command.email);
   if(!started.ok)return json({ok:false,code:started.code},started.code==='try_later'?429:started.code==='not_available'?403:503);
   const response=json({ok:true});
   response.cookies.set(SHARED_CUSTOMER_CHALLENGE,started.challenge,{...cookieOptions,maxAge:300});
   return response;
  }
  // The challenge ID is accepted ONLY from the scoped HttpOnly cookie.
  const verified=await flow.verify(command.email,cookie(request,SHARED_CUSTOMER_CHALLENGE),command.code);
  if(!verified.ok)return json({ok:false,code:verified.code},verified.code==='code_invalid'?400:503);
  try{
   const {data,error}=await trusted.rpc('feya_customer_shared_resolve_v1',{p_issuer:verified.identity.issuer,p_subject:verified.identity.subject});
   if(error||typeof data!=='string'||!uuid.test(data))throw Error('Customer identity mapping unavailable');
   const response=json({ok:true,customer:{email:verified.identity.email}});
   response.cookies.set(SHARED_CUSTOMER_SESSION,verified.sessionToken,{...cookieOptions,expires:verified.expires});
   clear(response,SHARED_CUSTOMER_CHALLENGE);
   return response;
  }catch{
   try{await flow.logout(verified.sessionToken);}catch{/* never return the bearer */}
   return json({ok:false,code:'session_unavailable'},503);
  }
 }catch(e){return inputError(e,'session_unavailable');}
}

export async function sharedSavedGet(request:NextRequest,cfg:SharedPreviewConfig){
 if(!sharedRequestTrusted(request.headers,cfg,false))return json({ok:false,code:'same_origin_required'},403);
 try{
  const {flow,trusted}=context(cfg),current=await flow.identity(cookie(request,SHARED_CUSTOMER_SESSION));
  if(!current)return json({ok:false,code:'sign_in_required'},401);
  const {issuer,subject}=current.identity;
  const {data,error}=await trusted.rpc('feya_customer_shared_saved_read_v1',{p_issuer:issuer,p_subject:subject});
  const ids=normalizeSavedLookIds(data);
  if(error||!ids)return json({ok:false,code:'saved_looks_unavailable'},503);
  // Product pages only need membership: no catalog read, no titles or images.
  if(request.nextUrl.searchParams.get('view')==='ids')return json({ok:true,ids});
  const cards=ids.length?currentLookCards(await readCachedApprovedStorefrontCatalogV1()):new Map();
  return json({ok:true,items:savedLooksProjection(ids,cards)});
 }catch{return json({ok:false,code:'saved_looks_unavailable'},503);}
}
export async function sharedSavedPost(request:NextRequest,cfg:SharedPreviewConfig){
 if(!sharedRequestTrusted(request.headers,cfg,true))return json({ok:false,code:'same_origin_required'},403);
 try{
  const command=savedLooksCommand(await readLimitedJson(request,12000));
  if(!command)return json({ok:false,code:'invalid_request'},400);
  const {flow,trusted}=context(cfg),current=await flow.identity(cookie(request,SHARED_CUSTOMER_SESSION));
  if(!current)return json({ok:false,code:'sign_in_required'},401);
  const {issuer,subject}=current.identity;
  const cards=currentLookCards(await readCachedApprovedStorefrontCatalogV1());
  const ids=command.action==='merge'?command.ids.filter(id=>cards.has(id)):command.ids;
  const ignored=command.ids.length-ids.length;
  if(!ids.length)return json({ok:false,code:'no_current_products',ignored},409);
  const {data,error}=await trusted.rpc('feya_customer_shared_saved_apply_v1',{p_issuer:issuer,p_subject:subject,p_action:command.action,p_ids:ids});
  if(error)return json({ok:false,code:error.code==='22023'?'saved_looks_limit':'saved_looks_unavailable'},error.code==='22023'?409:503);
  const saved=normalizeSavedLookIds(data);
  if(!saved)return json({ok:false,code:'saved_looks_unavailable'},503);
  return json({ok:true,items:savedLooksProjection(saved,cards),ignored});
 }catch(e){return inputError(e,'saved_looks_unavailable');}
}
