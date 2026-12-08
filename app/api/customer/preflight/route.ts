import 'server-only';
import {connection,type NextRequest} from 'next/server';
import {json} from '@/lib/payments/access';
import {sharedPreflightConfig} from '@/lib/customer/sharedPreviewPolicy';
import {sharedPreflightGet,sharedPreflightPost} from '@/lib/customer/sharedPreflightServer';

// Operator-only evidence for the F1a hosted gates. Exists only on the exact protected review
// deployment with FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED=true; never enables customer login.
export async function GET(request:NextRequest){
 await connection();
 const cfg=sharedPreflightConfig(process.env);
 if(!cfg)return json({ok:false,code:'preview_disabled'},404);
 return sharedPreflightGet(request,cfg);
}
export async function POST(request:NextRequest){
 const cfg=sharedPreflightConfig(process.env);
 if(!cfg)return json({ok:false,code:'preview_disabled'},404);
 return sharedPreflightPost(request,cfg);
}
