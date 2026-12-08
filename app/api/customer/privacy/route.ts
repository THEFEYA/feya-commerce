import 'server-only';
import {connection,type NextRequest} from 'next/server';
import {json} from '@/lib/payments/access';
import {sharedCustomerPreviewConfig} from '@/lib/customer/sharedPreviewPolicy';
import {isAccountDataEnabled} from '@/lib/customer/accountDataContract';
import {privacyGet,privacyPost} from '@/lib/customer/accountDataServer';
const cfg=()=>isAccountDataEnabled(process.env)?sharedCustomerPreviewConfig(process.env):null;
export async function GET(request:NextRequest){await connection();const c=cfg();return c?privacyGet(request,c):json({ok:false,code:'preview_disabled'},404);}
export async function POST(request:NextRequest){const c=cfg();return c?privacyPost(request,c):json({ok:false,code:'preview_disabled'},404);}
