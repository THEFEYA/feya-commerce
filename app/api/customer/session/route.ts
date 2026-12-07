import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {connection,type NextRequest} from 'next/server';
import {json,sameOrigin} from '@/lib/payments/access';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {customerPreviewConfig,customerCommand,CUSTOMER_SESSION_COOKIE,ownsCustomerCookie,verifiedPreviewCustomer} from '@/lib/customer/customerPreviewPolicy';

async function authClient(config:NonNullable<ReturnType<typeof customerPreviewConfig>>){
 const jar=await cookies();
 return createServerClient(config.origin,config.key,{
  cookieOptions:{name:CUSTOMER_SESSION_COOKIE,path:'/api/customer',httpOnly:true,secure:true,sameSite:'strict'},
  cookies:{
   getAll:()=>jar.getAll().filter(c=>ownsCustomerCookie(c.name)),
   setAll:items=>{for(const {name,value,options} of items){
    if(ownsCustomerCookie(name))jar.set(name,value,{...options,domain:undefined,path:'/api/customer',httpOnly:true,secure:true,sameSite:'strict'});
   }},
  },
 });
}
export async function GET(){
 await connection();
 const config=customerPreviewConfig(process.env);
 if(!config)return json({ok:true,enabled:false,customer:null});
 try{
  const client=await authClient(config);
  const {data,error}=await client.auth.getUser();
  if(error&&error.name!=='AuthSessionMissingError')return json({ok:false,code:'session_unavailable'},503);
  const customer=verifiedPreviewCustomer(data.user,config.emails);
  // Only a verified email is returned; never session tokens or internal identities.
  return json({ok:true,enabled:true,customer:customer?{email:customer.email}:null});
 }catch{return json({ok:false,code:'session_unavailable'},503);}
}
export async function POST(request:NextRequest){
 const config=customerPreviewConfig(process.env);
 if(!config)return json({ok:false,code:'preview_disabled'},404);
 if(!sameOrigin(request))return json({ok:false,code:'same_origin_required'},403);
 try{
  const command=customerCommand(await readLimitedJson(request,1024));
  if(!command)return json({ok:false,code:'invalid_request'},400);
  const client=await authClient(config);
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
