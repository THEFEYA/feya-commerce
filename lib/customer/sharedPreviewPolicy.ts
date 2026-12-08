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
function sharedPilotSettings(env:CustomerPreviewEnv){return sharedPilotCheck(env).config;}
/** Names of failing checks with a coarse reason only; never a value, length or prefix. */
function reason(raw:string|undefined,ok:boolean){return ok?null:!raw?'missing':/\s/.test(raw)?'whitespace':'format';}
export function sharedPilotCheck(env:CustomerPreviewEnv){
 const failed:string[]=[];
 const need=(name:string,why:string|null)=>{if(why)failed.push(name+':'+why);};
 need('deployment:preview-branch',isCustomerReviewPreview(env)?null:'mismatch');
 need('deployment:project',env.VERCEL_PROJECT_ID===SHARED_PREVIEW_PROJECT?null:'mismatch');
 need('FEYA_CUSTOMER_AUTH_MODE',env.FEYA_CUSTOMER_AUTH_MODE===SHARED_MODE?null:'mismatch');
 need('FEYA_CUSTOMER_PREVIEW_ENABLED',env.FEYA_CUSTOMER_PREVIEW_ENABLED==='true'?'must_not_be_true':null);
 const host=env.VERCEL_URL;
 const hostOk=!!host&&/^feya-commerce-[a-z0-9-]+\.vercel\.app$/.test(host)&&host.length<=253;
 need('deployment:VERCEL_URL',hostOk?null:'mismatch');
 const supabaseUrl=env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,'');
 const urlOk=!!supabaseUrl&&/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(supabaseUrl);
 need('NEXT_PUBLIC_SUPABASE_URL',reason(env.NEXT_PUBLIC_SUPABASE_URL,urlOk));
 const serviceRoleKey=value(env.SUPABASE_SERVICE_ROLE_KEY,16,8192);
 need('SUPABASE_SERVICE_ROLE_KEY',reason(env.SUPABASE_SERVICE_ROLE_KEY,!!serviceRoleKey));
 // Used only as an HMAC / Auth.js key, so any printable characters are acceptable (an owner may type
 // it in any keyboard layout); what matters is length. 43+ characters, no whitespace or control codes.
 const secret=env.FEYA_CUSTOMER_SHARED_SECRET;
 const secretChars=secret?[...secret].length:0;
 const secretOk=!!secret&&secretChars>=43&&secretChars<=512&&!/[\s\p{Cc}\p{Cf}]/u.test(secret);
 need('FEYA_CUSTOMER_SHARED_SECRET',secretOk?null:!secret?'missing':/\s/.test(secret)?'whitespace':secretChars<43?'too_short':secretChars>512?'too_long':'format');
 const raw=(env.FEYA_CUSTOMER_PREVIEW_EMAILS||'').split(',').map(s=>s.trim()).filter(Boolean);
 const normalized=raw.map(strictPilotEmail);
 const emailsOk=!!normalized.length&&normalized.length<=20&&!normalized.some(e=>!e);
 need('FEYA_CUSTOMER_PREVIEW_EMAILS',emailsOk?null:raw.length?'format':'missing');
 const sender=strictPilotEmail(env.FEYA_CUSTOMER_GMAIL_SENDER);
 need('FEYA_CUSTOMER_GMAIL_SENDER',reason(env.FEYA_CUSTOMER_GMAIL_SENDER,!!sender));
 const clientId=value(env.FEYA_CUSTOMER_GMAIL_CLIENT_ID,12,512);
 const clientIdOk=!!clientId&&clientId.endsWith('.apps.googleusercontent.com');
 need('FEYA_CUSTOMER_GMAIL_CLIENT_ID',reason(env.FEYA_CUSTOMER_GMAIL_CLIENT_ID,clientIdOk));
 const clientSecret=value(env.FEYA_CUSTOMER_GMAIL_CLIENT_SECRET,8,1024);
 need('FEYA_CUSTOMER_GMAIL_CLIENT_SECRET',reason(env.FEYA_CUSTOMER_GMAIL_CLIENT_SECRET,!!clientSecret));
 const refreshToken=value(env.FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN,16,4096);
 need('FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN',reason(env.FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN,!!refreshToken));
 if(failed.length||!host||!supabaseUrl||!serviceRoleKey||!secret||!sender||!clientId||!clientSecret||!refreshToken)return {config:null,failed};
 const emails=new Set(normalized as string[]);
 return {config:{origin:'https://'+host,supabaseUrl,serviceRoleKey,secret,emails,gmail:{sender,clientId,clientSecret,refreshToken}},failed};
}
/** Diagnostic names only for the operator, only on the exact review deployment with the preflight flag on. */
export function sharedPreflightDiagnostics(env:CustomerPreviewEnv){
 if(env.FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED!=='true'||!isCustomerReviewPreview(env)||env.VERCEL_PROJECT_ID!==SHARED_PREVIEW_PROJECT)return null;
 return sharedPilotCheck(env).failed;
}
export type SharedPreviewConfig=NonNullable<ReturnType<typeof sharedPilotCheck>['config']>;

/** Vercel's system deployment URL is the authority, not forwarded headers or body fields.
 * Exact Host and Origin also handle reverse proxies without trusting their protocol rewrite.
 */
export function sharedRequestTrusted(headers:Headers,config:Pick<SharedPreviewConfig,'origin'>,mutation:boolean){
 const origin=headers.get('origin'),site=headers.get('sec-fetch-site');
 return headers.get('host')===new URL(config.origin).host
  &&(mutation?origin===config.origin:origin===null||origin===config.origin)
  &&(!mutation||!site||site==='same-origin');
}
