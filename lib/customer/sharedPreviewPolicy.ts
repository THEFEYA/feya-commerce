/** Closed shared-project pilot. Operator attestations are not automatic security checks.
 * No request-derived issuer, database endpoint, or mail endpoint. Never send this config to a client.
 */
import {isCustomerReviewPreview,type CustomerPreviewEnv} from './customerPreviewPolicy.ts';
import {strictPilotEmail} from './sharedOtpFlow.ts';

export const SHARED_MODE='shared-otp-v1';
export const SHARED_PREVIEW_PROJECT='prj_ePIymo4sUG33wrRjHBxWrSlaxPID';
export const GMAIL_SEND_SCOPE='https://www.googleapis.com/auth/gmail.send';
function value(raw:string|undefined,min:number,max:number){return typeof raw==='string'&&raw.length>=min&&raw.length<=max&&!/\s/.test(raw)?raw:null;}
export function sharedCustomerPreviewConfig(env:CustomerPreviewEnv){
 if(env.FEYA_CUSTOMER_SHARED_ENABLED!=='true'
  ||env.FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED!=='true'||env.FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED!=='true'
  ||env.FEYA_CUSTOMER_SHARED_MAIL_VERIFIED!=='true')return null;
 return sharedPilotSettings(env);
}
/** Operator-only hosted preflight. It produces the evidence the three attestations require,
 * so it must NOT depend on them, and it never enables customer login or saved looks.
 */
export function sharedPreflightConfig(env:CustomerPreviewEnv){
 if(env.FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED!=='true')return null;
 return sharedPilotSettings(env);
}
/** Exact protected deployment and complete server credentials; no enable or attestation flag. */
function sharedPilotSettings(env:CustomerPreviewEnv){
 if(!isCustomerReviewPreview(env)||env.VERCEL_PROJECT_ID!==SHARED_PREVIEW_PROJECT||env.FEYA_CUSTOMER_AUTH_MODE!==SHARED_MODE
  ||env.FEYA_CUSTOMER_PREVIEW_ENABLED==='true')return null;
 const host=env.VERCEL_URL;
 if(!host||!/^feya-commerce-[a-z0-9-]+\.vercel\.app$/.test(host)||host.length>253)return null;
 const supabaseUrl=env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,'');
 if(!supabaseUrl||!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(supabaseUrl))return null;
 const serviceRoleKey=value(env.SUPABASE_SERVICE_ROLE_KEY,16,8192);
 const secret=env.FEYA_CUSTOMER_SHARED_SECRET;
 if(!serviceRoleKey||!secret||! /^[A-Za-z0-9_-]{43,128}$/.test(secret))return null;
 const raw=(env.FEYA_CUSTOMER_PREVIEW_EMAILS||'').split(',').map(s=>s.trim()).filter(Boolean);
 const normalized=raw.map(strictPilotEmail);
 if(!normalized.length||normalized.length>20||normalized.some(e=>!e))return null;
 const emails=new Set(normalized as string[]);
 const sender=strictPilotEmail(env.FEYA_CUSTOMER_GMAIL_SENDER);
 const clientId=value(env.FEYA_CUSTOMER_GMAIL_CLIENT_ID,12,512);
 const clientSecret=value(env.FEYA_CUSTOMER_GMAIL_CLIENT_SECRET,8,1024);
 const refreshToken=value(env.FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN,16,4096);
 if(!sender||!clientId||!clientId.endsWith('.apps.googleusercontent.com')||!clientSecret||!refreshToken)return null;
 return {origin:'https://'+host,supabaseUrl,serviceRoleKey,secret,emails,gmail:{sender,clientId,clientSecret,refreshToken}};
}
export type SharedPreviewConfig=NonNullable<ReturnType<typeof sharedPilotSettings>>;

/** Vercel's system deployment URL is the authority, not forwarded headers or body fields.
 * Exact Host and Origin also handle reverse proxies without trusting their protocol rewrite.
 */
export function sharedRequestTrusted(headers:Headers,config:Pick<SharedPreviewConfig,'origin'>,mutation:boolean){
 const origin=headers.get('origin'),site=headers.get('sec-fetch-site');
 return headers.get('host')===new URL(config.origin).host
  &&(mutation?origin===config.origin:origin===null||origin===config.origin)
  &&(!mutation||!site||site==='same-origin');
}
