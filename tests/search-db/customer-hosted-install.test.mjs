import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const root=new URL('../../supabase/customer-shared/',import.meta.url);
const install=await readFile(new URL('hosted_install_candidate_v1.sql',root),'utf8');
const suspend=await readFile(new URL('hosted_suspend_candidate_v1.sql',root),'utf8');
async function fresh(){
 const db=await PGlite.create();
 // Include the hosted project's observed public-schema default grants.
 await db.exec("create role anon;create role authenticated;create role service_role bypassrls;grant usage on schema public to anon,authenticated,service_role;alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;create table public.feya_pay_orders_v1(id uuid);grant select on public.feya_pay_orders_v1 to authenticated;insert into public.feya_pay_orders_v1 values ('44444444-4444-4444-8444-444444444444');create schema auth;create table auth.users(id uuid primary key);");
 return db;
}
test('exact atomic hosted candidate verifies ACL/RLS and can suspend without deleting customer or legacy rows',async()=>{
 const db=await fresh();
 try{
  await db.exec(install);
  const x=(await db.query("select (select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('next_auth','feya_customer_v1') and c.relkind='r') as tables,(select count(*)::int from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'feya_customer_shared_%' or p.proname like 'feya_customer_otp_%')) as rpc")).rows[0];
  assert.deepEqual(x,{tables:8,rpc:7});
  for(const role of ['anon','authenticated']){
   await db.exec('set role '+role);
   await assert.rejects(()=>db.query('select * from next_auth.users'),/permission denied/i);
   await assert.rejects(()=>db.query("select public.feya_customer_otp_reserve_v1('a@example.test')"),/permission denied/i);
   await db.exec('reset role');
  }
  await db.exec('set role service_role');
  const id=(await db.query("select public.feya_customer_shared_resolve_v1('fixture:pilot','subject') as id")).rows[0].id;
  assert.ok(id);
  await db.query("select public.feya_customer_shared_saved_apply_v1('fixture:pilot','subject','merge',array['11111111-1111-4111-8111-111111111111'::uuid])");
  await db.exec('reset role');
  await db.exec(suspend);
  await db.exec('set role service_role');
  await assert.rejects(()=>db.query("select public.feya_customer_shared_saved_read_v1('fixture:pilot','subject')"),/permission denied/i);
  await assert.rejects(()=>db.query('select * from next_auth.sessions'),/permission denied/i);
  await db.exec('reset role');
  assert.equal((await db.query('select count(*)::int n from feya_customer_v1.identities')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from feya_customer_v1.saved_looks')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from public.feya_pay_orders_v1')).rows[0].n,1);
  assert.equal((await db.query("select has_table_privilege('authenticated','public.feya_pay_orders_v1','select') as yes")).rows[0].yes,true);
 }finally{await db.close();}
});
test('existing customer authority aborts entire install before either new namespace exists',async()=>{
 const db=await fresh();
 try{
  await db.exec('create function public.feya_customer_otp_reserve_v1(text) returns int language sql as $$select 1$$');
  await assert.rejects(()=>db.exec(install),/Existing customer authority/);
  await db.exec('rollback');
  assert.equal((await db.query("select to_regnamespace('next_auth') is null and to_regnamespace('feya_customer_v1') is null as absent")).rows[0].absent,true);
 }finally{await db.close();}
});
test('unexpected default ACL aborts the complete installation without partial objects',async()=>{
 const db=await fresh();
 try{
  await db.exec('create role unexpected_customer_reader;alter default privileges in schema public grant execute on functions to unexpected_customer_reader');
  await assert.rejects(()=>db.exec(install),/Unexpected direct customer ACL/);
  await db.exec('rollback');
  assert.equal((await db.query("select to_regnamespace('next_auth') is null and to_regnamespace('feya_customer_v1') is null as absent")).rows[0].absent,true);
 }finally{await db.close();}
});
