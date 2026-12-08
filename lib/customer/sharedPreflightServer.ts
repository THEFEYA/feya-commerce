import 'server-only';
import type {NextRequest} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {json} from '@/lib/payments/access';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {sharedRequestTrusted,type SharedPreviewConfig} from './sharedPreviewPolicy';
import {customerOtpStore} from './sharedOtpStore';
import {preflightMailToken,preflightSchema,preflightSendTest,PREFLIGHT_SUBJECT} from './sharedPreflight';

function trustedClient(cfg:SharedPreviewConfig){
 // Existing privileged server role; never in browser, response or logs.
 return createClient(cfg.supabaseUrl,cfg.serviceRoleKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
export async function sharedPreflightGet(request:NextRequest,cfg:SharedPreviewConfig){
 if(!sharedRequestTrusted(request.headers,cfg,false))return json({ok:false,code:'same_origin_required'},403);
 try{
  const [schema,mail]=await Promise.all([preflightSchema(trustedClient(cfg)),preflightMailToken(cfg.gmail)]);
  return json({ok:true,preflight:'shared-otp-v1',host:new URL(cfg.origin).host,schema,
   mail:{...mail,allowlist_size:cfg.emails.size,sender_allowlisted:cfg.emails.has(cfg.gmail.sender)},checked_at:new Date().toISOString()});
 }catch{return json({ok:false,code:'preflight_unavailable'},503);}
}
export async function sharedPreflightPost(request:NextRequest,cfg:SharedPreviewConfig){
 if(!sharedRequestTrusted(request.headers,cfg,true))return json({ok:false,code:'same_origin_required'},403);
 try{
  const body=await readLimitedJson(request,512);
  if(!body||typeof body!=='object'||Array.isArray(body))return json({ok:false,code:'invalid_request'},400);
  const b=body as Record<string,unknown>;
  if(b.action!=='send_test'||Object.keys(b).length!==2)return json({ok:false,code:'invalid_request'},400);
  const result=await preflightSendTest(cfg,b.email,customerOtpStore(trustedClient(cfg)));
  if(!result.ok)return json(result,result.code==='not_available'?403:result.code==='try_later'?429:503);
  return json({ok:true,ref:result.ref,subject:PREFLIGHT_SUBJECT+' '+result.ref});
 }catch(e){return e instanceof BodyError?json({ok:false,code:'invalid_request'},e.status):json({ok:false,code:'preflight_unavailable'},503);}
}
