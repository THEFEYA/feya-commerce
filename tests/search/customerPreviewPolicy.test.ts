import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {customerPreviewConfig,isCustomerReviewPreview,customerCommand,ownsCustomerCookie,verifiedPreviewCustomer,CUSTOMER_SESSION_COOKIE,CUSTOMER_REVIEW_BRANCH} from '../../lib/customer/customerPreviewPolicy.ts';

const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:CUSTOMER_REVIEW_BRANCH,FEYA_CUSTOMER_PREVIEW_ENABLED:'true',FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED:'true',FEYA_CUSTOMER_AUTH_URL:'https://abcdefghijklmnopqrst.supabase.co',NEXT_PUBLIC_SUPABASE_URL:'https://uvwxyzabcdefghijklmn.supabase.co',FEYA_CUSTOMER_AUTH_PUBLISHABLE_KEY:'sb_publishable_test_key_123456789',FEYA_CUSTOMER_PREVIEW_EMAILS:'first@example.test, second@example.test'};
test('customer pilot fails closed outside its exact protected preview and without isolated public credentials',()=>{
 assert.ok(customerPreviewConfig(env));
 for(const patch of [{VERCEL_ENV:'production'},{VERCEL_ENV:undefined},{VERCEL_GIT_COMMIT_REF:'main'},{FEYA_CUSTOMER_PREVIEW_ENABLED:'false'},{FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED:undefined},{FEYA_CUSTOMER_PROVIDER_GUARD_VERIFIED:'false'},{FEYA_CUSTOMER_AUTH_URL:env.NEXT_PUBLIC_SUPABASE_URL},{FEYA_CUSTOMER_AUTH_URL:'https://ysnizcgzhdwdfdkjkhud.supabase.co'},{FEYA_CUSTOMER_AUTH_URL:'https://evil.example'},{FEYA_CUSTOMER_AUTH_URL:env.FEYA_CUSTOMER_AUTH_URL+'/path'},{NEXT_PUBLIC_SUPABASE_URL:undefined},{FEYA_CUSTOMER_AUTH_PUBLISHABLE_KEY:'sb_secret_not_allowed'},{FEYA_CUSTOMER_PREVIEW_EMAILS:''}])assert.equal(customerPreviewConfig({...env,...patch}),null,JSON.stringify(patch));
 assert.equal(isCustomerReviewPreview({...env,VERCEL_ENV:'production'}),false);
});
test('only the customer cookie and its chunks enter the isolated SDK',()=>{
 assert.ok(ownsCustomerCookie(CUSTOMER_SESSION_COOKIE));
 assert.ok(ownsCustomerCookie(CUSTOMER_SESSION_COOKIE+'.0'));
 for(const name of ['sb-legacy-auth-token','__Secure-feya-pay-access-v1',CUSTOMER_SESSION_COOKIE+'-other',CUSTOMER_SESSION_COOKIE+'.evil'])assert.equal(ownsCustomerCookie(name),false);
});
test('verified identity is scoped to an approved test address and excludes anonymous/unconfirmed accounts',()=>{
 const emails=customerPreviewConfig(env)!.emails;
 const user={id:'12345678-1234-4234-8234-123456789abc',email:'FIRST@example.test',email_confirmed_at:'2026-12-07T18:00:00Z',is_anonymous:false};
 assert.deepEqual(verifiedPreviewCustomer(user,emails),{id:user.id,email:'first@example.test'});
 for(const patch of [{is_anonymous:true},{is_anonymous:undefined},{email_confirmed_at:null},{email_confirmed_at:'bad'},{email:'unapproved@example.test'},{id:'invalid'}])assert.equal(verifiedPreviewCustomer({...user,...patch},emails),null);
});
test('requests accept only exact commands, never caller supplied ids roles or redirect URLs',()=>{
 assert.deepEqual(customerCommand({action:'start',email:' FIRST@example.test '}),{action:'start',email:'first@example.test'});
 assert.deepEqual(customerCommand({action:'verify',email:'first@example.test',code:'123456'}),{action:'verify',email:'first@example.test',code:'123456'});
 assert.deepEqual(customerCommand({action:'logout'}),{action:'logout'});
 for(const x of [null,[],{action:'start',email:'invalid'},{action:'verify',email:'first@example.test',code:'12345'},{action:'start',email:'first@example.test',role:'owner'},{action:'logout',redirect:'/admin'}])assert.equal(customerCommand(x),null);
});
test('route uses the isolated SDK and remote user verification; legacy admin and payment code is not an identity source',()=>{
 const route=readFileSync('app/api/customer/session/route.ts','utf8');
 const shared=readFileSync('lib/customer/customerPreviewAuthServer.ts','utf8');
 assert.match(shared,/createServerClient\(config\.origin,config\.key/);
 assert.match(shared,/client\.auth\.getUser\(\)/);
 assert.match(route,/client\.auth\.verifyOtp/);
 assert.match(route,/client\.auth\.signInWithOtp/);
 assert.match(route,/sameOrigin\(request\)/);
 assert.match(shared,/httpOnly:true,secure:true,sameSite:'strict'/);
 assert.doesNotMatch(shared,/getSupabaseAuthServerClient|supabaseAdmin|\.from\(|\.rpc\(|adminAccessDecision/);
 assert.doesNotMatch(route,/getSupabaseAuthServerClient|supabaseAdmin|\.from\(|\.rpc\(|adminAccessDecision/);
 const page=readFileSync('app/account/page.tsx','utf8');
 assert.match(page,/if\(isCustomerReviewPreview\(process\.env\)\)/);
 assert.match(page,/Customer account sign-in is not active yet/);
 const ui=readFileSync('components/customer/CustomerAccountPreview.tsx','utf8');
 assert.match(ui,/Design preview · email sign-in is not enabled yet/);
 assert.match(ui,/disabled=\{!configured\|\|checking\|\|busy\}/);
 assert.match(ui,/<SavedPiecesList accountLayout\/>/);
 assert.doesNotMatch(ui,/href="#(?:saved-looks|orders|atelier)"/);
 assert.match(ui,/carnival-hero-cutout-v1\.webp/);
 assert.match(ui,/Continue shopping/);
 assert.doesNotMatch(ui,/<ellipse|signatureLogo|thefeya-approved-logo-transparent/);
 const empty=readFileSync('components/customer/AccountWardrobeEmpty.tsx','utf8');
 assert.match(empty,/Explore for inspiration/);
 assert.doesNotMatch(empty,/localStorage|fetch\(/);
 assert.match(ui,/Order linking is not enabled/);
});
