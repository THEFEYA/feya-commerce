/** Independent library evaluation, never a deployable service. One ephemeral Supabase.
 * Real Auth.js core and published Supabase adapter; real PostgreSQL and PostgREST.
 * No cloud credentials, real customer data, SMTP, or storefront route changes.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomBytes} from 'node:crypto';
import pg from 'pg';
import {Auth} from '@auth/core';
import {SupabaseAdapter} from '@auth/supabase-adapter';
import {createClient} from '@supabase/supabase-js';
import {proveOtp} from './otp-proof.mjs';
import {proveSharedApplication} from './shared-app-proof.mjs';

const out=resolve('customer-shared-auth-results');
const report={contract:'feya_shared_auth_candidate_v1',commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),production_connected:false,external_email_sent:false,provider:'authjs_email_link_candidate',checks:[],limitations:['Real library, local database, actual Next and HTTPS Chromium proof; synthetic catalog and Gmail capture.','Mail capture in memory through local-only transport; no hosted delivery.','Email-link reference plus six-digit OTP service and actual preview route proof.','OTP prototype adds persistent rate limits and keyed session digests; no production schema exposure or release.']};
const cleanEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(SUPABASE_|NEXT_PUBLIC_|FEYA_|AUTH_|OPENAI_|GOOGLE_|VERCEL_|MAILPIT_|SMTP_)/.test(k))));
const base='https://customer-preview.example.test',path='/api/customer/auth';
const SESSION='__Secure-feya-customer-session-v2',CSRF='__Secure-feya-customer-csrf-v2',CALLBACK='__Secure-feya-customer-callback-v2';
const emails=['first@example.test','second@example.test','expiry@example.test'];
const P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
const issuer='authjs:email-v1';
let work,db,started=false;
function cli(args){return execFileSync('supabase',args,{encoding:'utf8',env:cleanEnv,maxBuffer:20*1024*1024,timeout:600000,stdio:['ignore','pipe','pipe']});}
function local(raw,protocols,port){const u=new URL(raw);assert.ok(['127.0.0.1','localhost'].includes(u.hostname));assert.ok(protocols.includes(u.protocol));assert.equal(u.port,String(port));return u;}
async function check(name,fn){try{await fn();report.checks.push({name,status:'pass'});console.log('PASS '+name);}catch(e){const line=String(e?.stack||'').split('\n').find(x=>x.includes('proof.mjs:'))?.match(/[a-z-]*proof\.mjs:\d+:\d+/)?.[0]||null;const detail={name:typeof e?.name==='string'?e.name:'Error',line,...(typeof e?.actual==='number'?{actual:e.actual}:{}),...(typeof e?.expected==='number'?{expected:e.expected}:{})};report.checks.push({name,status:'fail',detail});console.error('FAIL '+name+' '+JSON.stringify(detail));throw Error('Proof failed: '+name);}}
function ok(result){assert.equal(Boolean(result.error),false,'Local RPC failed');return result.data;}
function cookieHeader(jar){return [...jar].map(([k,v])=>k+'='+v).join('; ');}
function updateJar(jar,response){
 for(const set of response.headers.getSetCookie()){
  const pair=set.split(';')[0],i=pair.indexOf('='),name=pair.slice(0,i),val=pair.slice(i+1);
  if(!val||/;\s*max-age=0(?:;|$)/i.test(set))jar.delete(name);else jar.set(name,val);
 }
}
await mkdir(out,{recursive:true});
try{
 assert.equal(process.env.CI,'true');assert.ok(!process.env.VERCEL&&!process.env.SUPABASE_ACCESS_TOKEN&&!process.env.SUPABASE_SERVICE_ROLE_KEY,'No cloud credentials');
 execFileSync('docker',['info'],{stdio:'ignore'});
 work=await mkdtemp(join(tmpdir(),'feya-shared-auth-'));
 cli(['init','--workdir',work,'--yes']);
 const configFile=join(work,'supabase/config.toml');
 let config=(await readFile(configFile,'utf8')).replace(/^project_id = .*$/m,'project_id = "feya-shared-auth-candidate"');
 const apiSection=/^\[api\]\s*\n[\s\S]*?(?=^\[)/m;
 assert.match(config.match(apiSection)?.[0]||'',/^schemas\s*=/m);
 config=config.replace(apiSection,section=>section.replace(/^schemas\s*=.*$/m,'schemas = ["public", "graphql_public", "next_auth"]'));
 // Legacy signup stays closed. Existing Auth remains present and unchanged by the candidate.
 const authSection=/^\[auth\]\s*\n[\s\S]*?(?=^\[)/m;
 assert.match(config.match(authSection)?.[0]||'',/^enable_signup\s*=/m);
 config=config.replace(authSection,section=>section.replace(/^enable_signup\s*=.*$/m,'enable_signup = false'));
 await writeFile(configFile,config);
 await mkdir(join(work,'supabase/migrations'),{recursive:true});
 for(const [name,source] of [
  ['20261208000000_legacy_fixture.sql',null],
  ['20261208000100_hosted_candidate.sql','supabase/customer-shared/hosted_install_candidate_v1.sql']
 ]){
  const contents=source?await readFile(source,'utf8'):"create table public.feya_pay_orders_v1(id uuid primary key);grant select on public.feya_pay_orders_v1 to authenticated;insert into public.feya_pay_orders_v1 values ('44444444-4444-4444-8444-444444444444');";
  await writeFile(join(work,'supabase/migrations',name),contents);
 }
 started=true;cli(['start','--workdir',work,'--exclude','realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor']);
 const status=JSON.parse(cli(['status','--workdir',work,'-o','json']));
 const api=status.API_URL||status.api_url,anon=status.ANON_KEY||status.anon_key,service=status.SERVICE_ROLE_KEY||status.service_role_key,dbURL=status.DB_URL||status.db_url;
 local(api,['http:'],54321);local(dbURL,['postgresql:','postgres:'],54322);assert.ok(anon&&service);
 db=new pg.Client({connectionString:dbURL,statement_timeout:20000,connectionTimeoutMillis:5000});await db.connect();
 const adapter=SupabaseAdapter({url:api,secret:service});
 const trusted=createClient(api,service,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const guest=createClient(api,anon,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const mailbox=new Map(),events=[];
 const configAuth={
  basePath:path,trustHost:true,useSecureCookies:true,secret:randomBytes(32).toString('base64url'),adapter,
  providers:[{id:'email',type:'email',name:'Email',from:'fixture@example.test',maxAge:300,
   async sendVerificationRequest({identifier,url}){assert.ok(emails.includes(identifier));assert.equal(new URL(url).origin,base);mailbox.set(identifier,url);}
  }],
  session:{strategy:'database',maxAge:3600,updateAge:600},
  cookies:{
   sessionToken:{name:SESSION,options:{httpOnly:true,secure:true,sameSite:'lax',path:'/api/customer'}},
   csrfToken:{name:CSRF,options:{httpOnly:true,secure:true,sameSite:'lax',path:'/api/customer'}},
   callbackUrl:{name:CALLBACK,options:{httpOnly:true,secure:true,sameSite:'lax',path:'/api/customer'}}
  },
  callbacks:{
   async signIn({user}){return emails.includes(user.email);},
   async session({session,user}){assert.ok(user.emailVerified);return {expires:session.expires,user:{email:user.email}};}
  },
  logger:{error(e){events.push({type:'error',name:e.name});},warn(code){events.push({type:'warn',code});},debug(){}}
 };
 async function call(jar,route,{method='GET',fields}={}){
  const url=new URL(route,base);assert.equal(url.origin,base);assert.ok(url.pathname.startsWith(path+'/'));
  const headers=new Headers({cookie:cookieHeader(jar)});
  if(fields)headers.set('content-type','application/x-www-form-urlencoded');
  const response=await Auth(new Request(url,{method,headers,...(fields?{body:new URLSearchParams(fields)}:{})}),configAuth);
  updateJar(jar,response);return response;
 }
 async function csrf(jar){const r=await call(jar,path+'/csrf');assert.equal(r.status,200);const j=await r.json();assert.ok(j.csrfToken);return j.csrfToken;}
 async function start(jar,email){
  const csrfToken=await csrf(jar);
  const r=await call(jar,path+'/signin/email',{method:'POST',fields:{csrfToken,email,callbackUrl:base+'/account'}});
  assert.ok([302,303].includes(r.status));return r;
 }
 async function session(jar){
  const r=await call(jar,path+'/session');assert.equal(r.status,200);return r.json();
 }
 async function identity(jar){
  const token=jar.get(SESSION);if(!token)return null;
  const found=await adapter.getSessionAndUser(decodeURIComponent(token));
  if(!found||found.session.expires.valueOf()<=Date.now()||!found.user.emailVerified||!emails.includes(found.user.email))return null;
  return {issuer,subject:found.user.id,email:found.user.email};
 }
 async function saved(jar,action,ids){
  const who=await identity(jar);if(!who)throw Error('sign_in_required');
  const p={p_issuer:who.issuer,p_subject:who.subject};
  if(action==='resolve')return ok(await trusted.rpc('feya_customer_shared_resolve_v1',p));
  if(action==='read')return ok(await trusted.rpc('feya_customer_shared_saved_read_v1',p));
  return ok(await trusted.rpc('feya_customer_shared_saved_apply_v1',{...p,p_action:action,p_ids:ids}));
 }
 const A=new Map(),B=new Map(),G=new Map();
 await check('Mixed database: auth tables closed to anon/authenticated; legacy grants unchanged',async()=>{
  const q=(await db.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='next_auth' and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity and c.relname in ('users','sessions','accounts','verification_tokens')")).rows[0];
  assert.equal(q.n,4);
  for(const role of ['anon','authenticated']){
   assert.equal((await db.query("select has_schema_privilege($1,'next_auth','usage') as visible",[role])).rows[0].visible,false);
   await db.query('set role '+role);
   await assert.rejects(()=>db.query('select * from next_auth.users'),/permission denied/i);
   await assert.rejects(()=>db.query('select * from next_auth.sessions'),/permission denied/i);
   await assert.rejects(()=>db.query('select * from next_auth.verification_tokens'),/permission denied/i);
   await db.query('reset role');
  }
  assert.equal(Boolean((await guest.schema('next_auth').from('users').select('id')).error),true);
  assert.equal(Boolean((await guest.rpc('feya_customer_shared_saved_read_v1',{p_issuer:issuer,p_subject:'arbitrary'})).error),true);
  assert.equal((await db.query("select has_table_privilege('authenticated','public.feya_pay_orders_v1','select') as yes")).rows[0].yes,true);
 });
 await check('CSRF and allowlist reject invalid requests without creating users or mail',async()=>{
  const bad=await call(G,path+'/signin/email',{method:'POST',fields:{email:emails[0],callbackUrl:base+'/account',csrfToken:'bad'}});
  assert.ok(!mailbox.has(emails[0]));assert.ok([302,303,400,403].includes(bad.status));
  await start(G,'denied@example.test');assert.equal(mailbox.size,0);
  assert.equal((await db.query('select count(*)::int n from next_auth.users')).rows[0].n,0);
  assert.equal(await session(G),null);
 });
 async function login(jar,email){
  await start(jar,email);const url=mailbox.get(email);assert.ok(url);
  const raw=new URL(url).searchParams.get('token');assert.ok(raw&&raw.length>=32);
  const stored=(await db.query('select token from next_auth.verification_tokens where identifier=$1',[email])).rows;
  assert.equal(stored.length,1);assert.notEqual(stored[0].token,raw,'Verification token stored in plaintext');
  const wrong=new URL(url);wrong.searchParams.set('token','invalid');
  const wrongJar=new Map();await call(wrongJar,wrong.href);assert.equal(await session(wrongJar),null);
  const response=await call(jar,url);assert.equal(new URL(response.headers.get('location'),base).origin,base);
  const sessionSet=response.headers.getSetCookie().find(s=>s.startsWith(SESSION+'='));
  assert.ok(sessionSet,'Session cookie missing');for(const pattern of [/;\s*HttpOnly/i,/;\s*Secure/i,/;\s*SameSite=Lax/i,/;\s*Path=\/api\/customer(?:;|$)/i])assert.match(sessionSet,pattern);
  assert.ok(!/;\s*Domain=/i.test(sessionSet));
  assert.equal((await session(jar)).user.email,email);
  const current=await identity(jar);assert.ok(current?.subject&&current.email===email);
  // Replaying the same link in a different cookie jar cannot create a session.
  const replay=new Map();await call(replay,url);assert.equal(await session(replay),null);
  return current;
 }
 let a,b;
 await check('First email-link identity, verified email and independent database cookie; replay denied',async()=>{a=await login(A,emails[0]);});
 await check('Second independent identity, no writes into legacy auth.users',async()=>{b=await login(B,emails[1]);assert.notEqual(a.subject,b.subject);assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);});
 await check('Real service-only private gateway maps verified subjects and isolates saved looks',async()=>{
  const ai=await saved(A,'resolve'),bi=await saved(B,'resolve');assert.notEqual(ai,bi);assert.equal(await saved(A,'resolve'),ai);
  assert.deepEqual(await saved(A,'read'),[]);assert.deepEqual(await saved(B,'read'),[]);
  assert.deepEqual(await saved(A,'merge',[P,P]),[P]);assert.deepEqual(await saved(B,'read'),[]);
  assert.deepEqual(await saved(B,'merge',[Q]),[Q]);assert.deepEqual(await saved(A,'read'),[P]);
  await assert.rejects(()=>saved(G,'read'),/sign_in_required/);
  const opaque=decodeURIComponent(A.get(SESSION));
  const rejected=await fetch(api+'/rest/v1/feya_pay_orders_v1?select=id',{headers:{apikey:anon,Authorization:'Bearer '+opaque}});
  assert.equal(rejected.ok,false,'An opaque customer cookie must not become a legacy API JWT');
  assert.deepEqual(await saved(A,'remove',[P]),[]);assert.deepEqual(await saved(B,'read'),[Q]);
 });
 await check('Expired verification link denied; atomic one-time adapter consumption',async()=>{
  const E=new Map();await start(E,emails[2]);const url=mailbox.get(emails[2]);assert.ok(url);
  await db.query("update next_auth.verification_tokens set expires=now()-interval '1 second' where identifier=$1",[emails[2]]);
  await call(E,url);assert.equal(await session(E),null);
  const token=randomBytes(32).toString('hex'),identifier='race@example.test';
  await adapter.createVerificationToken({identifier,token,expires:new Date(Date.now()+300000)});
  const consumed=await Promise.all([adapter.useVerificationToken({identifier,token}),adapter.useVerificationToken({identifier,token})]);
  assert.equal(consumed.filter(Boolean).length,1);
 });
 await check('Database session logout/revocation and expiry deny subsequent private reads',async()=>{
  const prior=new Map(A);const csrfToken=await csrf(A);
  const r=await call(A,path+'/signout',{method:'POST',fields:{csrfToken,callbackUrl:base+'/account'}});
  assert.ok([302,303].includes(r.status));assert.equal(await session(A),null);assert.equal(await session(prior),null);
  await assert.rejects(()=>saved(prior,'read'),/sign_in_required/);
  assert.equal((await session(B)).user.email,emails[1]);
  await db.query("update next_auth.sessions set expires=now()-interval '1 second' where \"userId\"=$1",[b.subject]);
  assert.equal(await session(B),null);await assert.rejects(()=>saved(B,'read'),/sign_in_required/);
  assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int n from public.feya_pay_orders_v1')).rows[0].n,1);
 });
 await proveOtp({db,adapter,trusted,guest,check,report});
 await proveSharedApplication({cleanEnv,api,anon,service,db,check,report});
 await check('Hosted candidate: scoped suspension preserves data and denies server RPC',async()=>{
  const before=(await db.query('select count(*)::int n from feya_customer_v1.identities')).rows[0].n;
  assert.ok(before>0);
  await db.query(await readFile('supabase/customer-shared/hosted_suspend_candidate_v1.sql','utf8'));
  const denied=await trusted.rpc('feya_customer_shared_saved_read_v1',{p_issuer:'authjs:otp-v1',p_subject:'fixture'});
  assert.ok(denied.error);
  assert.equal((await db.query('select count(*)::int n from feya_customer_v1.identities')).rows[0].n,before);
  assert.equal((await db.query('select count(*)::int n from public.feya_pay_orders_v1')).rows[0].n,1);
 });
 report.hosted_candidate_atomic_install_and_suspend=true;
 report.passed=true;
}catch(e){const detail={name:typeof e?.name==='string'?e.name:'Error',line:String(e?.stack||'').match(/[a-z-]*proof\.mjs:\d+:\d+/)?.[0]||null,...(typeof e?.actual==='number'?{actual:e.actual}:{}),...(typeof e?.expected==='number'?{expected:e.expected}:{})};report.failure=detail;console.error(String(e.message).startsWith('Proof failed:')?e.message:'Candidate setup/runtime failed '+JSON.stringify(detail));process.exitCode=1;}
finally{
 await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));
 if(db)await db.end().catch(()=>{});
 if(started&&work)try{cli(['stop','--workdir',work,'--no-backup']);}catch{}
 if(work)await rm(work,{recursive:true,force:true});
}
