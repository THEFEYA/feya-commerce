import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {sharedCustomerPreviewConfig,sharedRequestTrusted,GMAIL_SEND_SCOPE,SHARED_MODE,SHARED_PREVIEW_PROJECT} from '../../lib/customer/sharedPreviewPolicy.ts';
import {customerPreviewConfig,CUSTOMER_REVIEW_BRANCH} from '../../lib/customer/customerPreviewPolicy.ts';
import {createCustomerGmailDelivery} from '../../lib/customer/sharedGmailDelivery.ts';
const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:CUSTOMER_REVIEW_BRANCH,VERCEL_PROJECT_ID:SHARED_PREVIEW_PROJECT,VERCEL_URL:'feya-commerce-shared-fixture.vercel.app',FEYA_CUSTOMER_AUTH_MODE:SHARED_MODE,FEYA_CUSTOMER_SHARED_ENABLED:'true',FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED:'true',FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED:'true',FEYA_CUSTOMER_SHARED_MAIL_VERIFIED:'true',NEXT_PUBLIC_SUPABASE_URL:'https://uvwxyzabcdefghijklmn.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'not-a-credential-fixture',FEYA_CUSTOMER_SHARED_SECRET:'x'.repeat(43),FEYA_CUSTOMER_PREVIEW_EMAILS:'a@example.test,b@example.test',FEYA_CUSTOMER_GMAIL_SENDER:'sender@example.test',FEYA_CUSTOMER_GMAIL_CLIENT_ID:'fixture.apps.googleusercontent.com',FEYA_CUSTOMER_GMAIL_CLIENT_SECRET:'fixture-not-secret',FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:'fixture-not-a-refresh-token'};
test('shared mode only: exact preview, project and operator gates; invalid or competing config stays disabled',()=>{
 const cfg=sharedCustomerPreviewConfig(env);assert.ok(cfg);
 for(const patch of [{VERCEL_ENV:'production'},{VERCEL_GIT_COMMIT_REF:'main'},{VERCEL_PROJECT_ID:'other'},{VERCEL_URL:'evil.example'},{FEYA_CUSTOMER_AUTH_MODE:'isolated-supabase'},{FEYA_CUSTOMER_PREVIEW_ENABLED:'true'},{FEYA_CUSTOMER_SHARED_ENABLED:'false'},{FEYA_CUSTOMER_SHARED_SCHEMA_VERIFIED:undefined},{FEYA_CUSTOMER_SHARED_PROTECTED_VERIFIED:undefined},{FEYA_CUSTOMER_SHARED_MAIL_VERIFIED:undefined},{NEXT_PUBLIC_SUPABASE_URL:'https://evil.example'},{SUPABASE_SERVICE_ROLE_KEY:''},{FEYA_CUSTOMER_SHARED_SECRET:'short'},{FEYA_CUSTOMER_PREVIEW_EMAILS:'a@example.test,invalid'},{FEYA_CUSTOMER_GMAIL_REFRESH_TOKEN:''}])assert.equal(sharedCustomerPreviewConfig({...env,...patch}),null);
 assert.equal(customerPreviewConfig({...env,FEYA_CUSTOMER_PREVIEW_ENABLED:'true',FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED:'true'}),null);
});
test('trusted deployment Host and exact browser Origin; forwarded headers never authorize a request',()=>{
 const cfg=sharedCustomerPreviewConfig(env)!;
 const host=new URL(cfg.origin).host;
 assert.equal(sharedRequestTrusted(new Headers({host,origin:cfg.origin,'sec-fetch-site':'same-origin'}),cfg,true),true);
 assert.equal(sharedRequestTrusted(new Headers({host}),cfg,false),true);
 const rejected:Record<string,string>[]=[{host},{host,origin:'http://'+host},{host,origin:'https://evil.example'},{host,origin:cfg.origin,'sec-fetch-site':'cross-site'},{host:'evil.example','x-forwarded-host':host,origin:cfg.origin}];
 for(const headers of rejected)assert.equal(sharedRequestTrusted(new Headers(headers),cfg,true),false);
});
test('Gmail transport sends only fixed endpoints and valid MIME; no redirects, refuses broad returned scope',async()=>{
 const cfg=sharedCustomerPreviewConfig(env)!;
 const seen:string[]=[];
 const fake:typeof fetch=async (input,init)=>{
  seen.push(String(input));assert.equal(init?.redirect,'error');
  if(String(input).endsWith('/token'))return Response.json({access_token:'fixture-access-token-only',token_type:'Bearer',scope:GMAIL_SEND_SCOPE});
  const body=JSON.parse(String(init?.body));const raw=Buffer.from(body.raw,'base64url').toString('utf8');
  assert.match(raw,/To: a@example\.test\r\n/);assert.match(raw,/sign-in code is: 012345/);assert.doesNotMatch(raw,/Bcc:/);
  return Response.json({id:'synthetic'});
 };
 await createCustomerGmailDelivery(cfg.gmail,fake)({email:'a@example.test',code:'012345',expiresAt:new Date(Date.now()+300000)});
 assert.deepEqual(seen,['https://oauth2.googleapis.com/token','https://gmail.googleapis.com/gmail/v1/users/me/messages/send']);
 await assert.rejects(createCustomerGmailDelivery(cfg.gmail,async()=>Response.json({access_token:'fixture-access-token-only',token_type:'Bearer',scope:'https://mail.google.com/'}))({email:'a@example.test',code:'012345',expiresAt:new Date(Date.now()+300000)}),/scope refused/);
});
test('shared gateway is server-only and derives ownership from verified session; callback is not exposed',()=>{
 const server=readFileSync('lib/customer/sharedPreviewServer.ts','utf8');
 assert.match(server,/import 'server-only'/);assert.match(server,/flow\.identity\(cookie\(request,SHARED_CUSTOMER_SESSION\)\)/);
 assert.match(server,/p_issuer:issuer,p_subject:subject/);assert.match(server,/flow\.verify\(command\.email,cookie\(request,SHARED_CUSTOMER_CHALLENGE\),command\.code\)/);
 assert.match(server,/httpOnly:true,secure:true,sameSite:'strict'/);assert.match(server,/clear\(response,SHARED_CUSTOMER_SESSION\)/);
 assert.doesNotMatch(server,/json\(\{[^}]*sessionToken/);
});
