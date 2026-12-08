import 'server-only';
import {connection,type NextRequest} from 'next/server';
import {json,sameOrigin} from '@/lib/payments/access';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {customerPreviewConfig} from '@/lib/customer/customerPreviewPolicy';
import {createCustomerPreviewClient,readCustomerPreviewIdentity} from '@/lib/customer/customerPreviewAuthServer';
import {currentLookCards,isSavedLooksEnabled,normalizeSavedLookIds,savedLooksCommand,savedLooksProjection} from '@/lib/customer/savedLooksContract';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';

import {sharedCustomerPreviewConfig} from '@/lib/customer/sharedPreviewPolicy';
import {sharedSavedGet,sharedSavedPost} from '@/lib/customer/sharedPreviewServer';

const TABLE='feya_customer_saved_looks_v1';
const APPLY='feya_customer_saved_looks_apply_v1';
function config(){return isSavedLooksEnabled(process.env)?customerPreviewConfig(process.env):null;}

export async function GET(request:NextRequest){
 await connection();
 const shared=isSavedLooksEnabled(process.env)?sharedCustomerPreviewConfig(process.env):null;
 if(shared)return sharedSavedGet(request,shared);
 const cfg=config();
 if(!cfg)return json({ok:false,code:'preview_disabled'},404);
 try{
  const client=await createCustomerPreviewClient(cfg);
  const customer=await readCustomerPreviewIdentity(client,cfg);
  if(!customer)return json({ok:false,code:'sign_in_required'},401);
  const {data,error}=await client.from(TABLE).select('product_ids').eq('customer_id',customer.id).maybeSingle();
  if(error)return json({ok:false,code:'saved_looks_unavailable'},503);
  const ids=normalizeSavedLookIds(data?.product_ids??[]);
  if(!ids)return json({ok:false,code:'saved_looks_unavailable'},503);
  const cards=ids.length?currentLookCards(await readCachedApprovedStorefrontCatalogV1()):new Map();
  return json({ok:true,items:savedLooksProjection(ids,cards)});
 }catch{return json({ok:false,code:'saved_looks_unavailable'},503);}
}
export async function POST(request:NextRequest){
 const shared=isSavedLooksEnabled(process.env)?sharedCustomerPreviewConfig(process.env):null;
 if(shared)return sharedSavedPost(request,shared);
 const cfg=config();
 if(!cfg)return json({ok:false,code:'preview_disabled'},404);
 if(!sameOrigin(request))return json({ok:false,code:'same_origin_required'},403);
 try{
  const command=savedLooksCommand(await readLimitedJson(request,12_000));
  if(!command)return json({ok:false,code:'invalid_request'},400);
  const client=await createCustomerPreviewClient(cfg);
  const customer=await readCustomerPreviewIdentity(client,cfg);
  if(!customer)return json({ok:false,code:'sign_in_required'},401);
  // Only existing public catalog cache is read across the project boundary.
  // Never send the customer JWT, email or subject to commerce.
  const cards=currentLookCards(await readCachedApprovedStorefrontCatalogV1());
  const ids=command.action==='merge'?command.ids.filter(id=>cards.has(id)):command.ids;
  const ignored=command.ids.length-ids.length;
  if(!ids.length)return json({ok:false,code:'no_current_products',ignored},409);
  const {data,error}=await client.rpc(APPLY,{p_action:command.action,p_ids:ids});
  if(error)return json({ok:false,code:error.code==='22023'?'saved_looks_limit':'saved_looks_unavailable'},error.code==='22023'?409:503);
  const saved=normalizeSavedLookIds(data);
  if(!saved)return json({ok:false,code:'saved_looks_unavailable'},503);
  return json({ok:true,items:savedLooksProjection(saved,cards),ignored});
 }catch(error){
  if(error instanceof BodyError)return json({ok:false,code:'invalid_request'},error.status);
  return json({ok:false,code:'saved_looks_unavailable'},503);
 }
}
