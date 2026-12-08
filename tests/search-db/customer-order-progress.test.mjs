import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const root=new URL('../../supabase/customer-shared/',import.meta.url);
const sql=name=>readFile(new URL(name,root),'utf8');
const [base,profile,byEmail,progress,suspend]=await Promise.all(['hosted_install_candidate_v1.sql','orders_profile_candidate_v1.sql',
 'orders_by_email_candidate_v1.sql','order_progress_candidate_v1.sql','order_progress_suspend_candidate_v1.sql'].map(sql));
const sha=t=>createHash('sha256').update(t).digest('hex');
const ISS='authjs:otp-v1',UA='aaaaaaaa-0000-4000-8000-000000000001';
const O={paid:'11111111-1111-4111-8111-000000000001',partial:'11111111-1111-4111-8111-000000000002',pending:'11111111-1111-4111-8111-000000000003',
 refunded:'11111111-1111-4111-8111-000000000004',other:'11111111-1111-4111-8111-000000000005'};
async function fresh({install=true}={}){
 const db=await PGlite.create();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
  grant usage on schema public to anon,authenticated,service_role;
  alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
  create table public.feya_pay_orders_v1(order_id uuid primary key,order_number text unique not null,kind text not null,status text not null,
   currency text not null default 'EUR',total_minor bigint not null default 10000,merchandise_minor bigint not null default 9000,extras_minor bigint not null default 0,
   shipping_minor bigint not null default 1000,remote_minor bigint not null default 0,handling_minor bigint not null default 0,refunded_minor bigint not null default 0,
   snapshot jsonb not null default '{"lines":[{"title":"Gold armor","option_label":"Full look","color":"Gold","size":"M","quantity":1,"line_minor":9000}],"delivery":{"method":"standard"}}',
   buyer_email text,buyer_name text,country_code text,access_token_sha256 text unique not null,created_at timestamptz not null default now(),paid_at timestamptz);
  alter table public.feya_pay_orders_v1 enable row level security;
  revoke all on public.feya_pay_orders_v1 from anon,authenticated,service_role;
  create schema auth;create table auth.users(id uuid primary key);`);
 const rows=[[O.paid,'FEYA-000001','customer','paid','a@example.test'],[O.partial,'FEYA-000002','customer','partially_refunded','a@example.test'],
  [O.pending,'FEYA-000003','customer','pending_payment','a@example.test'],[O.refunded,'FEYA-000004','customer','refunded','a@example.test'],
  [O.other,'FEYA-000005','customer','paid','b@example.test']];
 for(const [id,num,kind,status,email] of rows)await db.query('insert into public.feya_pay_orders_v1(order_id,order_number,kind,status,buyer_email,access_token_sha256,paid_at) values($1,$2,$3,$4,$5,$6,now())',[id,num,kind,status,email,sha(num)]);
 await db.exec(base);await db.exec(profile);await db.exec(byEmail);
 await db.exec(`insert into next_auth.users(id,email,"emailVerified") values('${UA}','a@example.test',now());`);
 if(install)await db.exec(progress);
 return db;
}
async function as(db,role,q,p){await db.exec('set role '+role);try{return (await db.query(q,p)).rows;}finally{await db.exec('reset role');}}
const svc=async(db,q,p)=>(await as(db,'service_role',q,p))[0];
const record=(db,order,stage,carrier=null,tracking=null,req=randomUUID(),actor='owner@example.test')=>
 svc(db,'select public.feya_order_progress_record_v1($1,$2,$3,$4,$5,$6) as r',[req,order,stage,carrier,tracking,actor]).then(x=>x.r);
const customerOrders=async db=>(await svc(db,'select public.feya_customer_orders_read_v1($1,$2) as r',[ISS,UA])).r;

test('F1b installs closed: table append-only and unreachable, functions service-only definer; payments still unreadable',async()=>{
 const db=await fresh();
 try{
  for(const role of ['anon','authenticated','service_role'])
   await assert.rejects(()=>as(db,role,'select * from feya_customer_v1.order_progress_events'),/permission denied/i,role);
  for(const role of ['anon','authenticated'])for(const call of [`select public.feya_order_progress_record_v1('${randomUUID()}','${O.paid}','in_production',null,null,'x')`,
   `select public.feya_order_progress_latest_v1(array['${O.paid}']::uuid[])`])await assert.rejects(()=>as(db,role,call),/permission denied/i);
  await assert.rejects(()=>as(db,'service_role','select * from public.feya_pay_orders_v1'),/permission denied/i);
  await record(db,O.paid,'in_production');
  await assert.rejects(()=>db.exec('update feya_customer_v1.order_progress_events set stage=$$shipped$$'),/immutable/);
  await assert.rejects(()=>db.exec('delete from feya_customer_v1.order_progress_events'),/immutable/);
  await assert.rejects(()=>db.exec('truncate feya_customer_v1.order_progress_events'),/immutable/);
  await assert.rejects(()=>db.exec(progress),/already exist/);
  await db.exec('rollback');
 }finally{await db.close();}
});
test('owner records production -> shipped (carrier + normalised number) -> delivered; customer sees latest only, no actor',async()=>{
 const db=await fresh();
 try{
  await svc(db,'select public.feya_customer_shared_resolve_v1($1,$2)',[ISS,UA]);
  assert.equal((await customerOrders(db)).find(o=>o.order_number==='FEYA-000001').progress,null,'paid is not shipped by implication');
  assert.equal((await record(db,O.paid,'in_production','dhl','X1')).carrier,null,'production carries no parcel data');
  let p=(await customerOrders(db)).find(o=>o.order_number==='FEYA-000001').progress;
  assert.equal(p.stage,'in_production');
  await assert.rejects(()=>record(db,O.paid,'shipped'),/feya_progress_carrier_required/);
  await assert.rejects(()=>record(db,O.paid,'shipped','ukrposhta','bad number!'),/feya_progress_tracking_invalid/);
  await assert.rejects(()=>record(db,O.paid,'shipped','fedex-ish','RR1'),/feya_progress_invalid/);
  const req=randomUUID();
  const s=await record(db,O.paid,'shipped',' Ukrposhta ',' rr 123 456 785 ua ',req);
  assert.deepEqual([s.stage,s.carrier,s.tracking_number,s.replayed],['shipped','ukrposhta','RR123456785UA',false]);
  assert.equal((await record(db,O.paid,'shipped','ukrposhta','RR123456785UA',req)).replayed,true,'idempotent');
  await assert.rejects(()=>record(db,O.paid,'delivered',null,null,req),/feya_progress_request_reused/);
  const d=await record(db,O.paid,'delivered');
  assert.deepEqual([d.stage,d.carrier,d.tracking_number],['delivered','ukrposhta','RR123456785UA'],'delivered keeps the shipped parcel');
  p=(await customerOrders(db)).find(o=>o.order_number==='FEYA-000001').progress;
  assert.deepEqual(Object.keys(p).sort(),['carrier','stage','tracking_number','updated_at']);
  assert.equal(p.stage,'delivered');assert.equal(JSON.stringify(await customerOrders(db)).includes('owner@example.test'),false);
  const latest=(await svc(db,'select public.feya_order_progress_latest_v1($1::uuid[]) as r',[[O.paid,O.partial]])).r;
  assert.deepEqual(Object.keys(latest),[O.paid]);assert.equal(latest[O.paid].events,3);assert.equal(latest[O.paid].actor,'owner@example.test');
  assert.deepEqual((await svc(db,'select public.feya_order_progress_latest_v1($1::uuid[]) as r',[[]])).r,{});
 }finally{await db.close();}
});
test('only paid / partially refunded orders take progress; unknown order and bad input refused',async()=>{
 const db=await fresh();
 try{
  assert.equal((await record(db,O.partial,'in_production')).stage,'in_production');
  for(const id of [O.pending,O.refunded])await assert.rejects(()=>record(db,id,'in_production'),/feya_progress_order_not_eligible/);
  await assert.rejects(()=>record(db,'11111111-1111-4111-8111-0000000000ff','in_production'),/feya_progress_order_not_found/);
  await assert.rejects(()=>record(db,O.paid,'lost'),/feya_progress_invalid/);
  await assert.rejects(()=>record(db,O.paid,'in_production',null,null,randomUUID(),''),/feya_progress_invalid/);
  await assert.rejects(()=>record(db,O.paid,'in_production',null,null,null),/feya_progress_invalid/);
 }finally{await db.close();}
});
test('suspension stops owner calls, restores the F1a-2b customer read and keeps every event',async()=>{
 const db=await fresh();
 try{
  await svc(db,'select public.feya_customer_shared_resolve_v1($1,$2)',[ISS,UA]);
  await record(db,O.paid,'in_production');
  const acl=async()=>(await db.query("select proacl::text a from pg_proc where oid='public.feya_customer_orders_read_v1(text,text)'::regprocedure")).rows[0].a;
  const before=await acl();
  await db.exec(suspend);
  await assert.rejects(()=>record(db,O.paid,'shipped','dhl','1234567890'),/permission denied/i);
  assert.equal('progress' in (await customerOrders(db))[0],false);
  assert.equal(await acl(),before);
  assert.equal((await db.query('select count(*)::int n from feya_customer_v1.order_progress_events')).rows[0].n,1);
 }finally{await db.close();}
});
test('F1b refuses to install before F1a-2b and aborts atomically on unexpected default ACL',async()=>{
 const early=await PGlite.create();
 try{
  await early.exec('create role anon;create role authenticated;create role service_role bypassrls;');
  await assert.rejects(()=>early.exec(progress),/missing|must be installed/);
 }finally{await early.close();}
 const db=await fresh({install:false});
 try{
  await db.exec('create role unexpected_reader;alter default privileges in schema public grant execute on functions to unexpected_reader');
  await assert.rejects(()=>db.exec(progress),/Unexpected direct customer ACL/);
  await db.exec('rollback');
  assert.equal((await db.query("select to_regclass('feya_customer_v1.order_progress_events') is null as absent")).rows[0].absent,true);
  assert.equal((await db.query("select count(*)::int n from pg_proc where proname like 'feya_order_progress%'")).rows[0].n,0);
 }finally{await db.close();}
});
