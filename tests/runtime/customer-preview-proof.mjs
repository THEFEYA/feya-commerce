/** Customer-only proof on an ephemeral loopback stack. No linked projects, no external email,
 * no production reads or writes. Provider proof is separate from application cookie/session proof.
 */
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import pg from 'pg';
import {createClient} from '@supabase/supabase-js';
import {chromium} from 'playwright';
import {verifiedPreviewCustomer} from '../../lib/customer/customerPreviewPolicy.ts';

const out=resolve('customer-review-results');
const report={contract:'feya_customer_preview_proof_v1',commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),production_connected:false,external_email_sent:false,provider:'ephemeral_loopback',checks:[],limitations:['Legacy separate-provider reference only: local provider plus disabled layout. Historical enabled-browser HTTP 403 remains recorded; shared-project enabled proof is the candidate workflow.','Browser screenshots exercise the real disabled review state with synthetic data; not final owner approval.']};
const cleanEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(SUPABASE_|NEXT_PUBLIC_|FEYA_|OPENAI_|GOOGLE_|VERCEL_|MAILPIT_|SMTP_)/.test(k))));
const emails=['first@example.test','second@example.test'];
const denied='denied@example.test';
const P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
let work,db,browser,server,started=false;
function cli(args){return execFileSync('supabase',args,{encoding:'utf8',env:cleanEnv,maxBuffer:20*1024*1024,timeout:600000,stdio:['ignore','pipe','pipe']});}
function local(raw,protocols,port){const u=new URL(raw);assert.ok(['127.0.0.1','localhost'].includes(u.hostname),'Loopback required');assert.ok(protocols.includes(u.protocol),'Unexpected protocol');assert.equal(u.port,String(port),'Unexpected local port');return u;}
function setSection(config,name,values){
 const escape=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const re=new RegExp('^\\['+escape+'\\]\\s*\\n([\\s\\S]*?)(?=^\\[|$(?![\\s\\S]))','m');
 if(!re.test(config))return config+'\n['+name+']\n'+Object.entries(values).map(([k,v])=>k+' = '+v).join('\n')+'\n';
 return config.replace(re,(_,section)=>{
  let s=section;
  for(const [k,v] of Object.entries(values)){
   const r=new RegExp('^'+k+'\\s*=.*$','m');
   s=r.test(s)?s.replace(r,k+' = '+v):s.trimEnd()+'\n'+k+' = '+v+'\n';
  }
  return '['+name+']\n'+s.trimEnd()+'\n\n';
 });
}
async function check(name,fn){try{await fn();report.checks.push({name,status:'pass'});console.log('PASS '+name);}catch(e){const line=String(e?.stack||'').split('\n').find(x=>/customer-(?:app|preview)-proof\.mjs:\d+:\d+/.test(x))?.match(/customer-(?:app|preview)-proof\.mjs:\d+:\d+/)?.[0]||null;const detail={name:typeof e?.name==='string'?e.name:'Error',line,...(typeof e?.actual==='number'?{actual:e.actual}:{}),...(typeof e?.expected==='number'?{expected:e.expected}:{})};report.checks.push({name,status:'fail',detail});console.error('FAIL '+name+' '+JSON.stringify(detail));throw Error('Customer proof failed: '+name);}}
async function countUsers(){return (await db.query('select count(*)::int as n from auth.users')).rows[0].n;}
function success(result,label){assert.equal(Boolean(result.error),false,label);return result.data;}
async function mailCode(mail,email){
 for(let attempt=0;attempt<30;attempt++){
  const response=await fetch(mail+'/api/v1/messages',{signal:AbortSignal.timeout(3000)});
  assert.equal(response.status,200,'Local mail capture unavailable');
  const list=await response.json();
  const found=(list.messages||[]).find(m=>m.To?.some(t=>t.Address?.toLowerCase()===email));
  if(found){
   const text=await fetch(mail+'/view/'+encodeURIComponent(found.ID)+'.html',{signal:AbortSignal.timeout(3000)});
   assert.equal(text.status,200,'Local OTP message unavailable');
   const code=(await text.text()).match(/FEYA-OTP:\s*(\d{6})\b/)?.[1];
   assert.ok(code,'Expected six-digit OTP in the local email template');return code;
  }
  await delay(500);
 }
 throw Error('Timed out retrieving captured local OTP');
}
function runBuild(env){return new Promise((ok,fail)=>{
 const p=spawn('npm',['run','build'],{env,stdio:['ignore','ignore','ignore']});p.once('error',()=>fail(Error('Build launch failed')));p.once('exit',c=>c===0?ok():fail(Error('Build failed')));
});}
await mkdir(out,{recursive:true});
try{
 assert.ok(!process.env.SUPABASE_ACCESS_TOKEN&&!process.env.SUPABASE_SERVICE_ROLE_KEY,'No cloud credentials allowed');
 execFileSync('docker',['info'],{stdio:'ignore'});
 work=await mkdtemp(join(tmpdir(),'feya-customer-runtime-'));
 cli(['init','--workdir',work,'--yes']);
 const configFile=join(work,'supabase/config.toml');
 let config=(await readFile(configFile,'utf8')).replace(/^project_id = .*$/m,'project_id = "feya-customer-runtime"');
 config=setSection(config,'auth',{enable_signup:'true',enable_anonymous_sign_ins:'false'});
 config=setSection(config,'auth.email',{enable_signup:'true',enable_confirmations:'true',otp_length:'6',otp_expiry:'300'});
 config=setSection(config,'auth.rate_limit',{email_sent:'20'});
 config=setSection(config,'auth.hook.before_user_created',{enabled:'true',uri:'"pg-functions://postgres/feya_customer_pilot/before_user_created"'});
 const templatePath='./supabase/templates/customer-otp.html';
 for(const key of ['confirmation','magic_link'])config=setSection(config,'auth.email.template.'+key,{subject:'"FEYA local proof"',content_path:JSON.stringify(templatePath)});
 await mkdir(join(work,'supabase/templates'),{recursive:true});
 await writeFile(join(work,'supabase/templates/customer-otp.html'),'<p>FEYA-OTP: {{ .Token }}</p>');
 await writeFile(configFile,config);
 // Install only in the temporary local project. No commerce migrations or cloud project link.
 await mkdir(join(work,'supabase/migrations'),{recursive:true});
 for(const [n,path] of [['20261207000000','pilot_signup_guard.sql'],['20261207000100','saved_looks_bootstrap.sql']]){
  await writeFile(join(work,'supabase/migrations',n+'_'+path),await readFile('supabase/customer-auth/'+path,'utf8'));
 }
 started=true;cli(['start','--workdir',work,'--exclude','realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor']);
 const status=JSON.parse(cli(['status','--workdir',work,'-o','json']));
 const api=status.API_URL||status.api_url,anon=status.ANON_KEY||status.anon_key,service=status.SERVICE_ROLE_KEY||status.service_role_key,dbURL=status.DB_URL||status.db_url;
 local(api,['http:'],54321);local(dbURL,['postgresql:','postgres:'],54322);
 const mail=local(status.MAILPIT_URL||status.INBUCKET_URL||'http://127.0.0.1:54324',['http:'],54324).origin;
 assert.ok(anon&&service,'Local keys missing');
 db=new pg.Client({connectionString:dbURL,statement_timeout:20000,connectionTimeoutMillis:5000});await db.connect();
 const client=()=>createClient(api,anon,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
 const A=client(),B=client(),guest=client();
 await check('Dedicated empty project and default-deny provider hook',async()=>{
  assert.equal(await countUsers(),0);
  assert.equal((await db.query("select to_regclass('public.feya_pay_orders_v1') is null as absent")).rows[0].absent,true);
  const result=await guest.auth.signInWithOtp({email:denied,options:{shouldCreateUser:true}});
  assert.ok(result.error,'Unapproved direct signup must be rejected');
  assert.equal(await countUsers(),0,'Denied user was created');
  await db.query('insert into feya_customer_pilot.allowed_email(email) values($1),($2)',emails);
 });
 const users=[];
 for(const [i,c] of [A,B].entries()){
  const email=emails[i];
  await check('Independent approved user '+(i+1)+' receives and verifies local OTP',async()=>{
   success(await c.auth.signInWithOtp({email,options:{shouldCreateUser:true}}),'OTP request failed');
   const token=await mailCode(mail,email);
   const wrong=token==='000000'?'111111':'000000';
   assert.ok((await c.auth.verifyOtp({email,token:wrong,type:'email'})).error,'Wrong OTP must fail');
   const data=success(await c.auth.verifyOtp({email,token,type:'email'}),'Valid OTP failed');
   assert.ok(data.session,'Session missing');
   const remote=success(await c.auth.getUser(),'Remote identity lookup failed').user;
   const identity=verifiedPreviewCustomer(remote,new Set(emails));
   assert.ok(identity,'Verified identity not recognized');assert.equal(identity.email,email);users.push(identity);
   assert.ok((await client().auth.verifyOtp({email,token,type:'email'})).error,'Replayed OTP must fail');
  });
 }
 await check('Distinct Auth subjects; actual PostgREST/RLS private saved looks',async()=>{
  assert.notEqual(users[0].id,users[1].id);assert.equal(await countUsers(),2);
  assert.ok((await guest.from('feya_customer_saved_looks_v1').select('*')).error,'Anonymous SELECT must fail');
  assert.deepEqual(success(await A.rpc('feya_customer_saved_looks_apply_v1',{p_action:'merge',p_ids:[P,P]}),'A merge failed'),[P]);
  assert.deepEqual(success(await B.from('feya_customer_saved_looks_v1').select('customer_id,product_ids'),'B read failed'),[]);
  assert.deepEqual(success(await B.rpc('feya_customer_saved_looks_apply_v1',{p_action:'merge',p_ids:[Q]}),'B merge failed'),[Q]);
  assert.deepEqual(success(await B.from('feya_customer_saved_looks_v1').select('customer_id').eq('customer_id',users[0].id),'B filtered read failed'),[]);
  assert.ok((await B.from('feya_customer_saved_looks_v1').insert({customer_id:users[0].id})).error,'Cross-owner insert must fail');
  assert.deepEqual(success(await A.from('feya_customer_saved_looks_v1').select('product_ids'),'A read failed')[0].product_ids,[P]);
  assert.deepEqual(success(await A.rpc('feya_customer_saved_looks_apply_v1',{p_action:'remove',p_ids:[P]}),'A remove failed'),[]);
  assert.deepEqual(success(await B.from('feya_customer_saved_looks_v1').select('product_ids'),'B independent read failed')[0].product_ids,[Q]);
 });
 await check('Local sign out removes session and revokes refresh token',async()=>{
  const session=success(await A.auth.getSession(),'Session lookup failed').session;assert.ok(session?.refresh_token);
  success(await A.auth.signOut({scope:'local'}),'Local logout failed');
  assert.equal(success(await A.auth.getSession(),'Post-logout session lookup failed').session,null);
  assert.ok((await client().auth.refreshSession({refresh_token:session.refresh_token})).error,'Revoked refresh token was accepted');
  // Existing access JWT may remain usable until expiry; do not claim instantaneous JWT revocation.
 });
 const env={...cleanEnv,NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:api,NEXT_PUBLIC_SUPABASE_ANON_KEY:anon,SUPABASE_SERVICE_ROLE_KEY:service,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'customer/f1-isolated-auth-20261207',FEYA_CUSTOMER_PREVIEW_ENABLED:'false',FEYA_SEARCH_INDEXING_ENABLED:'false',FEYA_GSC_DAILY_ENABLED:'false'};
 await check('Build real Next review on loopback; provider stays disabled in UI',()=>runBuild(env));
 server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3100'],{env,stdio:'ignore'});
 const base='http://127.0.0.1:3100';
 let ready=false;
 for(let i=0;i<60;i++){try{if((await fetch(base+'/account',{signal:AbortSignal.timeout(3000)})).status===200){ready=true;break;}}catch{}await delay(500);}
 assert.ok(ready,'Loopback Next server did not start');
 const browserChannel=process.env.FEYA_TEST_BROWSER_CHANNEL;
 assert.ok(browserChannel===undefined||browserChannel==='chrome');
 browser=await chromium.launch({headless:true,...(browserChannel?{channel:browserChannel}:{})});
 report.browser={version:browser.version(),viewports:[]};
 for(const [width,height] of [[1440,900],[1024,900],[768,1024],[390,844],[320,760]]){
  await check('Actual account browser layout '+width+'px',async()=>{
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   try{
    await page.route('**/*',async route=>{
     const u=new URL(route.request().url());
     if(['127.0.0.1','localhost'].includes(u.hostname)||['data:','blob:'].includes(u.protocol))return route.continue();
     return route.abort();
    });
    const response=await page.goto(base+'/account',{waitUntil:'domcontentloaded'});assert.equal(response?.status(),200);
    const root=page.getByTestId('customer-account-review');await root.waitFor();
    await page.getByTestId('account-local-empty').waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.querySelectorAll('[data-testid="customer-account-review"] img')].map(img=>img.decode()));});
    assert.equal(await root.locator('h1').count(),1);
    assert.equal(await root.locator('ellipse').count(),0);
    assert.equal(await root.locator('[data-testid="account-local-empty"] a').count(),4);
    assert.equal(await root.locator('[data-testid="account-local-empty"] img').count(),3);
    assert.equal(await root.getByRole('link',{name:'Continue shopping'}).count(),1);
    assert.equal(await root.locator('a[href="#saved-looks"],a[href="#orders"],a[href="#atelier"]').count(),0);
    assert.equal(await root.getByRole('button',{name:'Send sign-in code'}).isDisabled(),true);
    const layout=await root.evaluate(el=>({width:el.getBoundingClientRect().width,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,heroHeight:el.firstElementChild.getBoundingClientRect().height,images:[...el.querySelectorAll('img')].map(img=>({loaded:img.complete&&img.naturalWidth>0})),controls:[...el.querySelectorAll('button[type="submit"],a')].filter(n=>n.getBoundingClientRect().height>=44).length}));
    assert.ok(layout.scrollWidth<=layout.clientWidth+2,'Account horizontal overflow');
    assert.ok(layout.documentWidth<=layout.viewport+2,'Document horizontal overflow');
    assert.ok(layout.images.every(img=>img.loaded),'Editorial image failed to load');
    assert.ok(layout.controls>=4,'Expected visible full-size controls');
    report.browser.viewports.push({width,height,heroHeight:Math.round(layout.heroHeight),documentWidth:layout.documentWidth});
    await page.screenshot({path:join(out,'account-'+width+'.png'),fullPage:true,animations:'disabled'});
   }finally{await page.close();}
  });
 }
 const session=await fetch(base+'/api/customer/session');assert.equal(session.status,200);assert.deepEqual(await session.json(),{ok:true,enabled:false,customer:null});
 const saved=await fetch(base+'/api/customer/saved-looks');assert.equal(saved.status,404);
 report.disabled_route_proof=true;
 // Historical isolated-provider enabled browser experiment failed at HTTP 403 (47943697057).
 // It is retained in customer-app-proof.mjs, but no longer the selected architecture.
 // Shared-project enabled browser proof is now the separate candidate workflow.
 report.legacy_enabled_application_proof='superseded_not_retested';
}catch(e){console.error(String(e.message).slice(0,200));process.exitCode=1;}
finally{
 await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));
 if(browser)await browser.close();
 if(server){server.kill('SIGTERM');await delay(300);}
 if(db)await db.end().catch(()=>{});
 if(started&&work)try{cli(['stop','--workdir',work,'--no-backup']);}catch{}
 if(work)await rm(work,{recursive:true,force:true});
}
