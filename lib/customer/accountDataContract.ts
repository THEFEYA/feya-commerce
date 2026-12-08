/** F1a-2 request/response contracts (pure). No PII beyond what the signed-in customer already owns. */
export function isAccountDataEnabled(env:Record<string,string|undefined>){return env.FEYA_CUSTOMER_ACCOUNT_DATA_ENABLED==='true';}
export const MAX_CLAIM_RECEIPTS=10;
const ORDER_NUMBER=/^FEYA-[0-9]{6,9}$/;
const RECEIPT_TOKEN=/^[A-Za-z0-9_-]{20,64}$/;
export type ReceiptProof={order_number:string;access_token:string};
/** Receipts remembered by this browser after payment; anything malformed is dropped, never repaired. */
export function receiptProofs(raw:unknown):ReceiptProof[]|null{
 if(!Array.isArray(raw)||raw.length<1||raw.length>MAX_CLAIM_RECEIPTS)return null;
 const seen=new Set<string>();const out:ReceiptProof[]=[];
 for(const r of raw){
  if(!r||typeof r!=='object'||Array.isArray(r))return null;
  const x=r as Record<string,unknown>;
  if(Object.keys(x).length!==2||typeof x.order_number!=='string'||typeof x.access_token!=='string'
   ||!ORDER_NUMBER.test(x.order_number)||!RECEIPT_TOKEN.test(x.access_token))return null;
  if(seen.has(x.access_token))continue;seen.add(x.access_token);
  out.push({order_number:x.order_number,access_token:x.access_token});
 }
 return out;
}
export type ProfileInput={display_name:string|null;measurement_unit:'cm'|'in'};
export function profileInput(raw:unknown):ProfileInput|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(Object.keys(x).length!==2||(x.measurement_unit!=='cm'&&x.measurement_unit!=='in'))return null;
 if(x.display_name!==null&&typeof x.display_name!=='string')return null;
 const name=typeof x.display_name==='string'?x.display_name.trim():'';
 if(name.length>80||/[\u0000-\u001f\u007f]/.test(name))return null;
 return {display_name:name||null,measurement_unit:x.measurement_unit};
}
export type AccountOrder={order_number:string;status:string;currency:string;total_minor:number;refunded_minor:number;
 created_at:string;paid_at:string|null;lines:{title:string|null;option:string|null;color:string|null;size:string|null;quantity:number;line_minor:number;image:string|null}[];
 shipping_method:string|null;country_code:string|null};
/** Accept only the documented buyer-safe fields from the database answer. */
export function accountOrders(raw:unknown):AccountOrder[]|null{
 if(!Array.isArray(raw)||raw.length>50)return null;
 const str=(v:unknown)=>typeof v==='string'?v:null;
 const out:AccountOrder[]=[];
 for(const r of raw){
  if(!r||typeof r!=='object')return null;
  const o=r as Record<string,unknown>;
  if(typeof o.order_number!=='string'||!ORDER_NUMBER.test(o.order_number)||typeof o.status!=='string'||typeof o.currency!=='string'
   ||typeof o.total_minor!=='number'||typeof o.created_at!=='string'||!Array.isArray(o.lines))return null;
  out.push({order_number:o.order_number,status:o.status,currency:o.currency,total_minor:o.total_minor,
   refunded_minor:typeof o.refunded_minor==='number'?o.refunded_minor:0,created_at:o.created_at,paid_at:str(o.paid_at),
   lines:(o.lines as unknown[]).slice(0,100).map(l=>{const x=(l&&typeof l==='object'?l:{}) as Record<string,unknown>;
    const image=str(x.image);return {title:str(x.title),option:str(x.option),color:str(x.color),size:str(x.size),
     quantity:typeof x.quantity==='number'?x.quantity:1,line_minor:typeof x.line_minor==='number'?x.line_minor:0,
     image:image&&/^https:\/\//.test(image)?image:null};}),
   shipping_method:str(o.shipping_method),country_code:str(o.country_code)});
 }
 return out;
}
/** Customer-facing payment status only; production and shipping states arrive with F1b. */
export function orderStatusLabel(status:string){
 return ({paid:'Paid',partially_refunded:'Partially refunded',refunded:'Refunded'} as Record<string,string>)[status]||'Under review';
}
