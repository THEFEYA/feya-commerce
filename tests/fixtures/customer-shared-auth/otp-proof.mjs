import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createSharedOtpFlow,SHARED_CUSTOMER_ISSUER,SHARED_CUSTOMER_SESSION} from '../../../lib/customer/sharedOtpFlow.ts';
import {customerOtpStore} from '../../../lib/customer/sharedOtpStore.ts';

export async function proveOtp({db,adapter,trusted,guest,check,report}){
 const addresses=['otp-a@example.test','otp-b@example.test','otp-expiry@example.test','otp-lock@example.test','otp-race@example.test','otp-fail@example.test','otp-resend@example.test','otp-quota@example.test','otp-global@example.test'];
 const mailbox=new Map();
 const store=customerOtpStore(trusted);
 const secret=randomBytes(48).toString('base64url');
 const flow=createSharedOtpFlow({adapter,store,secret,origin:'https://customer-preview.example.test',emails:new Set(addresses),
  async deliver(m){
   assert.match(m.code,/^\d{6}$/);
   const q=(await db.query('select state,token_hash from next_auth.otp_challenges where identifier=$1',[m.email])).rows[0];
   assert.equal(q.state,'ready');assert.match(q.token_hash,/^[0-9a-f]{64}$/);assert.notEqual(q.token_hash,m.code);
   if(m.email===addresses[5])throw Error('Synthetic delivery failure');
   mailbox.set(m.email,m.code);
  }});
 const first='11111111-1111-4111-8111-111111111111',second='22222222-2222-4222-8222-222222222222';
 async function start(email){const r=await flow.start(email);assert.equal(r.ok,true,'Expected OTP reservation and delivery');assert.ok(mailbox.has(email));return r.challenge;}
 async function verify(email,ch){const r=await flow.verify(email,ch,mailbox.get(email));assert.equal(r.ok,true,'Expected valid OTP');return r;}
 async function rpc(name,params){const r=await trusted.rpc(name,params);assert.equal(Boolean(r.error),false);return r.data;}
 async function privateList(raw,action,ids){
  const found=await flow.identity(raw);if(!found)throw Error('sign_in_required');
  const p={p_issuer:found.identity.issuer,p_subject:found.identity.subject};
  if(action==='resolve')return rpc('feya_customer_shared_resolve_v1',p);
  if(action==='read')return rpc('feya_customer_shared_saved_read_v1',p);
  return rpc('feya_customer_shared_saved_apply_v1',{...p,p_action:action,p_ids:ids});
 }
 const wrong=code=>code==='000000'?'111111':'000000';
 let a,b;
 await check('OTP: closed schema/RPC, no unapproved mail or rate-limit bypass',async()=>{
  for(const role of ['anon','authenticated']){
   await db.query('set role '+role);
   await assert.rejects(()=>db.query('select * from next_auth.otp_challenges'),/permission denied/i);
   await assert.rejects(()=>db.query("select public.feya_customer_otp_reserve_v1('denied@example.test')"),/permission denied/i);
   await db.query('reset role');
  }
  assert.ok((await guest.rpc('feya_customer_otp_reserve_v1',{p_identifier:'denied@example.test'})).error);
  assert.deepEqual(await flow.start('denied@example.test'),{ok:false,code:'not_available'});
  assert.equal(mailbox.size,0);
 });
 await check('OTP: six digits, wrong code, opaque hashed session and one-time replay denial',async()=>{
  const ch=await start(addresses[0]);const code=mailbox.get(addresses[0]);
  assert.deepEqual(await flow.start(addresses[0]),{ok:false,code:'try_later'});
  assert.deepEqual(await flow.verify(addresses[0],ch,wrong(code)),{ok:false,code:'code_invalid'});
  a=await verify(addresses[0],ch);
  assert.equal(a.identity.email,addresses[0]);assert.equal(a.identity.issuer,SHARED_CUSTOMER_ISSUER);
  assert.ok(a.sessionCookie.startsWith(SHARED_CUSTOMER_SESSION+'='));
  for(const p of [/;\s*HttpOnly/i,/;\s*Secure/i,/;\s*SameSite=Strict/i,/;\s*Path=\/api\/customer(?:;|$)/i])assert.match(a.sessionCookie,p);
  assert.ok(!/;\s*Domain=/i.test(a.sessionCookie));
  const row=(await db.query('select "sessionToken" from next_auth.sessions where "userId"=$1',[a.identity.subject])).rows[0];
  assert.match(row.sessionToken,/^[0-9a-f]{64}$/);assert.notEqual(row.sessionToken,a.sessionToken);
  assert.equal(await flow.identity(row.sessionToken),null);
  assert.equal((await flow.identity(a.sessionToken)).identity.subject,a.identity.subject);
  assert.deepEqual(await flow.verify(addresses[0],ch,code),{ok:false,code:'code_invalid'});
 });
 await check('OTP: second identity, private data isolation, no legacy JWT',async()=>{
  b=await verify(addresses[1],await start(addresses[1]));
  assert.notEqual(a.identity.subject,b.identity.subject);
  await privateList(a.sessionToken,'resolve');await privateList(b.sessionToken,'resolve');
  assert.deepEqual(await privateList(a.sessionToken,'merge',[first]),[first]);
  assert.deepEqual(await privateList(b.sessionToken,'read'),[]);
  assert.deepEqual(await privateList(b.sessionToken,'merge',[second]),[second]);
  assert.deepEqual(await privateList(a.sessionToken,'read'),[first]);
  const result=await fetch(trusted.supabaseUrl+'/rest/v1/feya_pay_orders_v1?select=id',{headers:{apikey:guest.supabaseKey,Authorization:'Bearer '+a.sessionToken}});
  assert.equal(result.ok,false);
  assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);
 });
 await check('OTP: expiry, five attempts, and failed delivery invalidate challenge',async()=>{
  const expired=await start(addresses[2]);
  await db.query("update next_auth.otp_challenges set expires_at=now()-interval '1 second' where identifier=$1",[addresses[2]]);
  assert.deepEqual(await flow.verify(addresses[2],expired,mailbox.get(addresses[2])),{ok:false,code:'code_invalid'});
  const locked=await start(addresses[3]),code=mailbox.get(addresses[3]);
  await Promise.all(Array.from({length:5},()=>flow.verify(addresses[3],locked,wrong(code))));
  assert.deepEqual(await flow.verify(addresses[3],locked,code),{ok:false,code:'code_invalid'});
  const row=(await db.query('select attempts,state,token_hash from next_auth.otp_challenges where identifier=$1',[addresses[3]])).rows[0];
  assert.deepEqual(row,{attempts:5,state:'invalid',token_hash:null});
  assert.deepEqual(await flow.start(addresses[5]),{ok:false,code:'email_unavailable'});
  const failed=(await db.query('select state,token_hash from next_auth.otp_challenges where identifier=$1',[addresses[5]])).rows[0];
  assert.deepEqual(failed,{state:'invalid',token_hash:null});
 });
 await check('OTP: concurrent issue and verification cannot duplicate session or consume twice',async()=>{
  const starts=await Promise.all([flow.start(addresses[4]),flow.start(addresses[4])]);
  assert.equal(starts.filter(r=>r.ok).length,1);assert.equal(starts.filter(r=>!r.ok&&r.code==='try_later').length,1);
  const ch=starts.find(r=>r.ok).challenge,code=mailbox.get(addresses[4]);
  const r=await Promise.all([flow.verify(addresses[4],ch,code),flow.verify(addresses[4],ch,code)]);
  assert.equal(r.filter(x=>x.ok).length,1);
  assert.equal((await db.query('select count(*)::int n from next_auth.sessions s join next_auth.users u on u.id=s."userId" where u.email=$1',[addresses[4]])).rows[0].n,1);
 });
 await check('OTP: resend supersedes old challenge; recipient/global quotas are durable',async()=>{
  const old=await start(addresses[6]),oldCode=mailbox.get(addresses[6]);
  await db.query("update next_auth.otp_challenges set last_sent_at=now()-interval '61 seconds' where identifier=$1",[addresses[6]]);
  const fresh=await start(addresses[6]);assert.notEqual(fresh,old);
  assert.deepEqual(await flow.verify(addresses[6],old,oldCode),{ok:false,code:'code_invalid'});
  await verify(addresses[6],fresh);
  await start(addresses[7]);
  await db.query("update next_auth.otp_challenges set last_sent_at=now()-interval '61 seconds',send_count=5 where identifier=$1",[addresses[7]]);
  assert.deepEqual(await flow.start(addresses[7]),{ok:false,code:'try_later'});
  await db.query("update next_auth.otp_global_limit set hour_count=30,hour_start=now() where singleton");
  assert.deepEqual(await flow.start(addresses[8]),{ok:false,code:'try_later'});
  assert.equal(mailbox.has(addresses[8]),false);
 });
 await check('OTP: logout invalidates bearer and expiry denies private reads',async()=>{
  await flow.logout(a.sessionToken);assert.equal(await flow.identity(a.sessionToken),null);
  await assert.rejects(()=>privateList(a.sessionToken,'read'),/sign_in_required/);
  assert.equal((await flow.identity(b.sessionToken)).identity.subject,b.identity.subject);
  await db.query("update next_auth.sessions set expires=now()-interval '1 second' where \"userId\"=$1",[b.identity.subject]);
  assert.equal(await flow.identity(b.sessionToken),null);await assert.rejects(()=>privateList(b.sessionToken,'read'),/sign_in_required/);
 });
 report.six_digit_otp_proof=true;
}
