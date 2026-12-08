import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {currentLookCards,normalizeSavedLookIds,savedLooksCommand,savedLooksProjection,isSavedLooksEnabled} from '../../lib/customer/savedLooksContract.ts';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
test('only bounded UUIDs and exact commands are accepted',()=>{
 assert.deepEqual(normalizeSavedLookIds([id,id.toUpperCase()]),[id]);
 assert.equal(normalizeSavedLookIds(Array(208).fill(id)),null);
 for(const x of [null,{},['../admin'],[null],[1]])assert.equal(normalizeSavedLookIds(x),null);
 assert.deepEqual(savedLooksCommand({action:'merge',ids:[id,id]}),{action:'merge',ids:[id]});
 assert.deepEqual(savedLooksCommand({action:'remove',ids:[id]}),{action:'remove',ids:[id]});
 for(const x of [{action:'remove',ids:[id,other]},{action:'merge',ids:[id],customer_id:other},{action:'merge',ids:[]},{action:'replace',ids:[id]},{action:'merge',ids:[{id,price:1}]}])assert.equal(savedLooksCommand(x),null);
 assert.equal(isSavedLooksEnabled({}),false);
});
test('display uses current canonical product cards, never caller supplied title price or media',()=>{
 const cards=currentLookCards([{canonical_product_id:id,product_slug:'silver-look',card_title:'Silver look',h1:null,primary_image_url:'https://example.test/look.webp'},{canonical_product_id:other,product_slug:'../admin',card_title:'Invalid',h1:null,primary_image_url:null}]);
 assert.deepEqual(savedLooksProjection([other,id],cards),[{id:other,piece:null},{id,piece:{id,slug:'silver-look',title:'Silver look',image:'https://example.test/look.webp'}}]);
});
test('saved list is gated, uses verified session, no raw commerce customer data or supplied owner',()=>{
 const route=readFileSync('app/api/customer/saved-looks/route.ts','utf8');
 assert.match(route,/isSavedLooksEnabled\(process\.env\)\?customerPreviewConfig\(process\.env\)/);
 assert.match(route,/readCustomerPreviewIdentity\(client,cfg\)/);
 assert.match(route,/\.eq\('customer_id',customer\.id\)/);
 assert.match(route,/client\.rpc\(APPLY,\{p_action:command\.action,p_ids:ids\}\)/);
 assert.match(route,/sameOrigin\(request\)/);
 assert.doesNotMatch(route,/getSupabaseServiceRoleClient|feya_pay_orders|adminAccessDecision|customer_id:command/);
 const ui=readFileSync('components/customer/CustomerSavedLooks.tsx','utf8');
 assert.match(ui,/Import \{localCount\} browser/);
 assert.doesNotMatch(ui,/localStorage\.setItem|sessionStorage\.setItem/);
});
