import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync,readFileSync} from 'node:fs';
import {accountOrders,isAccountDataEnabled,isSampleOrdersEnabled,orderStatusLabel,profileInput,receiptProofs,MAX_CLAIM_RECEIPTS} from '../../lib/customer/accountDataContract.ts';
import {SAMPLE_ORDERS} from '../../lib/customer/sampleOrders.ts';

const tok='a'.repeat(32);
test('receipt proofs: exact shape only, bounded, de-duplicated by token; malformed input is rejected not repaired',()=>{
 assert.deepEqual(receiptProofs([{order_number:'FEYA-104233',access_token:tok},{order_number:'FEYA-104233',access_token:tok}]),[{order_number:'FEYA-104233',access_token:tok}]);
 for(const bad of [null,[],{},[{order_number:'FEYA-1',access_token:tok}],[{order_number:'FEYA-104233',access_token:'short'}],
  [{order_number:'FEYA-104233',access_token:tok,email:'x@example.test'}],[{order_number:'FEYA-104233',access_token:tok+'?'}],
  Array.from({length:MAX_CLAIM_RECEIPTS+1},()=>({order_number:'FEYA-104233',access_token:tok}))])assert.equal(receiptProofs(bad),null,JSON.stringify(bad)?.slice(0,60));
});
test('profile input: optional trimmed name up to 80, units cm|in, nothing else',()=>{
 assert.deepEqual(profileInput({display_name:'  Alexandra ',measurement_unit:'in'}),{display_name:'Alexandra',measurement_unit:'in'});
 assert.deepEqual(profileInput({display_name:'',measurement_unit:'cm'}),{display_name:null,measurement_unit:'cm'});
 assert.deepEqual(profileInput({display_name:null,measurement_unit:'cm'}),{display_name:null,measurement_unit:'cm'});
 for(const bad of [{display_name:'x'.repeat(81),measurement_unit:'cm'},{display_name:'a\u0007',measurement_unit:'cm'},{display_name:'A',measurement_unit:'mm'},
  {display_name:'A'},{display_name:'A',measurement_unit:'cm',email:'x'},{display_name:7,measurement_unit:'cm'},[]])assert.equal(profileInput(bad),null);
});
test('orders projection keeps only documented buyer-safe fields and https images',()=>{
 const rows=accountOrders([{order_number:'FEYA-104233',status:'paid',currency:'EUR',total_minor:46044,refunded_minor:0,created_at:'2026-12-01T10:00:00Z',paid_at:'2026-12-01T10:01:00Z',
  buyer_email:'leak@example.test',snapshot:{x:1},lines:[{title:'Gold armor',option:'Full look',color:'Gold',size:'M',quantity:1,line_minor:42000,image:'javascript:alert(1)'}],shipping_method:'standard',country_code:'ES'}]);
 assert.ok(rows);const text=JSON.stringify(rows);
 assert.equal(text.includes('leak@'),false);assert.equal(text.includes('snapshot'),false);assert.equal(rows[0].lines[0].image,null);
 assert.equal(accountOrders([{order_number:'bad'}]),null);assert.equal(accountOrders('x'),null);
 assert.equal(orderStatusLabel('paid'),'Paid');assert.equal(orderStatusLabel('needs_review'),'Under review');
});
test('account data routes: flag + full pilot gate, server session identity, exact origin for writes, no request-supplied email',()=>{
 assert.equal(isAccountDataEnabled({}),false);assert.equal(isAccountDataEnabled({FEYA_CUSTOMER_ACCOUNT_DATA_ENABLED:'true'}),true);
 for(const r of ['profile','orders','privacy']){
  const src=readFileSync('app/api/customer/'+r+'/route.ts','utf8');
  assert.match(src,/import 'server-only'/);assert.match(src,/isAccountDataEnabled\(process\.env\)\?sharedCustomerPreviewConfig\(process\.env\):null/);
  assert.match(src,/preview_disabled'\},404/);
 }
 const server=readFileSync('lib/customer/accountDataServer.ts','utf8');
 assert.match(server,/import 'server-only'/);
 assert.match(server,/sharedRequestTrusted\(request\.headers,cfg,mutation\)/);
 assert.match(server,/flow\.identity\(cookie\(request,SHARED_CUSTOMER_SESSION\)\)/);
 assert.match(server,/p_email:identity\.email,p_access_sha256:sha256\(proof\.access_token\)/);
 assert.doesNotMatch(server,/body\.email|input\.email|console\./);
 for(const write of ['profilePost','ordersPost','privacyPost'])assert.match(server,new RegExp('export const '+write+'=\\(r:NextRequest,c:SharedPreviewConfig\\)=>guarded\\(r,c,true,'));
 for(const read of ['profileGet','ordersGet','privacyGet'])assert.match(server,new RegExp('export const '+read+'=\\(r:NextRequest,c:SharedPreviewConfig\\)=>guarded\\(r,c,false,'));
 assert.match(server,/added,not_added:proofs\.length-added/);
});

test('selected account design: presentational sections never fetch; help is quiet mailto with contact-page order topics',()=>{
 const ui=readFileSync('components/customer/account/AccountSections.tsx','utf8');
 assert.doesNotMatch(ui,/fetch\(|localStorage|sessionStorage/);
 assert.match(ui,/STUDIO_TOPICS\.filter\(t=>t\.order&&t\.label!=='Order questions'\)/);
 assert.match(ui,/href=\{studioEnquiryMailto\(t,orderNumber,''\)\}/);
 assert.match(ui,/<summary>Need help with this order\?/);
 assert.match(ui,/role="tablist"/);assert.match(ui,/role="tabpanel"/);assert.match(ui,/aria-selected=\{tab===k\}/);
 const css=readFileSync('components/customer/account/AccountSections.module.css','utf8');
 assert.match(css,/\.help summary\{[^}]*color:#a89a8a/,'help link stays quiet grey');
 assert.match(css,/\.summary\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,'delivery/payment/total share one row');
 const live=readFileSync('components/customer/CustomerAccountData.tsx','utf8');
 assert.match(live,/send\('\/api\/customer\/orders',\{action:'claim',receipts:pending\}\)/);
 assert.doesNotMatch(live,/\bemail\s*:|customer_id|p_issuer|p_subject/i,'no email or identity field is ever sent');
 const page=readFileSync('components/customer/CustomerAccountPreview.tsx','utf8');
 assert.match(page,/customer&&accountDataEnabled&&savedLooksEnabled\?<CustomerAccountData/);
 assert.equal(existsSync('app/account/concepts/page.tsx'),false,'design-review concept route removed after owner approval; samples live in the account on the review build');
});

test('order card lists every piece once and shows the full amount only at the bottom (no duplicated lead tile)',()=>{
 const ui=readFileSync('components/customer/account/AccountSections.tsx','utf8');
 const card=ui.slice(ui.indexOf('export function OrderCard'),ui.indexOf('const VISIBLE_ORDERS'));
 assert.match(card,/order\.lines\.map\(/);
 assert.doesNotMatch(card,/order\.lines\[0\]|first\b|more\b|onToggle/,'no separate lead item or collapsed duplicate');
 assert.equal((card.match(/money\(order\.total_minor/g)||[]).length,1,'order total appears once, in the summary');
 assert.ok(card.indexOf('<dl className={s.summary}>')>card.indexOf('order.lines.map('),'summary after the pieces');
 assert.match(card,/order\.extras\.map\(/,'paid extras are listed with the pieces');
 assert.match(card,/order\.shipping_minor\+order\.remote_minor\+order\.handling_minor/,'delivery shows its own amount');
});
test('order amounts reconcile: pieces + extras + delivery = total; extras keep label/quantity/amount only',()=>{
 const [o]=accountOrders([{order_number:'FEYA-104233',status:'paid',currency:'EUR',total_minor:62000,created_at:'2026-12-01T10:00:00Z',paid_at:null,
  merchandise_minor:59300,extras_minor:800,shipping_minor:1500,remote_minor:400,handling_minor:0,
  extras:[{code:'gift_box',label:' Gift box ',quantity:1,unit_minor:800,amount_minor:800},{label:'',amount_minor:5},'x'],
  lines:[{title:'A',quantity:1,line_minor:41200},{title:'B',quantity:1,line_minor:18100}],shipping_method:'standard',country_code:'ES'}])!;
 assert.deepEqual(o.extras,[{label:'Gift box',quantity:1,amount_minor:800}]);
 const sum=o.lines.reduce((n,l)=>n+l.line_minor,0)+o.extras.reduce((n,e)=>n+e.amount_minor,0)+o.shipping_minor+o.remote_minor+o.handling_minor;
 assert.equal(sum,o.total_minor);
 const [d]=accountOrders([{order_number:'FEYA-104234',status:'paid',currency:'EUR',total_minor:1,created_at:'2026-12-01T10:00:00Z',lines:[],shipping_minor:-5}])!;
 assert.deepEqual([d.extras,d.shipping_minor,d.remote_minor,d.handling_minor],[[],0,0,0]);
});

test('order kind: only "test" survives from the database, everything else is a customer order; samples are review-build only',()=>{
 const base={status:'paid',currency:'EUR',total_minor:100,created_at:'2026-12-01T10:00:00Z',lines:[]};
 const [a,b,c]=accountOrders([{...base,order_number:'FEYA-100001',kind:'test'},{...base,order_number:'FEYA-100002',kind:'customer'},{...base,order_number:'FEYA-100003',kind:'sample'}])!;
 assert.deepEqual([a.kind,b.kind,c.kind],['test','customer','customer']);
 assert.equal(isSampleOrdersEnabled({FEYA_CUSTOMER_ACCOUNT_SAMPLE_ORDERS:'true',VERCEL_ENV:'preview'}),true);
 for(const env of [{FEYA_CUSTOMER_ACCOUNT_SAMPLE_ORDERS:'true',VERCEL_ENV:'production'},{FEYA_CUSTOMER_ACCOUNT_SAMPLE_ORDERS:'true'},{VERCEL_ENV:'preview'},{FEYA_CUSTOMER_ACCOUNT_SAMPLE_ORDERS:'1',VERCEL_ENV:'preview'}])
  assert.equal(isSampleOrdersEnabled(env),false,JSON.stringify(env));
 for(const o of SAMPLE_ORDERS){
  assert.equal(o.kind,'sample');assert.doesNotMatch(o.order_number,/^FEYA-/,'never looks like a real order number');
  const sum=o.lines.reduce((n,l)=>n+l.line_minor,0)+o.extras.reduce((n,e)=>n+e.amount_minor,0)+o.shipping_minor+o.remote_minor+o.handling_minor;
  assert.equal(sum,o.total_minor,o.order_number);
 }
 const server=readFileSync('lib/customer/accountDataServer.ts','utf8');
 assert.match(server,/isSampleOrdersEnabled\(process\.env\)\?\[\.\.\.orders,\.\.\.SAMPLE_ORDERS\]:orders/);
 const privacy=server.slice(server.indexOf('export const privacyGet'));
 assert.doesNotMatch(privacy.slice(0,privacy.indexOf('export const privacyPost')),/SAMPLE|readOrders/,'export never contains samples');
 const ui=readFileSync('components/customer/account/AccountSections.tsx','utf8');
 const card=ui.slice(ui.indexOf('export function OrderCard'),ui.indexOf('const VISIBLE_ORDERS'));
 assert.match(card,/\{order\.kind==='customer'&&<HelpMenu orderNumber=\{order\.order_number\}\/>\}/,'help menu only for real customer orders');
 assert.equal((card.match(/<HelpMenu/g)||[]).length,1);
 assert.match(card,/'Sample':'Test order'/);
});
test('after sign-in, browser receipts and browser saved looks go to the account automatically (no buttons); browser copy cleared only on success',()=>{
 const data=readFileSync('components/customer/CustomerAccountData.tsx','utf8');
 assert.doesNotMatch(data,/onImport=|importCount=/,'no manual order import button');
 assert.match(data,/claimed\.current=true;[^]*browserReceipts\(\)\.filter\([^]*void claim\(pending\)/,'claims once per visit, only receipts not already shown');
 assert.doesNotMatch(data,/p_email|customer_id|p_subject/,'client never sends identity');
 const looks=readFileSync('components/customer/CustomerSavedLooks.tsx','utf8');
 assert.match(looks,/useAccountSavedLooks\(\{autoMove:true\}\)/);
 const effect=looks.slice(looks.indexOf('if(!autoMove||items===null||moved.current)return;'));
 assert.ok(effect.indexOf("request({action:'merge',ids})")<effect.indexOf('localStorage.removeItem(SAVED_PIECES_KEY)'),'merge first');
 assert.match(effect,/\.then\(r=>\{\s*if\(!r\)return;\s*try\{localStorage\.removeItem/,'clear only after a successful merge');
});

test('F1b progress: strict parsing, tracker link only from a valid number, paid never shown as shipped',async()=>{
 const {orderProgress,progressStepIndex,trackingUrl,carrierLabel}=await import('../../lib/customer/orderProgress.ts');
 assert.equal(orderProgress(null),null);assert.equal(orderProgress({stage:'lost',updated_at:'x'}),null);
 assert.deepEqual(orderProgress({stage:'shipped',carrier:'evil',tracking_number:'<script>',updated_at:'2026-12-01T00:00:00Z',actor:'x@y'}),
  {stage:'shipped',carrier:null,tracking_number:null,updated_at:'2026-12-01T00:00:00Z'},'unknown carrier/number dropped, actor never kept');
 assert.equal(progressStepIndex(null),0,'confirmed only');
 assert.deepEqual(['in_production','shipped','delivered'].map(stage=>progressStepIndex({stage,carrier:null,tracking_number:null,updated_at:''} as never)),[1,2,3]);
 assert.equal(trackingUrl('RR123456785UA'),'https://t.17track.net/en#nums=RR123456785UA');
 assert.equal(trackingUrl('javascript:alert(1)'),null);assert.equal(trackingUrl(null),null);
 assert.equal(carrierLabel('ukrposhta'),'Ukrposhta');assert.equal(carrierLabel('x'),null);
 const [o]=accountOrders([{order_number:'FEYA-100001',status:'paid',currency:'EUR',total_minor:100,created_at:'2026-12-01T10:00:00Z',lines:[],
  progress:{stage:'in_production',carrier:null,tracking_number:null,updated_at:'2026-12-02T10:00:00Z'}}])!;
 assert.equal(o.progress?.stage,'in_production');
 const ui=readFileSync('components/customer/account/AccountSections.tsx','utf8');
 assert.match(ui,/if\(order\.status==='refunded'\)return null;/,'no progress steps on a refunded order');
 assert.match(ui,/rel="noopener noreferrer"/);
});
