import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const sql=readFileSync('supabase/customer-auth/pilot_signup_guard.sql','utf8');
test('provider signup guard is default-deny and only the auth hook role can invoke it',async()=>{
 const db=new PGlite();
 try{
  await db.exec('create role anon;create role authenticated;create role service_role;create role supabase_auth_admin;create schema auth;create table auth.users(id uuid);');
  await db.exec(sql);
  const event=(email,provider='email')=>({user:{email,app_metadata:{provider}}});
  const verdict=async(e)=> (await db.query('select feya_customer_pilot.before_user_created($1::jsonb) as verdict',[JSON.stringify(e)])).rows[0].verdict;
  await db.exec('set role supabase_auth_admin');
  assert.equal((await verdict(event('approved@example.test'))).error.http_code,403);
  await db.exec('reset role');
  await db.exec("insert into feya_customer_pilot.allowed_email(email) values ('approved@example.test')");
  await db.exec('set role supabase_auth_admin');
  assert.deepEqual(await verdict(event(' APPROVED@example.test ')),{});
  for(const e of [event('other@example.test'),event('approved@example.test','google'),event(null),{},null])
   assert.equal((await verdict(e)).error.http_code,403);
  await db.exec('reset role');
  for(const role of ['anon','authenticated','service_role']){
   await db.exec('set role '+role);
   await assert.rejects(()=>verdict(event('approved@example.test')),/permission denied/i);
   await assert.rejects(()=>db.query('select email from feya_customer_pilot.allowed_email'),/permission denied/i);
   await db.exec('reset role');
  }
 }finally{await db.close();}
});
test('provider signup guard refuses a commerce schema',async()=>{
 const db=new PGlite();
 try{
  await db.exec('create schema auth;create table auth.users(id uuid);create table public.feya_commerce_test(id int)');
  await assert.rejects(()=>db.exec(sql),/Customer bootstrap forbidden in commerce database/);
  await db.exec('rollback');
  assert.equal((await db.query("select to_regnamespace('feya_customer_pilot') as schema")).rows[0].schema,null);
 }finally{await db.close();}
});
