import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {isOrderProgressEnabled,progressCommand} from '../../lib/customer/orderProgress.ts';

const ID='11111111-1111-4111-8111-000000000001',REQ='22222222-2222-4222-8222-000000000002';
test('owner progress command: exact keys, valid ids, stage rules, normalised tracking number',()=>{
 assert.deepEqual(progressCommand({request_id:REQ,order_id:ID,stage:'in_production'}),{request_id:REQ,order_id:ID,stage:'in_production',carrier:null,tracking_number:null});
 assert.deepEqual(progressCommand({request_id:REQ,order_id:ID,stage:'shipped',carrier:'ukrposhta',tracking_number:' rr 123 456 785 ua '}),
  {request_id:REQ,order_id:ID,stage:'shipped',carrier:'ukrposhta',tracking_number:'RR123456785UA'});
 assert.deepEqual(progressCommand({request_id:REQ,order_id:ID,stage:'delivered',carrier:null,tracking_number:null})?.stage,'delivered');
 for(const bad of [null,[],{request_id:REQ,order_id:ID,stage:'shipped'},{request_id:REQ,order_id:ID,stage:'shipped',carrier:'fedex'},
  {request_id:REQ,order_id:ID,stage:'in_production',carrier:'dhl'},{request_id:REQ,order_id:ID,stage:'shipped',carrier:'dhl',tracking_number:'<x>'},
  {request_id:'x',order_id:ID,stage:'in_production'},{request_id:REQ,order_id:ID,stage:'lost'},{request_id:REQ,order_id:ID,stage:'in_production',actor:'me'}])
  assert.equal(progressCommand(bad),null,JSON.stringify(bad));
 assert.equal(isOrderProgressEnabled({}),false);assert.equal(isOrderProgressEnabled({FEYA_ORDER_PROGRESS_ENABLED:'true'}),true);
});
test('owner progress route: flag first, owner session, same origin for writes, actor from the session only',()=>{
 const route=readFileSync('app/api/admin/order-progress/route.ts','utf8');
 for(const fn of ['GET','POST']){const body=route.slice(route.indexOf('export async function '+fn));
  assert.ok(body.indexOf('isOrderProgressEnabled')<body.indexOf('resolveOwner'),fn+': flag before anything else');}
 const post=route.slice(route.indexOf('export async function POST'));
 assert.ok(post.indexOf('sameOrigin(request)')<post.indexOf('resolveOwner()'));
 assert.match(post,/recordOrderProgress\(command,owner\.name\)/);
 const server=readFileSync('lib/customer/orderProgressServer.ts','utf8');
 assert.match(server,/import 'server-only'/);assert.match(server,/\/\^feya_progress_\[a-z_\]\+\$\/\.test\(m\)\?m:'progress_unavailable'/,'no SQL text leaks');
 const control=readFileSync('components/payments/OrderProgressControl.tsx','utf8');
 assert.match(control,/if\(!enabled\)return null;/,'hidden while the feature is off');
 const console_=readFileSync('components/payments/OwnerPaymentsConsoleClient.tsx','utf8');
 assert.match(console_,/\(o\.status === 'paid' \|\| o\.status === 'partially_refunded'\) && <OrderProgressControl orderId=\{o\.order_id\}\/>/);
});
