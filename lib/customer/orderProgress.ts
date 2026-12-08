/* F1b: production and shipping progress recorded by the owner (feya_order_progress_record_v1).
   Paid never implies shipped; only explicit owner events move an order forward. */
export const PROGRESS_STAGES=['in_production','shipped','delivered'] as const;
export type ProgressStage=typeof PROGRESS_STAGES[number];
export type OrderProgress={stage:ProgressStage;carrier:string|null;tracking_number:string|null;updated_at:string};
export const CARRIERS={ukrposhta:'Ukrposhta',nova_poshta:'Nova Poshta',dhl:'DHL Express',ups:'UPS',other:'Carrier'} as const;
export type CarrierKey=keyof typeof CARRIERS;
export const TRACKING_NUMBER=/^[A-Z0-9-]{4,40}$/;
/** Customer-facing steps; "Confirmed" comes from the verified payment, the rest only from owner events. */
export const CUSTOMER_STEPS=[{key:'confirmed',label:'Confirmed'},{key:'in_production',label:'In production'},{key:'shipped',label:'Shipped'},{key:'delivered',label:'Delivered'}] as const;
export function progressStepIndex(progress:OrderProgress|null){return progress?1+PROGRESS_STAGES.indexOf(progress.stage):0;}
export function carrierLabel(key:string|null){return key&&key in CARRIERS?CARRIERS[key as CarrierKey]:null;}
/** Same universal tracker as the approved public Shipping page (V13 TrackingLookup); never a free URL from data. */
export function trackingUrl(number:string|null){return number&&TRACKING_NUMBER.test(number)?'https://t.17track.net/en#nums='+encodeURIComponent(number):null;}
export function orderProgress(raw:unknown):OrderProgress|null{
 if(!raw||typeof raw!=='object')return null;
 const p=raw as Record<string,unknown>;
 if(typeof p.stage!=='string'||!(PROGRESS_STAGES as readonly string[]).includes(p.stage)||typeof p.updated_at!=='string')return null;
 const carrier=typeof p.carrier==='string'&&p.carrier in CARRIERS?p.carrier:null;
 const tracking=typeof p.tracking_number==='string'&&TRACKING_NUMBER.test(p.tracking_number)?p.tracking_number:null;
 return {stage:p.stage as ProgressStage,carrier,tracking_number:tracking,updated_at:p.updated_at};
}

export type ProgressCommand={request_id:string;order_id:string;stage:ProgressStage;carrier:CarrierKey|null;tracking_number:string|null};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Owner console command: exact keys only; the database re-validates eligibility, carrier and number. */
export function progressCommand(raw:unknown):ProgressCommand|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const b=raw as Record<string,unknown>;
 if(Object.keys(b).some(k=>!['request_id','order_id','stage','carrier','tracking_number'].includes(k)))return null;
 if(typeof b.request_id!=='string'||!UUID.test(b.request_id)||typeof b.order_id!=='string'||!UUID.test(b.order_id))return null;
 if(typeof b.stage!=='string'||!(PROGRESS_STAGES as readonly string[]).includes(b.stage))return null;
 const carrier=b.carrier==null||b.carrier===''?null:typeof b.carrier==='string'&&b.carrier in CARRIERS?b.carrier as CarrierKey:undefined;
 const number=b.tracking_number==null||b.tracking_number===''?null:typeof b.tracking_number==='string'?b.tracking_number.replace(/\s+/g,'').toUpperCase():undefined;
 if(carrier===undefined||number===undefined||(number!==null&&!TRACKING_NUMBER.test(number)))return null;
 if(b.stage==='in_production'&&(carrier||number))return null;
 if(b.stage==='shipped'&&!carrier)return null;
 return {request_id:b.request_id,order_id:b.order_id,stage:b.stage as ProgressStage,carrier,tracking_number:number};
}
export function isOrderProgressEnabled(env:Record<string,string|undefined>){return env.FEYA_ORDER_PROGRESS_ENABLED==='true';}
