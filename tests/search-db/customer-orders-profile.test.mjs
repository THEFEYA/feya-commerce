import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const root=new URL('../../supabase/customer-shared/',import.meta.url);
const base=await readFile(new URL('hosted_install_candidate_v1.sql',root),'utf8');
const candidate=await readFile(new URL('orders_profile_candidate_v1.sql',root),'utf8');
const suspend=await readFile(new URL('orders_profile_suspend_candidate_v1.sql',root),'utf8');
const byEmail=await readFile(new URL('orders_by_email_candidate_v1.sql',root),'utf8');
const byEmailRollback=await readFile(new URL('orders_by_email_rollback_candidate_v1.sql',root),'utf8');
const sha=t=>createHash('sha256').update(t).digest('hex');
const ISS='authjs:otp-v1';
async function fresh(){
 const db=await PGlite.create();
 // Observed hosted shape: public default EXECUTE grants, payment table with RLS and no service_role SELECT.
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
  grant usage on schema public to anon,authenticated,service_role;
  alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
  create table public.feya_pay_orders_v1(order_id uuid primary key,order_number text unique not null,kind text not null,status text not null,
   currency text not null default 'EUR',total_minor bigint not null default 10000,merchandise_minor bigint not null default 9000,extras_minor bigint not null default 0,
   shipping_minor bigint not null default 1000,remote_minor bigint not null default 0,handling_minor bigint not null default 0,refunded_minor bigint not null default 0,
   snapshot jsonb not null default '{"lines":[{"title":"Gold armor","option_label":"Full look","color":"Gold","size":"M","quantity":1,"line_minor":9000,"image":"https://example.test/a.jpg"}],"delivery":{"method":"standard"},"buyer":{"email":"x"}}',
   buyer_email text,buyer_name text,country_code text,access_token_sha256 text unique not null,created_at timestamptz not null default now(),paid_at timestamptz);
  alter table public.feya_pay_orders_v1 enable row level security;
  revoke all on public.feya_pay_orders_v1 from anon,authenticated,service_role;
  create schema auth;create table auth.users(id uuid primary key);`);
 const rows=[['11111111-1111-4111-8111-000000000001','FEYA-000001','customer','paid','a@example.test','T1'],
  ['11111111-1111-4111-8111-000000000002','FEYA-000002','customer','paid','b@example.test','T2'],
  ['11111111-1111-4111-8111-000000000003','FEYA-000003','customer','cancelled','a@example.test','T3'],
  ['11111111-1111-4111-8111-000000000004','FEYA-000004','test','paid',null,'T4'],
  ['11111111-1111-4111-8111-000000000005','FEYA-000005','customer','pending_payment','a@example.test','T5'],
  ['11111111-1111-4111-8111-000000000006','FEYA-000006','customer','partially_refunded',' A@Example.test ','T6']];
 for(const [id,num,kind,status,email,tok] of rows)
  await db.query('insert into public.feya_pay_orders_v1(order_id,order_number,kind,status,buyer_email,buyer_name,country_code,access_token_sha256,paid_at) values($1,$2,$3,$4,$5,$6,$7,$8,now())',
   [id,num,kind,status,email,email?'Private Buyer':null,email?'ES':null,sha(tok)]);
 await db.exec(base);
 return db;
}
async function as(db,role,sql,params){await db.exec('set role '+role);try{return (await db.query(sql,params)).rows;}finally{await db.exec('reset role');}}
const one=async(db,sql,params)=>(await as(db,'service_role',sql,params))[0];
test('F1a-2 installs atomically, closed to anon/authenticated, order links definer-only, payments still unreadable',async()=>{
 const db=await fresh();
 try{
  await db.exec(candidate);
  for(const role of ['anon','authenticated']){
   for(const t of ['profiles','order_links','privacy_requests'])await assert.rejects(()=>as(db,role,'select * from feya_customer_v1.'+t),/permission denied/i);
   for(const call of ["select public.feya_customer_profile_read_v1('authjs:otp-v1','s')","select public.feya_customer_orders_read_v1('authjs:otp-v1','s')",
    "select public.feya_customer_order_claim_v1('authjs:otp-v1','s','a@example.test','"+sha('T1')+"')","select public.feya_customer_privacy_export_v1('authjs:otp-v1','s')"])
    await assert.rejects(()=>as(db,role,call),/permission denied/i);
  }
  await assert.rejects(()=>as(db,'service_role','select * from feya_customer_v1.order_links'),/permission denied/i);
  await assert.rejects(()=>as(db,'service_role','select * from public.feya_pay_orders_v1'),/permission denied/i);
  await assert.rejects(()=>db.exec(candidate),/already exist/);
  await db.exec('rollback');
 }finally{await db.close();}
});
test('claim needs token + verified email + completed customer purchase; one owner per order; uniform refusal',async()=>{
 const db=await fresh();
 try{
  await db.exec(candidate);
  await one(db,"select public.feya_customer_shared_resolve_v1($1,'subject-a')",[ISS]);
  await one(db,"select public.feya_customer_shared_resolve_v1($1,'subject-b')",[ISS]);
  const claim=async(sub,email,tok)=>(await one(db,'select public.feya_customer_order_claim_v1($1,$2,$3,$4) as r',[ISS,sub,email,tok]))?.r;
  assert.deepEqual(await claim('subject-a','a@example.test',sha('T1')),{ok:true,order_number:'FEYA-000001'});
  assert.deepEqual(await claim('subject-a','a@example.test',sha('T1')),{ok:true,order_number:'FEYA-000001'},'idempotent');
  assert.deepEqual(await claim('subject-a','a@example.test',sha('T6')),{ok:true,order_number:'FEYA-000006'},'stored email normalised');
  const refused={ok:false,code:'not_claimable'};
  for(const [email,tok] of [['a@example.test',sha('T2')],['a@example.test',sha('T3')],['a@example.test',sha('T4')],['a@example.test',sha('T5')],
   ['a@example.test',sha('nope')],['A@example.test',sha('T1')],['a@example.test','not-a-hash'],['a@example.test',null]])
   assert.deepEqual(await claim('subject-a',email,tok),refused,String(tok));
  assert.deepEqual(await claim('subject-b','a@example.test',sha('T1')),refused,'second customer cannot take a linked order');
  await assert.rejects(()=>claim('unknown','a@example.test',sha('T1')),/customer_required/);
  const a=(await one(db,'select public.feya_customer_orders_read_v1($1,$2) as r',[ISS,'subject-a'])).r;
  assert.deepEqual(a.map(o=>o.order_number).sort(),['FEYA-000001','FEYA-000006']);
  const text=JSON.stringify(a);for(const forbidden of ['buyer_email','buyer_name','Private Buyer','a@example.test','access_token','snapshot'])assert.equal(text.includes(forbidden),false,forbidden);
  assert.deepEqual(a.find(o=>o.order_number==='FEYA-000001').lines,[{title:'Gold armor',option:'Full look',color:'Gold',size:'M',quantity:1,line_minor:9000,image:'https://example.test/a.jpg'}]);
  assert.deepEqual((await one(db,'select public.feya_customer_orders_read_v1($1,$2) as r',[ISS,'subject-b'])).r,[]);
 }finally{await db.close();}
});
test('profile validation, single open deletion request, export records an audit row and contains only own data',async()=>{
 const db=await fresh();
 try{
  await db.exec(candidate);
  await one(db,"select public.feya_customer_shared_resolve_v1($1,'subject-a')",[ISS]);
  const w=(n,u)=>one(db,'select public.feya_customer_profile_write_v1($1,$2,$3,$4) as r',[ISS,'subject-a',n,u]);
  assert.deepEqual((await one(db,'select public.feya_customer_profile_read_v1($1,$2) as r',[ISS,'subject-a'])).r,{display_name:null,measurement_unit:'cm'});
  for(const [n,u] of [['Ok','mm'],['x'.repeat(81),'cm'],['bad\nname','in'],['Ok',null]])await assert.rejects(()=>w(n,u),/invalid_profile/);
  assert.deepEqual((await w('  Alexandra ','in')).r,{display_name:'Alexandra',measurement_unit:'in'});
  assert.deepEqual((await w('','cm')).r,{display_name:null,measurement_unit:'cm'});
  const d1=(await one(db,'select public.feya_customer_privacy_deletion_request_v1($1,$2) as r',[ISS,'subject-a'])).r;
  const d2=(await one(db,'select public.feya_customer_privacy_deletion_request_v1($1,$2) as r',[ISS,'subject-a'])).r;
  assert.equal(d1.status,'received');assert.equal(d1.created_at,d2.created_at);
  await one(db,'select public.feya_customer_order_claim_v1($1,$2,$3,$4)',[ISS,'subject-a','a@example.test',sha('T1')]);
  const ex=(await one(db,'select public.feya_customer_privacy_export_v1($1,$2) as r',[ISS,'subject-a'])).r;
  assert.deepEqual(Object.keys(ex).sort(),['customer_since','orders','privacy_requests','profile','saved_product_ids']);
  assert.equal(ex.orders.length,1);assert.deepEqual(ex.saved_product_ids,[]);
  assert.deepEqual(ex.privacy_requests.map(r=>r.kind+':'+r.status),['deletion:received','export:completed']);
  assert.equal((await db.query("select count(*)::int n from feya_customer_v1.privacy_requests where kind='export'")).rows[0].n,1);
 }finally{await db.close();}
});
test('scoped suspension denies the server role and preserves every row',async()=>{
 const db=await fresh();
 try{
  await db.exec(candidate);
  await one(db,"select public.feya_customer_shared_resolve_v1($1,'subject-a')",[ISS]);
  await one(db,'select public.feya_customer_order_claim_v1($1,$2,$3,$4)',[ISS,'subject-a','a@example.test',sha('T1')]);
  await one(db,'select public.feya_customer_profile_write_v1($1,$2,$3,$4)',[ISS,'subject-a','A','cm']);
  await db.exec(suspend);
  await assert.rejects(()=>one(db,'select public.feya_customer_orders_read_v1($1,$2)',[ISS,'subject-a']),/permission denied/i);
  await assert.rejects(()=>one(db,'select public.feya_customer_order_claim_v1($1,$2,$3,$4)',[ISS,'subject-a','a@example.test',sha('T1')]),/permission denied/i);
  assert.equal((await db.query('select count(*)::int n from feya_customer_v1.order_links')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from feya_customer_v1.profiles')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from public.feya_pay_orders_v1')).rows[0].n,6);
 }finally{await db.close();}
});
test('unexpected default ACL aborts the complete F1a-2 install without partial objects',async()=>{
 const db=await fresh();
 try{
  for(const setup of ['alter default privileges in schema feya_customer_v1 grant select on tables to unexpected_reader',
   'alter default privileges in schema public grant execute on functions to unexpected_reader']){
   const db2=await fresh();
   try{
    await db2.exec('create role unexpected_reader;'+setup);
    await assert.rejects(()=>db2.exec(candidate),/Unexpected direct customer ACL/,setup);
    await db2.exec('rollback');
    assert.equal((await db2.query("select to_regclass('feya_customer_v1.order_links') is null and to_regclass('feya_customer_v1.profiles') is null as absent")).rows[0].absent,true);
    assert.equal((await db2.query("select count(*)::int n from pg_proc where proname like 'feya_customer_order%' or proname like 'feya_customer_profile%'")).rows[0].n,0);
   }finally{await db2.close();}
  }
 }finally{await db.close();}
});

// F1a-2b: owner decision 13:25 — paid orders placed with the verified email appear automatically.
const UA='aaaaaaaa-0000-4000-8000-000000000001',UB='aaaaaaaa-0000-4000-8000-000000000002',UC='aaaaaaaa-0000-4000-8000-000000000003';
async function withUsers(db){
 await db.exec(`insert into next_auth.users(id,email,"emailVerified") values('${UA}','a@example.test',now()),('${UB}','b@example.test',now()),('${UC}','c@example.test',null);`);
 await db.query("insert into public.feya_pay_orders_v1(order_id,order_number,kind,status,buyer_email,access_token_sha256,paid_at) values('11111111-1111-4111-8111-000000000007','FEYA-000007','test','paid','a@example.test',$1,now()),('11111111-1111-4111-8111-000000000008','FEYA-000008','customer','paid','c@example.test',$2,now())",[sha('T7'),sha('T8')]);
 for(const u of [UA,UB,UC])await one(db,'select public.feya_customer_shared_resolve_v1($1,$2)',[ISS,u]);
}
const orders=async(db,iss,sub)=>(await one(db,'select public.feya_customer_orders_read_v1($1,$2) as r',[iss,sub])).r;
test('email rule: verified email sees own paid customer+test orders, never pending/cancelled/others; email never taken from the caller',async()=>{
 const db=await fresh();
 try{
  await db.exec(candidate);await db.exec(byEmail);await withUsers(db);
  const a=await orders(db,ISS,UA);
  assert.deepEqual(a.map(o=>o.order_number).sort(),['FEYA-000001','FEYA-000006','FEYA-000007'],'paid, partially refunded (normalised email) and staff test order');
  assert.deepEqual(a.map(o=>o.kind).sort(),['customer','customer','test']);
  const text=JSON.stringify(a);for(const forbidden of ['buyer_email','buyer_name','Private Buyer','a@example.test','access_token','snapshot','"buyer"'])assert.equal(text.includes(forbidden),false,forbidden);
  assert.deepEqual((await orders(db,ISS,UB)).map(o=>o.order_number),['FEYA-000002']);
  assert.deepEqual(await orders(db,ISS,UC),[],'unverified email sees nothing');
  await one(db,"select public.feya_customer_shared_resolve_v1('other-issuer',$1)",[UA]);
  assert.deepEqual(await orders(db,'other-issuer',UA),[],'only the OTP issuer maps subject to an email');
  await one(db,"select public.feya_customer_shared_resolve_v1($1,'not-a-uuid')",[ISS]);
  assert.deepEqual(await orders(db,ISS,'not-a-uuid'),[]);
  await assert.rejects(()=>orders(db,ISS,'aaaaaaaa-0000-4000-8000-00000000000f'),/customer_required/);
  // one order, one customer: an order linked to someone else disappears from the email view.
  await db.query("insert into feya_customer_v1.order_links(order_id,customer_id,method) select '11111111-1111-4111-8111-000000000001',customer_id,'receipt_token_and_verified_email_v1' from feya_customer_v1.identities where subject=$1",[UB]);
  assert.deepEqual((await orders(db,ISS,UA)).map(o=>o.order_number).sort(),['FEYA-000006','FEYA-000007']);
  assert.deepEqual((await orders(db,ISS,UB)).map(o=>o.order_number).sort(),['FEYA-000001','FEYA-000002'],'linked order still shown to its holder');
  // export uses the same read
  assert.deepEqual((await one(db,'select public.feya_customer_privacy_export_v1($1,$2) as r',[ISS,UA])).r.orders.map(o=>o.order_number).sort(),['FEYA-000006','FEYA-000007']);
  for(const role of ['anon','authenticated'])await assert.rejects(()=>as(db,role,"select public.feya_customer_orders_read_v1('authjs:otp-v1','"+UA+"')"),/permission denied/i);
  await assert.rejects(()=>as(db,'service_role','select * from next_auth.users u join public.feya_pay_orders_v1 o on true'),/permission denied/i);
  await assert.rejects(()=>db.exec(byEmail),/already applied/);
  await db.exec('rollback');
 }finally{await db.close();}
});
test('email rule rollback restores receipt-only history; grants unchanged; suspension still denies',async()=>{
 const db=await fresh();
 try{
  await db.exec(candidate);await db.exec(byEmail);await withUsers(db);
  const acl=async()=>(await db.query("select proacl::text a,prosecdef d from pg_proc where oid='public.feya_customer_orders_read_v1(text,text)'::regprocedure")).rows[0];
  const before=await acl();
  await db.exec(byEmailRollback);
  assert.deepEqual(await acl(),before);
  assert.deepEqual(await orders(db,ISS,UA),[],'no receipt claim -> no history');
  await one(db,'select public.feya_customer_order_claim_v1($1,$2,$3,$4)',[ISS,UA,'a@example.test',sha('T1')]);
  assert.deepEqual((await orders(db,ISS,UA)).map(o=>o.order_number),['FEYA-000001']);
  await db.exec(byEmail);
  await db.exec(suspend);
  await assert.rejects(()=>orders(db,ISS,UA),/permission denied/i);
 }finally{await db.close();}
});
