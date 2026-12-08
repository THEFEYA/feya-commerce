import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {sharedCustomerPreviewConfig,sharedPreflightConfig,GMAIL_SEND_SCOPE,SHARED_MODE,SHARED_PREVIEW_PROJECT} from '../../lib/customer/sharedPreviewPolicy.ts';
import {CUSTOMER_REVIEW_BRANCH} from '../../lib/customer/customerPreviewPolicy.ts';
import {preflightMailToken,preflightSchema,preflightSendTest,PREFLIGHT_SUBJECT} from '../../lib/customer/sharedPreflight.ts';

// Disabled hosted state: no enable or attestation flag, only exact deployment and credentials.
const base={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:CUSTOMER_REVIEW_BRANCH,VERCEL_PROJECT_ID:SHARED_PREVIEW_PROJECT,VERCEL_URL:'feya-commerce-preflight-fixture.vercel.app',FEYA_CUSTOMER_AUTH_MODE:SHARED_MODE,FEYA_CUSTOMER_SHARED_ENABLED:'false',FEYA_CUSTOMER_SAVED_LOOKS_ENABLED:'false',FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED:'false',FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED:'false',FEYA_CUSTOMER_SHARED_MAIL_VERIFIED:'false',NEXT_PUBLIC_SUPABASE_URL:'https://uvwxyzabcdefghijklmn.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'not-a-credential-fixture',FEYA_CUSTOMER_SHARED_SECRET:'x'.repeat(43),FEYA_CUSTOMER_PREVIEW_EMAILS:'a@example.test',FEYA_CUSTOMER_GMAIL_SENDER:'a@example.test',FEYA_CUSTOMER_GMAIL_CLIENT_ID:'fixture.apps.googleusercontent.com',FEYA_CUSTOMER_GMAIL_CLIENT_SECRET:'fixture-not-secret',FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:'fixture-not-a-refresh-token'};
const on={...base,FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED:'true'};

test('preflight flag never enables customer login; login still requires every attestation',()=>{
 assert.equal(sharedPreflightConfig(base),null);
 assert.ok(sharedPreflightConfig(on));
 assert.equal(sharedCustomerPreviewConfig(on),null);
 for(const flag of ['FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED','FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED','FEYA_CUSTOMER_SHARED_MAIL_VERIFIED']){
  const almost={...on,FEYA_CUSTOMER_SHARED_ENABLED:'true',FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED:'true',FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED:'true',FEYA_CUSTOMER_SHARED_MAIL_VERIFIED:'true',[flag]:'false'};
  assert.equal(sharedCustomerPreviewConfig(almost),null,flag);
 }
});
test('preflight keeps the exact protected deployment, project, mode and credential gates',()=>{
 for(const patch of [{VERCEL_ENV:'production'},{VERCEL_GIT_COMMIT_REF:'main'},{VERCEL_PROJECT_ID:'other'},{VERCEL_URL:'thefeya.com'},{FEYA_CUSTOMER_AUTH_MODE:'isolated-supabase'},{FEYA_CUSTOMER_PREVIEW_ENABLED:'true'},{FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED:'1'},{NEXT_PUBLIC_SUPABASE_URL:'https://evil.example'},{SUPABASE_SERVICE_ROLE_KEY:''},{FEYA_CUSTOMER_SHARED_SECRET:'short'},{FEYA_CUSTOMER_PREVIEW_EMAILS:''},{FEYA_CUSTOMER_GMAIL_CLIENT_ID:'not-google'},{FEYA_CUSTOMER_GMAIL_CLIENT_SECRET:''},{FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:''}])
  assert.equal(sharedPreflightConfig({...on,...patch}),null,JSON.stringify(patch));
});

type Call={op:string;args:unknown[]};
function fakeClient(answers:{users?:unknown;priv?:unknown;rpc?:unknown}){
 const calls:Call[]=[];
 const client={
  schema(name:string){return {from(table:string){return {
   select(cols:string,opts?:unknown){calls.push({op:'select',args:[name,table,cols,opts]});
    const result=name==='next_auth'?answers.users:answers.priv;
    const p=Promise.resolve(result);return Object.assign(p,{limit(n:number){calls.push({op:'limit',args:[n]});return p;}});},
   insert(){throw Error('write attempted');},update(){throw Error('write attempted');},delete(){throw Error('write attempted');},upsert(){throw Error('write attempted');}
  };}};},
  async rpc(fn:string,args:unknown){calls.push({op:'rpc',args:[fn,args]});return answers.rpc;}
 };
 return {client:client as never,calls};
}
test('schema preflight is read-only and requires exact Data API outcomes',async()=>{
 const good=fakeClient({users:{error:null,count:0},priv:{error:{code:'PGRST106'}},rpc:{error:{code:'42501',message:'customer_required'}}});
 assert.deepEqual(await preflightSchema(good.client),{next_auth_http:'ok',next_auth_users:0,private_schema_unexposed:'ok',service_rpc:'ok'});
 assert.deepEqual(good.calls.map(c=>c.op),['select','select','limit','rpc']);
 assert.deepEqual(good.calls[0].args,['next_auth','users','id',{count:'exact',head:true}]);
 assert.deepEqual(good.calls[3].args,['feya_customer_shared_saved_read_v1',{p_issuer:'authjs:preflight-v1',p_subject:'preflight-absent-subject'}]);
 // Exposed private schema, function permission denial or a missing count are not success.
 const bad=fakeClient({users:{error:{code:'42501'},count:null},priv:{error:null,data:[]},rpc:{error:{code:'42501',message:'permission denied for function feya_customer_shared_saved_read_v1'}}});
 assert.deepEqual(await preflightSchema(bad.client),{next_auth_http:'unexpected',next_auth_users:null,private_schema_unexposed:'unexpected',service_rpc:'unexpected'});
});

const gmail={sender:'a@example.test',clientId:'fixture.apps.googleusercontent.com',clientSecret:'fixture-not-secret',refreshToken:'fixture-not-a-refresh-token'};
const tokenOnly=(scope?:string):typeof fetch=>async(input,init)=>{
 assert.equal(String(input),'https://oauth2.googleapis.com/token');assert.equal(init?.redirect,'error');
 return Response.json({access_token:'fixture-access-token-only',token_type:'Bearer',...(scope===undefined?{}:{scope})});
};
test('mail token preflight exchanges only, distinguishes exact, missing and refused scope',async()=>{
 assert.deepEqual(await preflightMailToken(gmail,tokenOnly(GMAIL_SEND_SCOPE)),{token:'ok',scope:'exact'});
 assert.deepEqual(await preflightMailToken(gmail,tokenOnly()),{token:'ok',scope:'not_returned'});
 assert.deepEqual(await preflightMailToken(gmail,tokenOnly('https://mail.google.com/')),{token:'scope_refused',scope:null});
 assert.deepEqual(await preflightMailToken(gmail,async()=>new Response('{}',{status:400})),{token:'error',scope:null});
});

test('test message: allowlisted recipient only, shared durable quota, fixed content without code, always invalidated',async()=>{
 const cfg={emails:new Set(['a@example.test']),gmail};
 const ops:string[]=[];
 const quota={async reserve(id:string){ops.push('reserve:'+id);return '00000000-0000-4000-8000-000000000001';},async invalidate(id:string,ch:string){ops.push('invalidate:'+id+':'+ch);return true;}};
 for(const recipient of ['b@example.test','A@example.test',' a@example.test',undefined,['a@example.test']])
  assert.deepEqual(await preflightSendTest(cfg,recipient,quota,async()=>{throw Error('no fetch expected');}),{ok:false,code:'not_available'});
 assert.equal(ops.length,0);
 const seen:string[]=[];let mime='';
 const fake:typeof fetch=async(input,init)=>{
  seen.push(String(input));assert.equal(init?.redirect,'error');
  if(String(input).endsWith('/token'))return Response.json({access_token:'fixture-access-token-only',token_type:'Bearer',scope:GMAIL_SEND_SCOPE});
  mime=Buffer.from(JSON.parse(String(init?.body)).raw,'base64url').toString('utf8');return Response.json({id:'synthetic'});
 };
 const sent=await preflightSendTest(cfg,'a@example.test',quota,fake);
 assert.equal(sent.ok,true);assert.ok(sent.ok&&/^[0-9a-f]{8}$/.test(sent.ref));
 assert.deepEqual(seen,['https://oauth2.googleapis.com/token','https://gmail.googleapis.com/gmail/v1/users/me/messages/send']);
 assert.match(mime,/To: a@example\.test\r\n/);assert.match(mime,new RegExp('Subject: '+PREFLIGHT_SUBJECT+' [0-9a-f]{8}\\r\\n'));
 assert.doesNotMatch(mime,/Bcc:|Cc:|\b\d{6}\b(?! )/);assert.doesNotMatch(mime,/sign-in code is/);
 assert.deepEqual(ops,['reserve:a@example.test','invalidate:a@example.test:00000000-0000-4000-8000-000000000001']);
 // Quota exhausted: nothing is sent. Mail failure: challenge still invalidated, no token detail returned.
 ops.length=0;
 assert.deepEqual(await preflightSendTest(cfg,'a@example.test',{...quota,async reserve(){ops.push('reserve');return null;}},async()=>{throw Error('no fetch expected');}),{ok:false,code:'try_later'});
 assert.deepEqual(ops,['reserve']);ops.length=0;
 assert.deepEqual(await preflightSendTest(cfg,'a@example.test',quota,async()=>new Response('{}',{status:401})),{ok:false,code:'email_unavailable'});
 assert.equal(ops.at(-1),'invalidate:a@example.test:00000000-0000-4000-8000-000000000001');
});

test('preflight route is server-only, exact-origin for mutation, no secrets or logging in responses',()=>{
 const server=readFileSync('lib/customer/sharedPreflightServer.ts','utf8');
 const route=readFileSync('app/api/customer/preflight/route.ts','utf8');
 const core=readFileSync('lib/customer/sharedPreflight.ts','utf8');
 assert.match(server,/import 'server-only'/);assert.match(route,/import 'server-only'/);
 assert.match(route,/sharedPreflightConfig\(process\.env\)/);assert.doesNotMatch(route,/sharedCustomerPreviewConfig/);
 assert.match(server,/sharedRequestTrusted\(request\.headers,cfg,true\)/);assert.match(server,/sharedRequestTrusted\(request\.headers,cfg,false\)/);
 for(const src of [server,route,core]){
  assert.doesNotMatch(src,/console\./);
  assert.doesNotMatch(src,/json\(\{[^}]*(serviceRoleKey|clientSecret|refreshToken|accessToken|secret:)/);
 }
 assert.doesNotMatch(core,/\.(insert|update|delete|upsert)\(/);
});

test('diagnostics name failing checks with coarse reasons only, never values, and only on the exact review deployment',async()=>{
 const {sharedPreflightDiagnostics,sharedPilotCheck}=await import('../../lib/customer/sharedPreviewPolicy.ts');
 assert.deepEqual(sharedPilotCheck(on).failed,[]);
 const bad={...on,FEYA_CUSTOMER_SHARED_SECRET:'secret-with-space value-'+'x'.repeat(50),FEYA_CUSTOMER_GMAIL_CLIENT_ID:'fixture.apps.googleusercontent.com\n',FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:undefined,FEYA_CUSTOMER_GMAIL_CLIENT_SECRET:'bad'};
 const failed=sharedPreflightDiagnostics(bad)!;
 assert.deepEqual(failed,['FEYA_CUSTOMER_SHARED_SECRET:whitespace','FEYA_CUSTOMER_GMAIL_CLIENT_ID:whitespace','FEYA_CUSTOMER_GMAIL_CLIENT_SECRET:format','FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:missing']);
 assert.equal(sharedPreflightConfig(bad),null);
 const text=JSON.stringify(failed);for(const v of ['secret-with-space','fixture.apps','bad"'])assert.equal(text.includes(v),false);
 assert.equal(sharedPreflightDiagnostics(base),null);
 assert.equal(sharedPreflightDiagnostics({...bad,VERCEL_GIT_COMMIT_REF:'main'}),null);
 assert.equal(sharedPreflightDiagnostics({...bad,VERCEL_PROJECT_ID:'other'}),null);
 assert.deepEqual(sharedPreflightDiagnostics({...on,FEYA_CUSTOMER_SHARED_SECRET:'tooShort'}),['FEYA_CUSTOMER_SHARED_SECRET:too_short']);
 assert.deepEqual(sharedPreflightDiagnostics({...on,FEYA_CUSTOMER_SHARED_SECRET:'x'.repeat(42)+'\u0000'}),['FEYA_CUSTOMER_SHARED_SECRET:format']);
 // Any keyboard layout or punctuation is accepted as long as it is long enough.
 for(const typed of ['ывапролджэ'.repeat(5),'k3!J@d9#q.P,z%'.repeat(4),'x'.repeat(200)])assert.ok(sharedPreflightConfig({...on,FEYA_CUSTOMER_SHARED_SECRET:typed}),typed.slice(0,8));
});
