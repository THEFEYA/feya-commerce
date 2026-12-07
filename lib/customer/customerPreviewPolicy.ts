/** F1a pilot. No customer session ever becomes a legacy/admin JWT.
 * The only enabled origin is the dedicated protected review branch.
 * Credentials are server-only. Never fall back to the commerce project's URL/key.
 */
export const CUSTOMER_REVIEW_BRANCH='customer/f1-isolated-auth-20261207';
export const CUSTOMER_SESSION_COOKIE='__Secure-feya-customer-v1';
export type CustomerPreviewEnv=Record<string,string|undefined>;
export function isCustomerReviewPreview(env:CustomerPreviewEnv){
 return env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF===CUSTOMER_REVIEW_BRANCH;
}
function hostedProjectOrigin(raw:string|undefined){
 if(!raw)return null;
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||!/^([a-z0-9]{20})\.supabase\.co$/.test(u.hostname)||u.port||u.username||u.password||u.search||u.hash||u.pathname!=='/')return null;
  return u.origin;
 }catch{return null;}
}
export function normalizeCustomerEmail(value:unknown){
 if(typeof value!=='string')return null;
 const email=value.trim().toLowerCase();
 return email.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)?email:null;
}
export function customerPreviewConfig(env:CustomerPreviewEnv){
 // The old isolated provider is never a fallback for a selected shared mode.
 if(env.FEYA_CUSTOMER_AUTH_MODE&&env.FEYA_CUSTOMER_AUTH_MODE!=='isolated-supabase')return null;
 // Operator attestation is mandatory; it is not a substitute for provider-side verification.
 if(!isCustomerReviewPreview(env)||env.FEYA_CUSTOMER_PREVIEW_ENABLED!=='true'||env.FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED!=='true')return null;
 const origin=hostedProjectOrigin(env.FEYA_CUSTOMER_AUTH_URL);
 const commerce=hostedProjectOrigin(env.NEXT_PUBLIC_SUPABASE_URL);
 const key=env.FEYA_CUSTOMER_AUTH_PUBLISHABLE_KEY?.trim();
 // A new publishable key is required; secret keys and legacy service keys are rejected.
 if(!origin||!commerce||origin===commerce||origin==='https://ysnizcgzhdwdfdkjkhud.supabase.co'||!key||!/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key))return null;
 const emails=new Set((env.FEYA_CUSTOMER_PREVIEW_EMAILS||'').split(',').map(normalizeCustomerEmail).filter((x):x is string=>x!==null));
 if(!emails.size)return null;
 return {origin,key,emails};
}
export function ownsCustomerCookie(name:string){
 return name===CUSTOMER_SESSION_COOKIE||new RegExp('^'+CUSTOMER_SESSION_COOKIE+'\\.\\d+$').test(name);
}
export function verifiedPreviewCustomer(user:unknown,emails:ReadonlySet<string>){
 if(!user||typeof user!=='object')return null;
 const u=user as {id?:unknown;email?:unknown;email_confirmed_at?:unknown;is_anonymous?:unknown};
 const email=normalizeCustomerEmail(u.email);
 if(typeof u.id!=='string'||!(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(u.id))||!email||!emails.has(email)||u.is_anonymous!==false||typeof u.email_confirmed_at!=='string'||!Number.isFinite(Date.parse(u.email_confirmed_at)))return null;
 return {id:u.id,email};
}
export type CustomerCommand={action:'start';email:string}|{action:'verify';email:string;code:string}|{action:'logout'};
export function customerCommand(input:unknown):CustomerCommand|null{
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const body=input as Record<string,unknown>;
 if(body.action==='logout'&&Object.keys(body).length===1)return {action:'logout'};
 const email=normalizeCustomerEmail(body.email);
 if(!email)return null;
 if(body.action==='start'&&Object.keys(body).length===2)return {action:'start',email};
 if(body.action==='verify'&&Object.keys(body).length===3&&typeof body.code==='string'&&/^\d{6}$/.test(body.code))return {action:'verify',email,code:body.code};
 return null;
}
