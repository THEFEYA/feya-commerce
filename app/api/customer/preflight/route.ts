import 'server-only';
import {connection,type NextRequest} from 'next/server';
import {json} from '@/lib/payments/access';
import {sharedPreflightConfig,sharedPreflightDiagnostics} from '@/lib/customer/sharedPreviewPolicy';
import {sharedPreflightGet,sharedPreflightPost} from '@/lib/customer/sharedPreflightServer';

// Operator-only evidence for the F1a hosted gates. Exists only on the exact protected review
// deployment with FEYA_CUSTOMER_SHARED_PREFLIGHT_ENABLED=true; never enables customer login.
export async function GET(request:NextRequest){
 await connection();
 const cfg=sharedPreflightConfig(process.env);
 if(!cfg){
  // Names of failing checks only, never values; only on the exact review deployment with the flag on.
  const failed=sharedPreflightDiagnostics(process.env);
  return json(failed?{ok:false,code:'preview_disabled',failed}:{ok:false,code:'preview_disabled'},404);
 }
 return sharedPreflightGet(request,cfg);
}
export async function POST(request:NextRequest){
 const cfg=sharedPreflightConfig(process.env);
 if(!cfg)return json({ok:false,code:'preview_disabled'},404);
 return sharedPreflightPost(request,cfg);
}
