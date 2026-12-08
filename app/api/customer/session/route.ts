import 'server-only';
import {connection,type NextRequest} from 'next/server';
import {json,sameOrigin} from '@/lib/payments/access';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {customerPreviewConfig,customerCommand,verifiedPreviewCustomer} from '@/lib/customer/customerPreviewPolicy';
import {createCustomerPreviewClient,readCustomerPreviewIdentity} from '@/lib/customer/customerPreviewAuthServer';

import {sharedCustomerPreviewConfig} from '@/lib/customer/sharedPreviewPolicy';
import {sharedSessionGet,sharedSessionPost} from '@/lib/customer/sharedPreviewServer';

export async function GET(request:NextRequest){
 await connection();
 const shared=sharedCustomerPreviewConfig(process.env);
 if(shared)return sharedSessionGet(request,shared);
 const config=customerPreviewConfig(process.env);
 if(!config)return json({ok:true,enabled:false,customer:null});
 try{
  const client=await createCustomerPreviewClient(config);
  const customer=await readCustomerPreviewIdentity(client,config);
  // Only a verified email is returned; never session tokens or internal identities.
  return json({ok:true,enabled:true,customer:customer?{email:customer.email}:null});
 }catch{return json({ok:false,code:'session_unavailable'},503);}
}
export async function POST(request:NextRequest){
 const shared=sharedCustomerPreviewConfig(process.env);
 if(shared)return sharedSessionPost(request,shared);
 const config=customerPreviewConfig(process.env);
 if(!config)return json({ok:false,code:'preview_disabled'},404);
 if(!sameOrigin(request))return json({ok:false,code:'same_origin_required'},403);
 try{
  const command=customerCommand(await readLimitedJson(request,1024));
  if(!command)return json({ok:false,code:'invalid_request'},400);
  const client=await createCustomerPreviewClient(config);
  if(command.action==='logout'){
   const {error}=await client.auth.signOut({scope:'local'});
   if(error)return json({ok:false,code:'session_unavailable'},503);
   return json({ok:true});
  }
  // Protected pilot only. Never send to arbitrary addresses.
  if(!config.emails.has(command.email))return json({ok:false,code:'not_available'},403);
  if(command.action==='start'){
   const {error}=await client.auth.signInWithOtp({email:command.email,options:{shouldCreateUser:true}});
   if(error)return json({ok:false,code:error.status===429?'try_later':'email_unavailable'},error.status===429?429:503);
   return json({ok:true});
  }
  const {data,error}=await client.auth.verifyOtp({email:command.email,token:command.code,type:'email'});
  const customer=verifiedPreviewCustomer(data.user,config.emails);
  if(error||!customer||customer.email!==command.email){
   if(data.session)await client.auth.signOut({scope:'local'});
   return json({ok:false,code:'code_invalid'},400);
  }
  return json({ok:true,customer:{email:customer.email}});
 }catch(error){
  if(error instanceof BodyError)return json({ok:false,code:'invalid_request'},error.status);
  return json({ok:false,code:'session_unavailable'},503);
 }
}
