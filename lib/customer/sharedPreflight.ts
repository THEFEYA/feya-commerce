/** F1a hosted preflight: evidence for the three operator attestations WITHOUT enabling customer login.
 * Dependency-injected and side-effect bounded; the server route supplies the service client and fetch.
 * Results are fixed status codes only: never credentials, tokens, Gmail ids, rows or message bodies.
 */
import {randomBytes} from 'node:crypto';
import type {SupabaseClient} from '@supabase/supabase-js';
import {strictPilotEmail} from './sharedOtpFlow.ts';
import {exchangeGmailSendToken,sendGmailPlainText} from './sharedGmailDelivery.ts';
import type {SharedPreviewConfig} from './sharedPreviewPolicy.ts';

export type PreflightCheck='ok'|'unexpected'|'error';
export const PREFLIGHT_SUBJECT='TheFEYA customer mail preflight';

/** Read-only: exposed auth schema reachable by the server role over the real Data API,
 * private customer schema still unexposed, and a service-only RPC executes without writing.
 */
export async function preflightSchema(client:SupabaseClient){
 let nextAuth:PreflightCheck='error',users:number|null=null;
 try{
  const r=await client.schema('next_auth').from('users').select('id',{count:'exact',head:true});
  if(!r.error&&typeof r.count==='number'){nextAuth='ok';users=r.count;}else nextAuth='unexpected';
 }catch{/* reported as error */}
 let privateSchema:PreflightCheck='error';
 try{
  const r=await client.schema('feya_customer_v1').from('identities').select('customer_id').limit(0);
  privateSchema=r.error?.code==='PGRST106'?'ok':'unexpected';
 }catch{/* reported as error */}
 let rpc:PreflightCheck='error';
 try{
  // Unknown subject: the invoker function must reach the private table and refuse, creating nothing.
  const r=await client.rpc('feya_customer_shared_saved_read_v1',{p_issuer:'authjs:preflight-v1',p_subject:'preflight-absent-subject'});
  rpc=r.error?.code==='42501'&&r.error.message==='customer_required'?'ok':'unexpected';
 }catch{/* reported as error */}
 return {next_auth_http:nextAuth,next_auth_users:users,private_schema_unexposed:privateSchema,service_rpc:rpc};
}

/** Refresh-token exchange only; sends nothing. */
export async function preflightMailToken(gmail:SharedPreviewConfig['gmail'],fetcher:typeof fetch=fetch){
 try{const r=await exchangeGmailSendToken(gmail,fetcher);return {token:'ok' as const,scope:r.scope};}
 catch(e){return {token:e instanceof Error&&/scope refused/.test(e.message)?'scope_refused' as const:'error' as const,scope:null};}
}

export type PreflightQuota={reserve(identifier:string):Promise<string|null>;invalidate(identifier:string,challenge:string):Promise<boolean>};
/** One fixed message without any code to an already approved pilot address.
 * Shares the durable OTP quota (60 s cooldown, 5/recipient/hour, 30/hour, 100/day);
 * the reserved challenge never receives a token hash and is invalidated immediately.
 */
export async function preflightSendTest(cfg:Pick<SharedPreviewConfig,'emails'|'gmail'>,recipient:unknown,quota:PreflightQuota,fetcher:typeof fetch=fetch){
 const to=strictPilotEmail(recipient);
 if(!to||to!==recipient||!cfg.emails.has(to))return {ok:false as const,code:'not_available' as const};
 const challenge=await quota.reserve(to);
 if(!challenge)return {ok:false as const,code:'try_later' as const};
 const ref=randomBytes(4).toString('hex');
 try{
  await sendGmailPlainText(cfg.gmail,{to,subject:PREFLIGHT_SUBJECT+' '+ref,lines:[
   'One-time operator delivery check for the closed TheFEYA customer pilot.',
   'This message contains no sign-in code. Reference: '+ref,'No action is needed.'
  ]},fetcher);
  return {ok:true as const,ref};
 }catch{return {ok:false as const,code:'email_unavailable' as const};}
 finally{try{await quota.invalidate(to,challenge);}catch{/* reserved row has no hash and expires in 5 minutes */}}
}
