import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const sql=await readFile(new URL('../../supabase/customer-auth/saved_looks_bootstrap.sql',import.meta.url),'utf8');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',P='11111111-1111-4111-8111-111111111111',Q='22222222-2222-4222-8222-222222222222';
async function fresh(){
 const db=await PGlite.create();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
 grant usage on schema auth,public to anon,authenticated,service_role;
 insert into auth.users values ('${A}'),('${B}');`);
 return db;
}
async function auth(db,id,anonymous=false){
 await db.exec('reset role');
 await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,is_anonymous:anonymous})]);
 await db.exec('set role authenticated');
}
async function apply(db,action,ids){return (await db.query('select public.feya_customer_saved_looks_apply_v1($1,$2::uuid[]) ids',[action,ids])).rows[0].ids;}
test('dedicated bootstrap refuses a commerce schema before writing',async()=>{
 const db=await fresh();
 try{await db.exec('create table public.feya_pay_orders_v1(id uuid)');await assert.rejects(db.exec(sql),/forbidden in commerce/);await db.exec('rollback');assert.equal((await db.query("select to_regclass('public.feya_customer_saved_looks_v1') is null as absent")).rows[0].absent,true);}
 finally{await db.close();}
});
test('two customer subjects, anonymous denial, bounded atomic dedup and deletion',async()=>{
 const db=await fresh();
 try{
  await db.exec(sql);
  await db.exec('set role anon');
  await assert.rejects(db.query('select * from public.feya_customer_saved_looks_v1'),/permission denied/);
  await assert.rejects(apply(db,'merge',[P]),/permission denied/);
  await db.exec('reset role');
  await auth(db,A);
  assert.deepEqual(await apply(db,'merge',[P,P]),[P]);
  assert.deepEqual(await apply(db,'merge',[Q]),[Q,P]);
  assert.deepEqual(await apply(db,'merge',[Q]),[Q,P]);
  await auth(db,B);
  assert.equal((await db.query('select * from public.feya_customer_saved_looks_v1')).rows.length,0);
  assert.deepEqual(await apply(db,'merge',[P]),[P]);
  assert.equal((await db.query('update public.feya_customer_saved_looks_v1 set product_ids=array[]::uuid[] where customer_id=$1 returning customer_id',[A])).rows.length,0);
  await assert.rejects(db.query('insert into public.feya_customer_saved_looks_v1(customer_id) values($1)',[A]),/row-level security/);
  await auth(db,A);
  await assert.rejects(db.query('update public.feya_customer_saved_looks_v1 set customer_id=$1 where customer_id=$2',[B,A]),/permission denied/);
  const large=Array.from({length:207},(_,i)=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0'));
  await assert.rejects(apply(db,'merge',large),/saved_looks_limit/);
  assert.deepEqual((await db.query('select product_ids from public.feya_customer_saved_looks_v1')).rows[0].product_ids,[Q,P]);
  assert.deepEqual(await apply(db,'remove',[P]),[Q]);
  await auth(db,B);
  assert.deepEqual((await db.query('select product_ids from public.feya_customer_saved_looks_v1')).rows[0].product_ids,[P]);
  await auth(db,A,true);
  assert.equal((await db.query('select * from public.feya_customer_saved_looks_v1')).rows.length,0);
  await assert.rejects(apply(db,'merge',[P]),/customer_required/);
  await db.exec('reset role');
  await db.query('delete from auth.users where id=$1',[A]);
  assert.equal((await db.query('select count(*)::int n from public.feya_customer_saved_looks_v1')).rows[0].n,1);
 }finally{await db.close();}
});
