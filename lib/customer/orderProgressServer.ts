import 'server-only';
import {getSupabaseServiceRoleClient} from '@/lib/supabaseAdmin';
import type {ProgressCommand} from './orderProgress';

/** Owner-only progress storage (F1b). Database business errors are reported by code, never by SQL text. */
export class OrderProgressError extends Error{constructor(readonly code:string){super(code);this.name='OrderProgressError';}}
async function rpc(name:string,args:Record<string,unknown>){
 const client=getSupabaseServiceRoleClient();
 if(!client)throw new OrderProgressError('progress_unavailable');
 const {data,error}=await client.rpc(name,args);
 if(error){const m=String(error.message||'');throw new OrderProgressError(/^feya_progress_[a-z_]+$/.test(m)?m:'progress_unavailable');}
 return data as unknown;
}
export const latestOrderProgress=(orderIds:string[])=>rpc('feya_order_progress_latest_v1',{p_order_ids:orderIds});
export const recordOrderProgress=(c:ProgressCommand,actor:string)=>rpc('feya_order_progress_record_v1',{
 p_request_id:c.request_id,p_order_id:c.order_id,p_stage:c.stage,p_carrier:c.carrier,p_tracking:c.tracking_number,p_actor:actor});
