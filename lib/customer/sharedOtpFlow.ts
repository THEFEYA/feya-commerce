/**
 * Independent customer OTP service, not a public route.
 * Auth.js performs email-token verification and creates database sessions.
 * The application supplies an atomic challenge store and a verified mail sender.
 * Never expose internal Auth URLs, challenge secrets or session tokens in JSON.
 */
import {createHmac,randomBytes,randomInt} from 'node:crypto';
import {Auth,type AuthConfig} from '@auth/core';
import type {Adapter,AdapterSession,VerificationToken} from '@auth/core/adapters';

export const SHARED_CUSTOMER_ISSUER='authjs:otp-v1';
export const SHARED_CUSTOMER_SESSION='__Secure-feya-customer-session-v2';
export const SHARED_CUSTOMER_CHALLENGE='__Secure-feya-customer-challenge-v2';
export const SHARED_CUSTOMER_PATH='/api/customer';
const INTERNAL_PATH='/api/customer/internal-auth';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION=/^[A-Za-z0-9_-]{43}$/;
const HASH=/^[0-9a-f]{64}$/;
export function strictPilotEmail(raw:unknown){
 if(typeof raw!=='string')return null;
 const e=raw.trim().toLowerCase();
 return e.length<=254&&/^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(e)?e:null;
}
export interface OtpStore {
 reserve(identifier:string):Promise<string|null>;
 store(identifier:string,challenge:string,hash:string,expires:Date):Promise<boolean>;
 consume(identifier:string,challenge:string,hash:string):Promise<VerificationToken|null>;
 invalidate(identifier:string,challenge:string):Promise<boolean>;
}
export type SharedIdentity={issuer:typeof SHARED_CUSTOMER_ISSUER;subject:string;email:string};
export type OtpDelivery=(message:{email:string;code:string;expiresAt:Date})=>Promise<void>;
export type OtpOptions={adapter:Adapter;store:OtpStore;secret:string;origin:string;emails:ReadonlySet<string>;deliver:OtpDelivery};
export type StartResult={ok:true;challenge:string}|{ok:false;code:'not_available'|'try_later'|'email_unavailable'};
export type VerifyResult={ok:true;identity:SharedIdentity;sessionToken:string;expires:Date;sessionCookie:string}|{ok:false;code:'code_invalid'|'session_unavailable'};
function digest(secret:string,domain:string,value:string){return createHmac('sha256',secret).update(domain+'\0'+value).digest('hex');}
function validDate(value:unknown):value is Date{return value instanceof Date&&Number.isFinite(value.valueOf());}
function cookieValue(headers:Headers,name:string){
 const row=headers.getSetCookie().find(s=>s.startsWith(name+'='));
 if(!row)return null;
 try{const val=decodeURIComponent(row.split(';',1)[0].slice(name.length+1));return {value:val,header:row};}catch{return null;}
}

/** Store a keyed digest of the opaque library session bearer, not the bearer itself. */
export function hashCustomerSessions(adapter:Adapter,secret:string):Adapter{
 if(secret.length<32)throw Error('Independent customer secret required');
 const map=(raw:string)=>{if(!SESSION.test(raw))throw Error('Invalid customer session format');return digest(secret,'feya-customer-session-v2',raw);};
 if(!adapter.createSession||!adapter.getSessionAndUser||!adapter.updateSession||!adapter.deleteSession)throw Error('Database session adapter required');
 const create=adapter.createSession.bind(adapter),read=adapter.getSessionAndUser.bind(adapter),update=adapter.updateSession.bind(adapter),remove=adapter.deleteSession.bind(adapter);
 return {...adapter,
  async createSession(session){const raw=session.sessionToken;const result=await create({...session,sessionToken:map(raw)});return {...result,sessionToken:raw};},
  async getSessionAndUser(raw){if(!SESSION.test(raw))return null;const result=await read(map(raw));return result?{...result,session:{...result.session,sessionToken:raw}}:null;},
  async updateSession(session){const raw=session.sessionToken;const result=await update({...session,sessionToken:map(raw)});return result?{...result,sessionToken:raw}:result;},
  async deleteSession(raw){if(SESSION.test(raw))await remove(map(raw));}
 };
}

export function createSharedOtpFlow(options:OtpOptions){
 const {store,secret,emails,deliver}=options;
 const origin=new URL(options.origin);
 if(origin.protocol!=='https:'||origin.origin!==options.origin||origin.username||origin.password||secret.length<32||emails.size<1||emails.size>20||[...emails].some(e=>strictPilotEmail(e)!==e))throw Error('Invalid closed customer pilot configuration');
 const adapter=hashCustomerSessions(options.adapter,secret);
 const cookieOpts={httpOnly:true,secure:true,sameSite:'strict' as const,path:SHARED_CUSTOMER_PATH};
 const internal=(route:string)=>new URL(INTERNAL_PATH+route,origin);
 const account=new URL('/account',origin).href;
 const allowed=(e:string)=>emails.has(e);
 async function identity(raw:unknown):Promise<{identity:SharedIdentity;expires:Date}|null>{
  if(typeof raw!=='string'||!SESSION.test(raw))return null;
  const found=await adapter.getSessionAndUser!(raw);
  if(!found||!validDate(found.session.expires)||found.session.expires.valueOf()<=Date.now()||!validDate(found.user.emailVerified))return null;
  const email=strictPilotEmail(found.user.email);
  if(!email||!allowed(email)||!UUID.test(found.user.id))return null;
  return {identity:{issuer:SHARED_CUSTOMER_ISSUER,subject:found.user.id,email},expires:found.session.expires};
 }
 function config(email:string,challenge:string,phase:'start'|'verify',capture?:OtpDelivery):AuthConfig{
  const challengeSecret=digest(secret,'feya-customer-otp-v1',challenge);
  const phaseAdapter:Adapter={...adapter,
   async createVerificationToken(value){
    if(phase!=='start'||value.identifier!==email||!HASH.test(value.token)||!validDate(value.expires)||!await store.store(email,challenge,value.token,value.expires))throw Error('OTP storage refused');
    return value;
   },
   async useVerificationToken(value){
    if(phase!=='verify'||value.identifier!==email||!HASH.test(value.token))return null;
    return store.consume(email,challenge,value.token);
   }
  };
  return {
   basePath:INTERNAL_PATH,trustHost:true,useSecureCookies:true,secret,adapter:phaseAdapter,
   providers:[{id:'email',type:'email',name:'Email',from:'no-reply@example.test',maxAge:300,secret:challengeSecret,
    normalizeIdentifier(input){const e=strictPilotEmail(input);if(e!==email)throw Error('Unexpected identifier');return e;},
    generateVerificationToken(){return String(randomInt(0,1000000)).padStart(6,'0');},
    async sendVerificationRequest({identifier,token,expires}){
     if(phase!=='start'||identifier!==email||!/^\d{6}$/.test(token)||!validDate(expires)||!capture)throw Error('Unexpected delivery request');
     await capture({email,code:token,expiresAt:expires});
    }
   }],
   session:{strategy:'database',maxAge:3600,updateAge:600,generateSessionToken:()=>randomBytes(32).toString('base64url')},
   cookies:{
    sessionToken:{name:SHARED_CUSTOMER_SESSION,options:cookieOpts},
    csrfToken:{name:'__Secure-feya-customer-csrf-v2',options:cookieOpts},
    callbackUrl:{name:'__Secure-feya-customer-callback-v2',options:cookieOpts}
   },
   callbacks:{
    async signIn({user}){return strictPilotEmail(user.email)===email&&allowed(email);},
    async redirect(){return account;},
    async session({session,user}){return {expires:session.expires,user:{email:user.email}};}
   },
   // Library errors can contain the internal verification URL. Never log them.
   logger:{error(){},warn(){},debug(){}}
  };
 }
 async function start(rawEmail:unknown):Promise<StartResult>{
  const email=strictPilotEmail(rawEmail);
  if(!email||!allowed(email))return {ok:false,code:'not_available'};
  let challenge:string|null=null;
  try{
   challenge=await store.reserve(email);
   if(!challenge)return {ok:false,code:'try_later'};
   if(!UUID.test(challenge))throw Error('Invalid challenge id');
   let message:Parameters<OtpDelivery>[0]|undefined;
   const cfg=config(email,challenge,'start',async m=>{message=m;});
   // The public wrapper enforces Origin. The library still validates its own CSRF.
   const csrf=await Auth(new Request(internal('/csrf')),cfg);
   const payload=await csrf.json() as {csrfToken?:unknown};
   const csrfCookie=cookieValue(csrf.headers,'__Secure-feya-customer-csrf-v2');
   if(csrf.status!==200||typeof payload.csrfToken!=='string'||!csrfCookie)throw Error('Auth CSRF unavailable');
   const request=new Request(internal('/signin/email'),{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',cookie:'__Secure-feya-customer-csrf-v2='+encodeURIComponent(csrfCookie.value)},body:new URLSearchParams({email,csrfToken:payload.csrfToken,callbackUrl:account})});
   const result=await Auth(request,cfg);
   const redirect=result.headers.get('location');
   if(![302,303].includes(result.status)||!redirect||new URL(redirect,origin).pathname!==INTERNAL_PATH+'/verify-request'||!message)throw Error('OTP issue failed');
   // Auth.js has completed token persistence. Only now deliver the captured code.
   await deliver(message);
   return {ok:true,challenge};
  }catch{
   if(challenge)try{await store.invalidate(email,challenge);}catch{/* fail closed; expiry remains bounded */}
   return {ok:false,code:'email_unavailable'};
  }
 }
 async function verify(rawEmail:unknown,challenge:unknown,code:unknown):Promise<VerifyResult>{
  const email=strictPilotEmail(rawEmail);
  if(!email||!allowed(email)||typeof challenge!=='string'||!UUID.test(challenge)||typeof code!=='string'||!/^\d{6}$/.test(code))return {ok:false,code:'code_invalid'};
  let rawSession:string|undefined;
  try{
   const url=internal('/callback/email');url.search=new URLSearchParams({email,token:code,callbackUrl:account}).toString();
   // This URL is an in-process Request only, never a browser GET or network call.
   // Do not supply an existing session: account switching/linking is not implicit.
   const response=await Auth(new Request(url),config(email,challenge,'verify'));
   const cookie=cookieValue(response.headers,SHARED_CUSTOMER_SESSION);
   if(!cookie||!SESSION.test(cookie.value))return {ok:false,code:'code_invalid'};
   rawSession=cookie.value;
   const found=await identity(rawSession);
   if(!found||found.identity.email!==email){await adapter.deleteSession!(rawSession);return {ok:false,code:'code_invalid'};}
   return {ok:true,identity:found.identity,sessionToken:rawSession,expires:found.expires,sessionCookie:cookie.header};
  }catch{
   if(rawSession)try{await adapter.deleteSession!(rawSession);}catch{/* no token returned */}
   return {ok:false,code:'session_unavailable'};
  }
 }
 async function logout(raw:unknown){if(typeof raw==='string'&&SESSION.test(raw))await adapter.deleteSession!(raw);}
 return {start,verify,identity,logout};
}
