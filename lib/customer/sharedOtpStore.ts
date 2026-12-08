/** Narrow service-side PostgREST adapter for the atomic OTP RPCs. */
import type {SupabaseClient} from '@supabase/supabase-js';
import type {OtpStore} from './sharedOtpFlow.ts';
export function customerOtpStore(client:SupabaseClient):OtpStore{
 return {
  async reserve(identifier){
   const {data,error}=await client.rpc('feya_customer_otp_reserve_v1',{p_identifier:identifier});
   if(error)throw Error('OTP reservation unavailable');
   if(data!==null&&typeof data!=='string')throw Error('Invalid OTP reservation result');return data;
  },
  async store(identifier,challenge,hash,expires){
   const {data,error}=await client.rpc('feya_customer_otp_store_v1',{p_identifier:identifier,p_challenge:challenge,p_hash:hash,p_expires:expires.toISOString()});
   if(error)throw Error('OTP persistence unavailable');return data===true;
  },
  async consume(identifier,challenge,hash){
   const {data,error}=await client.rpc('feya_customer_otp_consume_v1',{p_identifier:identifier,p_challenge:challenge,p_hash:hash});
   if(error)throw Error('OTP verification unavailable');if(data===null)return null;
   if(!data||data.identifier!==identifier||data.token!==hash||typeof data.expires!=='string')throw Error('Invalid OTP verification result');
   const expires=new Date(data.expires);if(!Number.isFinite(expires.valueOf()))throw Error('Invalid OTP expiry');
   return {identifier,token:hash,expires};
  },
  async invalidate(identifier,challenge){
   const {data,error}=await client.rpc('feya_customer_otp_invalidate_v1',{p_identifier:identifier,p_challenge:challenge});
   if(error)throw Error('OTP invalidation unavailable');return data===true;
  }
 };
}
