import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const sql=await readFile(new URL('../../supabase/customer-shared/customer_data_prototype_v1.sql',import.meta.url),'utf8');
const I='fixture:independent-provider',J='fixture:second-provider';
const A='subject-a',B='subject-b',P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
async function fresh(){
 const db=await PGlite.create();
 await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create role unrelated_role;grant usage on schema public to anon,authenticated,service_role,unrelated_role;create table public.feya_pay_orders_v1(id uuid);grant select on public.feya_pay_orders_v1 to authenticated;create schema auth;create table auth.users(id uuid primary key);");
 return db;
}
async function resolve(db,i,s){return (await db.query('select public.feya_customer_shared_resolve_v1($1,$2) id',[i,s])).rows[0].id;}
async function read(db,i,s){return (await db.query('select public.feya_customer_shared_saved_read_v1($1,$2) ids',[i,s])).rows[0].ids;}
async function apply(db,i,s,a,ids){return (await db.query('select public.feya_customer_shared_saved_apply_v1($1,$2,$3,$4::uuid[]) ids',[i,s,a,ids])).rows[0].ids;}
test('private namespace in a mixed database: no customer/legacy grants, no changes to legacy auth or payment table',async()=>{
 const db=await fresh();
 try{
  await db.exec(sql);
  const state=(await db.query("select has_table_privilege('authenticated','public.feya_pay_orders_v1','select') as legacy_unchanged,(select count(*)::int from auth.users) as legacy_users,(select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='feya_customer_v1' and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity) as private_rls")).rows[0];
  assert.deepEqual(state,{legacy_unchanged:true,legacy_users:0,private_rls:2});
  for(const role of ['anon','authenticated','unrelated_role']){
   await db.exec('set role '+role);
   await assert.rejects(()=>db.query('select * from feya_customer_v1.identities'),/permission denied/i);
   await assert.rejects(()=>db.query('select * from feya_customer_v1.saved_looks'),/permission denied/i);
   await assert.rejects(()=>resolve(db,I,A),/permission denied/i);
   await assert.rejects(()=>read(db,I,A),/permission denied/i);
   await assert.rejects(()=>apply(db,I,A,'merge',[P]),/permission denied/i);
   await db.exec('reset role');
  }
  assert.equal((await db.query("select count(*)::int n from feya_customer_v1.identities")).rows[0].n,0);
 }finally{await db.close();}
});
test('server-only gateway resolves stable provider subjects, keeps saved looks separate and rejects malformed/unknown subjects',async()=>{
 const db=await fresh();
 try{
  await db.exec(sql);await db.exec('set role service_role');
  const a=await resolve(db,I,A),b=await resolve(db,I,B),c=await resolve(db,J,A);
  assert.notEqual(a,b);assert.notEqual(a,c);assert.notEqual(b,c);
  assert.equal(await resolve(db,I,A),a);
  await assert.rejects(()=>resolve(db,'',A),/invalid_verified_subject/);
  await assert.rejects(()=>resolve(db,I,'  '),/invalid_verified_subject/);
  await assert.rejects(()=>read(db,I,'unknown'),/customer_required/);
  await assert.rejects(()=>apply(db,I,'unknown','merge',[P]),/customer_required/);
  assert.deepEqual(await read(db,I,A),[]);
  assert.deepEqual(await apply(db,I,A,'merge',[P,P]),[P]);
  assert.deepEqual(await apply(db,I,A,'merge',[Q]),[Q,P]);
  assert.deepEqual(await apply(db,I,B,'merge',[Q]),[Q]);
  assert.deepEqual(await read(db,J,A),[]);
  assert.deepEqual(await read(db,I,B),[Q]);
  await assert.rejects(()=>apply(db,I,A,'remove',[P,Q]),/invalid_saved_looks_command/);
  const large=Array.from({length:207},(_,i)=>'30000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
  await assert.rejects(()=>apply(db,I,A,'merge',large),/saved_looks_limit/);
  assert.deepEqual(await read(db,I,A),[Q,P]);
  assert.deepEqual(await apply(db,I,A,'remove',[P]),[Q]);
  assert.deepEqual(await read(db,I,B),[Q]);
  await assert.rejects(()=>db.query("update feya_customer_v1.identities set subject='hijack' where customer_id=$1",[a]),/permission denied/i);
  await assert.rejects(()=>db.query('delete from feya_customer_v1.identities where customer_id=$1',[a]),/permission denied/i);
  await db.exec('reset role');
  assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);
 }finally{await db.close();}
});
test('repeated bootstrap refuses a parallel customer authority',async()=>{
 const db=await fresh();
 try{
  await db.exec('create table public.feya_customer_saved_looks_v1(id uuid)');
  await assert.rejects(()=>db.exec(sql),/reconcile the authoritative storage/);
  await db.exec('rollback');
  assert.equal((await db.query("select to_regnamespace('feya_customer_v1') is null as absent")).rows[0].absent,true);
 }finally{await db.close();}
});
