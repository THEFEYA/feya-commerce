import type {NextRequest} from 'next/server';
import {json,resolveOwner,sameOrigin} from '@/lib/payments/access';
import {BodyError,readLimitedJson} from '@/lib/payments/http';
import {isOrderProgressEnabled,progressCommand} from '@/lib/customer/orderProgress';
import {OrderProgressError,latestOrderProgress,recordOrderProgress} from '@/lib/customer/orderProgressServer';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const failure=(e:unknown)=>e instanceof OrderProgressError&&e.code!=='progress_unavailable'?json({ok:false,code:e.code},409):json({ok:false,code:'progress_unavailable'},503);

/** F1b owner console: latest production/shipping progress for the orders on screen. */
export async function GET(request:NextRequest){
 if(!isOrderProgressEnabled(process.env))return json({ok:false,code:'not_enabled'},404);
 const owner=await resolveOwner();
 if(!owner)return json({ok:false,code:'owner_authentication_required'},401);
 const ids=(request.nextUrl.searchParams.get('ids')||'').split(',').filter(Boolean);
 if(!ids.length||ids.length>200||!ids.every(id=>UUID.test(id)))return json({ok:false,code:'invalid_request'},400);
 try{return json({ok:true,progress:await latestOrderProgress(ids)});}catch(e){return failure(e);}
}

/** Owner records one step; the customer sees the latest step in "My orders". Idempotent per request_id. */
export async function POST(request:NextRequest){
 if(!isOrderProgressEnabled(process.env))return json({ok:false,code:'not_enabled'},404);
 if(!sameOrigin(request))return json({ok:false,code:'same_origin_required'},403);
 const owner=await resolveOwner();
 if(!owner)return json({ok:false,code:'owner_authentication_required'},401);
 let command;
 try{command=progressCommand(await readLimitedJson(request,1_000));}
 catch(e){return json({ok:false,code:'invalid_request'},e instanceof BodyError?e.status:400);}
 if(!command)return json({ok:false,code:'invalid_request'},400);
 try{return json({ok:true,progress:await recordOrderProgress(command,owner.name)});}catch(e){return failure(e);}
}
