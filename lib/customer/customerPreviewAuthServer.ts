import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {customerPreviewConfig,CUSTOMER_SESSION_COOKIE,ownsCustomerCookie,verifiedPreviewCustomer} from './customerPreviewPolicy';

export async function createCustomerPreviewClient(config:NonNullable<ReturnType<typeof customerPreviewConfig>>){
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
export async function readCustomerPreviewIdentity(client:Awaited<ReturnType<typeof createCustomerPreviewClient>>,config:NonNullable<ReturnType<typeof customerPreviewConfig>>){
 const {data,error}=await client.auth.getUser();
 if(error&&error.name!=='AuthSessionMissingError')throw new Error('customer_session_unavailable');
 return verifiedPreviewCustomer(data.user,config.emails);
}
