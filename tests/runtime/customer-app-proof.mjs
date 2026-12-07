/** Actual Next.js/browser proof against local Auth and synthetic commerce.
 * No application test bypass: only this test process routes reserved origins.
 */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const AUTH='https://abcdefghijklmnopqrst.supabase.co';
const COMMERCE='https://uvwxyzabcdefghijklmn.supabase.co';
const AUTH_KEY='sb_publishable_test_key_123456789';
const SERVICE_KEY='not-a-credential-commerce-fixture';
const emails=['first-app@example.test','second-app@example.test'];
const P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
const COOKIE='__Secure-feya-customer-v1',base='http://127.0.0.1:3101';
const sessionPath='/api/customer/session',savedPath='/api/customer/saved-looks';
async function json(response,status){assert.equal(response.status(),status,'Unexpected application response');assert.match(response.headers()['cache-control']||'',/private.*no-store/);return response.json();}
async function post(context,path,body,origin=base){return context.request.post(base+path,{data:body,headers:{Origin:origin}});}
async function blockRemote(context){await context.route('**/*',async route=>{
 const u=new URL(route.request().url());if(['127.0.0.1','localhost'].includes(u.hostname)||['data:','blob:'].includes(u.protocol))return route.continue();return route.abort();
});}
function ownCookie(c){return c.name===COOKIE||c.name.startsWith(COOKIE+'.');}
export async function verifyCustomerApplication({cleanEnv,api,anon,db,browser,mail,mailCode,runBuild,check}){
 assert.equal(new URL(api).origin,'http://127.0.0.1:54321');
 await db.query('insert into feya_customer_pilot.allowed_email(email) values($1),($2)',emails);
 const env={...cleanEnv,CI:'true',NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',
  NEXT_PUBLIC_SUPABASE_URL:COMMERCE,NEXT_PUBLIC_SUPABASE_ANON_KEY:'not-a-credential-commerce-anon',
  SUPABASE_SERVICE_ROLE_KEY:SERVICE_KEY,
  VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'customer/f1-isolated-auth-20261207',
  FEYA_CUSTOMER_PREVIEW_ENABLED:'true',FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED:'true',
  FEYA_CUSTOMER_AUTH_URL:AUTH,FEYA_CUSTOMER_AUTH_PUBLISHABLE_KEY:AUTH_KEY,FEYA_CUSTOMER_PREVIEW_EMAILS:emails.join(','),
  FEYA_CUSTOMER_SAVED_LOOKS_ENABLED:'true',
  FEYA_ADMIN_AUTH_REQUIRED:'true',FEYA_ADMIN_ALLOWED_USER_IDS:'44444444-4444-4444-8444-444444444444',
  FEYA_SEARCH_INDEXING_ENABLED:'false',FEYA_GSC_DAILY_ENABLED:'false',
  FEYA_TEST_CUSTOMER_LOCAL_AUTH:api,FEYA_TEST_CUSTOMER_LOCAL_ANON:anon,
  NODE_OPTIONS:'--require='+resolve('tests/runtime/customer-auth-fetch-preload.cjs')
 };
 let server;const contexts=[];
 async function context(){const c=await browser.newContext({viewport:{width:1280,height:900}});contexts.push(c);await blockRemote(c);return c;}
 try{
  await check('Build exact application with isolated enabled preview configuration',()=>runBuild(env));
  server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3101'],{env,stdio:'ignore'});
  let ready=false;for(let i=0;i<80;i++){try{if((await fetch(base+sessionPath,{signal:AbortSignal.timeout(2000)})).status===200){ready=true;break;}}catch{}await delay(500);}
  assert.ok(ready,'Enabled Next server unavailable');
  const A=await context(),B=await context(),G=await context();
  const pa=await A.newPage(),pb=await B.newPage();
  await check('App guest, invalid origin, unapproved email and anonymous saved looks rejected',async()=>{
   assert.deepEqual(await json(await G.request.get(base+sessionPath),200),{ok:true,enabled:true,customer:null});
   assert.equal((await post(G,sessionPath,{action:'start',email:emails[0]},'https://example.test')).status(),403);
   assert.equal((await post(G,sessionPath,{action:'start',email:'denied-app@example.test'})).status(),403);
   assert.equal((await G.request.get(base+savedPath)).status(),401);
  });
  async function login(ctx,page,email){
   await page.goto(base+'/account',{waitUntil:'domcontentloaded'});
   const button=page.getByRole('button',{name:'Send sign-in code',exact:true});await button.waitFor();
   await page.getByLabel('Email address',{exact:true}).fill(email);
   let response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await button.click();assert.equal((await response).status(),200);
   const token=await mailCode(mail,email),code=page.getByLabel('Verification code',{exact:true});
   await code.fill(token==='000000'?'111111':'000000');
   response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await page.getByRole('button',{name:'Verify and sign in',exact:true}).click();assert.equal((await response).status(),400);
   await code.fill(token);
   response=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await page.getByRole('button',{name:'Verify and sign in',exact:true}).click();
   const verified=await response;assert.equal(verified.status(),200);
   assert.deepEqual(await verified.json(),{ok:true,customer:{email}});
   await page.getByText('Welcome back',{exact:true}).waitFor();
   const cookies=(await ctx.cookies()).filter(ownCookie);assert.ok(cookies.length,'App did not establish customer cookie');
   for(const c of cookies){assert.equal(c.path,'/api/customer');assert.equal(c.httpOnly,true);assert.equal(c.secure,true);assert.equal(c.sameSite,'Strict');}
   assert.equal(await page.evaluate(()=>document.cookie.includes('__Secure-feya-customer-v1')),false);
   assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('sb-')||k.includes('customer-v1'))),false);
   assert.deepEqual(await json(await ctx.request.get(base+sessionPath),200),{ok:true,enabled:true,customer:{email}});
   assert.equal((await post(G,sessionPath,{action:'verify',email,code:token})).status(),400);
   await page.reload({waitUntil:'domcontentloaded'});await page.getByText('Welcome back',{exact:true}).waitFor();
   assert.deepEqual(await json(await ctx.request.get(base+sessionPath),200),{ok:true,enabled:true,customer:{email}});
  }
  await check('Browser A: email OTP, wrong/replay rejection, secure cookie and reload',()=>login(A,pa,emails[0]));
  await check('Browser B: independent OTP, cookie and reload',()=>login(B,pb,emails[1]));
  await check('No customer session enters legacy admin and guest remains anonymous',async()=>{
   assert.equal((await A.request.get(base+'/api/admin/seo-change-sets')).status(),401);
   assert.equal((await B.request.get(base+'/api/admin/seo-change-sets')).status(),401);
   assert.deepEqual(await json(await G.request.get(base+sessionPath),200),{ok:true,enabled:true,customer:null});
   assert.equal((await G.cookies()).filter(ownCookie).length,0);
  });
  await check('Explicit guest import uses catalog truth and private API ownership',async()=>{
   assert.deepEqual((await json(await A.request.get(base+savedPath),200)).items,[]);
   assert.deepEqual((await json(await B.request.get(base+savedPath),200)).items,[]);
   await pa.evaluate(id=>localStorage.setItem('feya_saved_pieces_v1',JSON.stringify([{id,slug:'untrusted-slug',title:'Untrusted browser title',image:''}])),P);
   await pa.reload({waitUntil:'domcontentloaded'});await pa.getByRole('button',{name:'Import 1 browser piece'}).waitFor();
   assert.deepEqual((await json(await A.request.get(base+savedPath),200)).items,[],'Local data imported without consent');
   let response=pa.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===savedPath);
   await pa.getByRole('button',{name:'Import 1 browser piece'}).click();assert.equal((await response).status(),200);
   const aa=await json(await A.request.get(base+savedPath),200);assert.equal(aa.items.length,1);assert.equal(aa.items[0].piece.title,'Fixture first look');assert.equal(aa.items[0].piece.slug,'fixture-first-look');
   assert.deepEqual((await json(await B.request.get(base+savedPath),200)).items,[]);
   assert.equal((await post(B,savedPath,{action:'merge',ids:[Q],customer_id:'44444444-4444-4444-8444-444444444444'})).status(),400);
   const bb=await json(await post(B,savedPath,{action:'merge',ids:[Q]}),200);assert.deepEqual(bb.items.map(i=>i.id),[Q]);
   assert.deepEqual((await json(await A.request.get(base+savedPath),200)).items.map(i=>i.id),[P]);
   const other=await A.newPage();await other.goto(base+'/account',{waitUntil:'domcontentloaded'});await other.getByText('Fixture first look',{exact:true}).waitFor();await other.close();
   assert.deepEqual((await json(await post(A,savedPath,{action:'remove',ids:[P]}),200)).items,[]);
   assert.deepEqual((await json(await B.request.get(base+savedPath),200)).items.map(i=>i.id),[Q]);
  });
  await check('Application logout clears cookie and protects private saved list',async()=>{
   const response=pa.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===sessionPath);
   await pa.getByRole('button',{name:'Sign out',exact:true}).click();assert.equal((await response).status(),200);
   await pa.getByRole('button',{name:'Send sign-in code',exact:true}).waitFor();
   assert.deepEqual(await json(await A.request.get(base+sessionPath),200),{ok:true,enabled:true,customer:null});
   assert.equal((await A.cookies()).filter(ownCookie).length,0);
   assert.equal((await A.request.get(base+savedPath)).status(),401);
   assert.equal((await json(await B.request.get(base+sessionPath),200)).customer.email,emails[1]);
  });
 }finally{
  for(const c of contexts)await c.close();
  if(server){server.kill('SIGTERM');await delay(500);}
 }
}
