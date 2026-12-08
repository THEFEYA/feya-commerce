/** Real Next.js + Chromium against one disposable DB; synthetic catalog and Gmail capture.
 * No cloud network, no real credentials, no production gate override.
 */
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createServer as httpServer,request as httpRequest} from 'node:http';
import {createServer as httpsServer} from 'node:https';
import {randomBytes} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
const host='feya-commerce-shared-fixture.vercel.app',base='https://'+host;
const SESSION='__Secure-feya-customer-session-v2',CHALLENGE='__Secure-feya-customer-challenge-v2';
const sessionPath='/api/customer/session',savedPath='/api/customer/saved-looks';
const emails=['browser-a@example.test','browser-b@example.test'];
const P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
async function listen(server,port){await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});}
async function close(server){if(server?.listening){server.closeAllConnections?.();await new Promise(ok=>server.close(ok));}}
function runBuild(env){return new Promise((ok,fail)=>{const p=spawn('npm',['run','build'],{env,stdio:['ignore','ignore','ignore']});p.once('error',()=>fail(Error('Shared app build launch failed')));p.once('exit',c=>c===0?ok():fail(Error('Shared app build failed')));});}
// Node fetch/Undici may replace Host with the loopback URL host. Use a raw
// local HTTP request to preserve the synthetic deployment host at the proxy boundary.
function requestLocal(path,{method='GET',origin,body}={}){
 return new Promise((ok,fail)=>{
  const payload=body===undefined?undefined:JSON.stringify(body);
  const headers={host,'x-forwarded-host':host,'x-forwarded-proto':'https','x-forwarded-port':'443',
   ...(origin?{origin}:{}),...(payload?{'content-type':'application/json','content-length':Buffer.byteLength(payload)}:{})};
  const q=httpRequest({hostname:'127.0.0.1',port:3101,path,method,headers,timeout:2000},r=>{
   let text='';r.setEncoding('utf8');r.on('data',chunk=>{text+=chunk;if(text.length>16384)q.destroy(Error('Probe response limit'));});
   r.on('end',()=>{let data=null;try{data=JSON.parse(text);}catch{}ok({status:r.statusCode,data});});
   r.on('error',fail);
  });
  q.on('timeout',()=>q.destroy(Error('Probe timeout')));q.on('error',fail);q.end(payload);
 });
}

async function api(page,path,body){
 return page.evaluate(async({path,body})=>{
  const r=await fetch(path,{...(body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),cache:'no-store',credentials:'same-origin'});
  return {status:r.status,cache:r.headers.get('cache-control'),data:await r.json()};
 },{path,body});
}
function expectResponse(r,status){assert.equal(r.status,status);assert.match(r.cache||'',/private.*no-store/);return r.data;}
function exactCookies(context,name){return context.cookies().then(all=>all.filter(c=>c.name===name));}
function validateCookie(c){assert.equal(c.domain,host);assert.equal(c.path,'/api/customer');assert.equal(c.httpOnly,true);assert.equal(c.secure,true);assert.equal(c.sameSite,'Strict');}
export async function proveSharedApplication({cleanEnv,api:local,anon,service,db,check,report}){
 assert.equal(new URL(local).origin,'http://127.0.0.1:54321');assert.ok(anon&&service);
 // Reset only synthetic pilot quota after previous service-level quota scenarios.
 await db.query('update next_auth.otp_global_limit set hour_count=0,day_count=0,hour_start=now(),day_start=now() where singleton');
 const mailbox=new Map();let mailServer,proxy,server,browser,dir;
 const contexts=[];
 const env={...cleanEnv,CI:'true',NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',
  NEXT_PUBLIC_SUPABASE_URL:'https://uvwxyzabcdefghijklmn.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'not-a-credential-commerce-anon',
  SUPABASE_SERVICE_ROLE_KEY:'not-a-credential-commerce-fixture',
  VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'customer/f1-isolated-auth-20261207',VERCEL_PROJECT_ID:'prj_ePIymo4sUG33wrRjHBxWrSlaxPID',VERCEL_URL:host,
  FEYA_CUSTOMER_AUTH_MODE:'shared-otp-v1',FEYA_CUSTOMER_PREVIEW_ENABLED:'false',FEYA_CUSTOMER_SHARED_ENABLED:'true',
  FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED:'true',FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED:'true',FEYA_CUSTOMER_SHARED_MAIL_VERIFIED:'true',
  FEYA_CUSTOMER_SHARED_SECRET:randomBytes(48).toString('base64url'),FEYA_CUSTOMER_PREVIEW_EMAILS:emails.join(','),FEYA_CUSTOMER_SAVED_LOOKS_ENABLED:'true',
  FEYA_CUSTOMER_GMAIL_SENDER:'sender@example.test',FEYA_CUSTOMER_GMAIL_CLIENT_ID:'fixture.apps.googleusercontent.com',FEYA_CUSTOMER_GMAIL_CLIENT_SECRET:'fixture-not-secret',FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:'fixture-not-a-refresh-token',
  FEYA_ADMIN_AUTH_REQUIRED:'true',FEYA_ADMIN_ALLOWED_USER_IDS:'44444444-4444-4444-8444-444444444444',
  FEYA_SEARCH_INDEXING_ENABLED:'false',FEYA_GSC_DAILY_ENABLED:'false',
  FEYA_TEST_SHARED_API:local,FEYA_TEST_SHARED_SERVICE:service,FEYA_TEST_SHARED_ANON:anon,
  NODE_OPTIONS:'--require='+resolve('tests/fixtures/customer-shared-auth/next-fetch-preload.cjs')
 };
 try{
  mailServer=httpServer(async(req,res)=>{
   try{
    if(req.method!=='POST'||req.url!=='/send')throw Error('Unexpected capture path');
    let body='';for await(const chunk of req){body+=chunk;if(body.length>16000)throw Error('Capture body limit');}
    const raw=Buffer.from(JSON.parse(body).raw,'base64url').toString('utf8');
    const email=raw.match(/^To: ([^\r\n]+)\r?$/m)?.[1],code=raw.match(/Your TheFEYA sign-in code is: (\d{6})\b/)?.[1];
    if(!email||!emails.includes(email)||!code||!raw.includes('From: TheFEYA <sender@example.test>'))throw Error('Invalid capture message');
    mailbox.set(email,{code,count:(mailbox.get(email)?.count||0)+1});
    res.writeHead(200,{'content-type':'application/json'});res.end('{"id":"synthetic"}');
   }catch{res.writeHead(400);res.end();}
  });await listen(mailServer,3103);
  await check('Shared Next: exact app build with isolated enabled preview gates',()=>runBuild(env));
  server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3101'],{env,stdio:'ignore'});
  await check('Shared Next: loopback deployment-host readiness with enabled session route',async()=>{
   let lastStatus=null,ready=false,enabled=false;
   for(let i=0;i<80;i++){
    if(server.exitCode!==null)break;
    try{const r=await requestLocal(sessionPath);lastStatus=r.status;enabled=r.data?.enabled===true;if(lastStatus===200&&enabled){ready=true;break;}}catch{}
    await delay(500);
   }
   report.next_ready_probe={ready,lastStatus,enabled,serverExitCode:server.exitCode};
   assert.equal(lastStatus,200,'Shared Next readiness HTTP status');
   assert.ok(ready,'Shared Next server did not enable the isolated session route');
  });
  dir=await mkdtemp(join(tmpdir(),'feya-shared-https-'));
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN='+host,'-addext','subjectAltName=DNS:'+host,'-keyout',join(dir,'key.pem'),'-out',join(dir,'cert.pem')],{stdio:'ignore'});
  proxy=httpsServer({key:await readFile(join(dir,'key.pem')),cert:await readFile(join(dir,'cert.pem'))},(req,res)=>{
   if(req.headers.host!==host){res.writeHead(421);res.end();return;}
   const upstream=httpRequest({hostname:'127.0.0.1',port:3101,method:req.method,path:req.url,headers:{...req.headers,host,'x-forwarded-host':host,'x-forwarded-proto':'https','x-forwarded-port':'443'}},reply=>{res.writeHead(reply.statusCode||502,reply.headers);reply.pipe(res);});
   upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.pipe(upstream);
  });await listen(proxy,3443);
  browser=await chromium.launch({headless:true,...(process.env.FEYA_TEST_BROWSER_CHANNEL==='chrome'?{channel:'chrome'}:{}),args:['--no-proxy-server','--host-resolver-rules=MAP '+host+':443 127.0.0.1:3443, MAP * ~NOTFOUND']});
  async function context(){
   const c=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900},serviceWorkers:'block'});contexts.push(c);
   await c.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===base||['data:','blob:'].includes(u.protocol)?route.continue():route.abort();});
   const page=await c.newPage();const response=await page.goto(base+'/account',{waitUntil:'domcontentloaded'});assert.equal(response?.status(),200);return {c,page};
  }
  let A,B,G;
  await check('Shared Next: real HTTPS Chromium navigation to approved account page',async()=>{
   A=await context();B=await context();G=await context();
   for(const {page} of [A,B,G]){await page.getByRole('heading',{name:'My account',exact:true}).waitFor();}
  });
  await check('Shared Next: HTTPS browser guest, origin/allowlist rejection, no arbitrary challenge',async()=>{
   assert.deepEqual(expectResponse(await api(G.page,sessionPath),200),{ok:true,enabled:true,customer:null});
   assert.equal((await api(G.page,savedPath)).status,401);
   assert.equal((await api(G.page,sessionPath,{action:'start',email:'denied@example.test'})).status,403);
   assert.equal((await api(G.page,sessionPath,{action:'verify',email:emails[0],code:'123456'})).status,400);
   assert.equal((await api(G.page,sessionPath,{action:'verify',email:emails[0],code:'123456',challenge:'arbitrary'})).status,400);
   const response=await requestLocal(sessionPath,{method:'POST',origin:'https://evil.example',body:{action:'start',email:emails[0]}});
   assert.equal(response.status,403);assert.equal(mailbox.size,0);
  });
  async function login(ctx,email){
   const {page,c}=ctx;
   const before=mailbox.get(email)?.count||0;
   await page.getByLabel('Email address',{exact:true}).fill(email);
   let pending=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await page.getByRole('button',{name:'Send sign-in code',exact:true}).click();
   const sent=await pending;assert.equal(sent.status(),200);assert.deepEqual(await sent.json(),{ok:true});
   const msg=mailbox.get(email);assert.ok(msg);assert.equal(msg.count,before+1);
   const ch=await exactCookies(c,CHALLENGE);assert.equal(ch.length,1);validateCookie(ch[0]);
   assert.equal((await exactCookies(c,SESSION)).length,0);
   const code=page.getByLabel('Verification code',{exact:true});
   await code.fill(msg.code==='000000'?'111111':'000000');
   pending=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await page.getByRole('button',{name:'Verify and sign in',exact:true}).click();assert.equal((await pending).status(),400);
   await code.fill(msg.code);pending=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await page.getByRole('button',{name:'Verify and sign in',exact:true}).click();
   const verified=await pending;assert.equal(verified.status(),200);assert.deepEqual(await verified.json(),{ok:true,customer:{email}});
   await page.getByText('Welcome back',{exact:true}).waitFor();
   const sessions=await exactCookies(c,SESSION);assert.equal(sessions.length,1);validateCookie(sessions[0]);
   assert.equal((await exactCookies(c,CHALLENGE)).length,0);
   assert.equal(await page.evaluate(()=>document.cookie.includes('__Secure-feya-customer')),false);
   assert.deepEqual(expectResponse(await api(page,sessionPath),200),{ok:true,enabled:true,customer:{email}});
   assert.equal((await api(page,sessionPath,{action:'start',email:emails[1]})).status,409);
   await page.reload({waitUntil:'domcontentloaded'});await page.getByText('Welcome back',{exact:true}).waitFor();
   return {session:sessions[0],challenge:ch[0],code:msg.code};
  }
  let a;
  await check('Shared Next: first browser OTP, real secure cookies, reload and replay rejection',async()=>{
   a=await login(A,emails[0]);
   const replay=await context();await replay.c.addCookies([a.challenge]);
   assert.equal((await api(replay.page,sessionPath,{action:'verify',email:emails[0],code:a.code})).status,400);
   assert.equal((await exactCookies(replay.c,SESSION)).length,0);
  });
  await check('Shared Next: second independent browser and no legacy admin session',async()=>{
   await login(B,emails[1]);
   assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);
   const status=await A.page.evaluate(async()=> (await fetch('/api/admin/seo-change-sets',{cache:'no-store',redirect:'manual'})).status);
   assert.ok(status===401||status===403,'Legacy admin was not denied');
   assert.deepEqual(expectResponse(await api(G.page,sessionPath),200),{ok:true,enabled:true,customer:null});
  });
  await check('Shared Next: explicit import, canonical catalog, isolated lists and same-account second device',async()=>{
   assert.deepEqual(expectResponse(await api(A.page,savedPath),200).items,[]);
   assert.deepEqual(expectResponse(await api(B.page,savedPath),200).items,[]);
   await A.page.evaluate(id=>localStorage.setItem('feya_saved_pieces_v1',JSON.stringify([{id,slug:'untrusted-slug',title:'Untrusted browser title',image:''}])),P);
   await A.page.reload({waitUntil:'domcontentloaded'});
   await A.page.getByRole('button',{name:'Import 1 browser piece'}).waitFor();
   assert.deepEqual(expectResponse(await api(A.page,savedPath),200).items,[]);
   const pending=A.page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===savedPath);
   await A.page.getByRole('button',{name:'Import 1 browser piece'}).click();assert.equal((await pending).status(),200);
   const items=expectResponse(await api(A.page,savedPath),200).items;assert.equal(items.length,1);assert.equal(items[0].piece.title,'Fixture first look');assert.equal(items[0].piece.slug,'fixture-first-look');
   assert.deepEqual(expectResponse(await api(B.page,savedPath),200).items,[]);
   assert.equal((await api(B.page,savedPath,{action:'merge',ids:[Q],customer_id:'44444444-4444-4444-8444-444444444444'})).status,400);
   assert.deepEqual(expectResponse(await api(B.page,savedPath,{action:'merge',ids:[Q]}),200).items.map(x=>x.id),[Q]);
   // Synthetic clock adjustment only to avoid waiting out the already proved cooldown.
   await db.query("update next_auth.otp_challenges set last_sent_at=now()-interval '61 seconds' where identifier=$1",[emails[0]]);
   const D=await context();await login(D,emails[0]);
   assert.deepEqual(expectResponse(await api(D.page,savedPath),200).items.map(x=>x.id),[P]);
   assert.deepEqual(expectResponse(await api(A.page,savedPath,{action:'remove',ids:[P]}),200).items,[]);
   assert.deepEqual(expectResponse(await api(D.page,savedPath),200).items,[]);
   assert.deepEqual(expectResponse(await api(B.page,savedPath),200).items.map(x=>x.id),[Q]);
  });
  await check('Shared Next: sign out revokes copied bearer; other customer remains signed in',async()=>{
   const pending=A.page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await A.page.getByRole('button',{name:'Sign out',exact:true}).click();assert.equal((await pending).status(),200);
   assert.equal((await exactCookies(A.c,SESSION)).length,0);
   assert.equal((await exactCookies(A.c,CHALLENGE)).length,0);
   assert.deepEqual(expectResponse(await api(A.page,sessionPath),200),{ok:true,enabled:true,customer:null});
   assert.equal((await api(A.page,savedPath)).status,401);
   await G.c.addCookies([a.session]);
   assert.equal((await api(G.page,savedPath)).status,401);
   assert.equal(expectResponse(await api(B.page,sessionPath),200).customer.email,emails[1]);
   assert.equal((await db.query('select count(*)::int n from public.feya_pay_orders_v1')).rows[0].n,1);
  });
  report.shared_next_browser_proof=true;
 }finally{
  for(const c of contexts)await c.close().catch(()=>{});
  if(browser)await browser.close();
  if(server){server.kill('SIGTERM');await delay(300);}
  await close(proxy);await close(mailServer);
  if(dir)await rm(dir,{recursive:true,force:true});
 }
}
