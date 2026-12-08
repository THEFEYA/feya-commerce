'use client';
/* F1b: owner records production and shipping steps for a paid order. The customer sees the latest step in
   "My orders". Hidden entirely while the feature is off (route answers 404). History is append-only. */
import {useEffect,useState} from 'react';
import {Loader2,Truck} from 'lucide-react';
import {CARRIERS,trackingUrl,type CarrierKey,type ProgressStage} from '@/lib/customer/orderProgress';

type Latest={stage:ProgressStage;carrier:string|null;tracking_number:string|null;occurred_at:string;actor:string;events:number};
const STAGE_RU:Record<ProgressStage,string>={in_production:'В производстве',shipped:'Отправлен',delivered:'Доставлен'};
const CARRIER_RU:Record<CarrierKey,string>={ukrposhta:'Укрпошта',nova_poshta:'Нова Пошта',dhl:'DHL Express',ups:'UPS',other:'Другой перевозчик'};
const ERROR_RU:Record<string,string>={feya_progress_carrier_required:'Для отправки выберите перевозчика.',feya_progress_tracking_invalid:'Номер трека: только латиница, цифры и дефис (4–40).',
 feya_progress_order_not_eligible:'Статус можно ставить только оплаченному заказу.',invalid_request:'Проверьте поля.',owner_authentication_required:'Войдите в админку заново.'};
const when=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeStyle:'short'});

export function OrderProgressControl({orderId}:{orderId:string}){
 const [enabled,setEnabled]=useState<boolean|null>(null);
 const [latest,setLatest]=useState<Latest|null>(null);
 const [stage,setStage]=useState<ProgressStage>('in_production');
 const [carrier,setCarrier]=useState<CarrierKey>('ukrposhta');
 const [number,setNumber]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 useEffect(()=>{
  let live=true;
  fetch('/api/admin/order-progress?ids='+orderId,{cache:'no-store',credentials:'same-origin'}).then(async r=>{
   if(!live)return;if(r.status===404){setEnabled(false);return;}
   const body=await r.json().catch(()=>null);setEnabled(true);
   const current=body?.progress?.[orderId] as Latest|undefined;
   if(current){setLatest(current);setStage(current.stage==='in_production'?'shipped':current.stage==='shipped'?'delivered':current.stage);
    if(current.carrier&&current.carrier in CARRIERS)setCarrier(current.carrier as CarrierKey);if(current.tracking_number)setNumber(current.tracking_number);}
  }).catch(()=>{if(live)setEnabled(false);});
  return()=>{live=false;};
 },[orderId]);
 if(!enabled)return null;
 async function save(){
  setBusy(true);setMessage('');
  try{
   const r=await fetch('/api/admin/order-progress',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',
    // Delivered with an empty number keeps the carrier and number of the last shipment (done in the database).
    body:JSON.stringify({request_id:crypto.randomUUID(),order_id:orderId,stage,
     carrier:stage==='in_production'||(stage==='delivered'&&!number.trim())?null:carrier,tracking_number:stage==='in_production'?null:number.trim()||null})});
   const body=await r.json().catch(()=>null);
   if(!r.ok||!body?.ok){setMessage(ERROR_RU[body?.code]||'Не сохранено. Попробуйте ещё раз.');return;}
   const p=body.progress;setLatest(l=>({...p,actor:'вы',events:(l?.events||0)+1}));setMessage('Сохранено. Клиент видит это в кабинете.');
  }catch{setMessage('Не сохранено. Попробуйте ещё раз.');}finally{setBusy(false);}
 }
 const url=trackingUrl(latest?.tracking_number||null);
 return <div className="rounded-lg border border-[#d4b26a]/20 p-4 lg:col-span-2">
  <p className="flex items-center gap-2 text-[11px] uppercase tracking-[.14em] text-[var(--bone-dim)]"><Truck size={14}/> Статус для клиента</p>
  <p className="mt-1 text-[13px]">{latest?<>Сейчас: <span className="text-[#e4c87d]">{STAGE_RU[latest.stage]}</span>
   {latest.carrier?` · ${CARRIER_RU[latest.carrier as CarrierKey]||latest.carrier}`:''}{latest.tracking_number?` · ${latest.tracking_number}`:''}
   {' · '}{when.format(new Date(latest.occurred_at))} · {latest.actor} · записей: {latest.events}
   {url&&<> · <a className="text-[#d4b26a]" href={url} target="_blank" rel="noopener noreferrer">трек</a></>}</>
   :'Клиент видит «Подтверждён». Отметьте начало производства, когда оно начнётся.'}</p>
  <div className="mt-3 flex flex-wrap items-end gap-3">
   <div className="flex gap-1" role="group" aria-label="Этап">{(Object.keys(STAGE_RU) as ProgressStage[]).map(k=>
    <button key={k} type="button" aria-pressed={stage===k} onClick={()=>setStage(k)} disabled={busy}
     className={`rounded-md border px-3 py-1.5 text-[13px] ${stage===k?'border-[#d4b26a] bg-[#d4b26a]/15 text-[#f4d6aa]':'border-white/15 text-[var(--bone-dim)]'}`}>{STAGE_RU[k]}</button>)}</div>
   {stage!=='in_production'&&<>
    <label className="grid gap-1 text-[12px] text-[var(--bone-dim)]">Перевозчик
     <select value={carrier} onChange={e=>setCarrier(e.target.value as CarrierKey)} disabled={busy} className="rounded-md border border-white/15 bg-[#111016] px-2 py-1.5 text-[13px] text-bone">
      {(Object.keys(CARRIER_RU) as CarrierKey[]).map(k=><option key={k} value={k}>{CARRIER_RU[k]}</option>)}</select></label>
    <label className="grid gap-1 text-[12px] text-[var(--bone-dim)]">Номер трека{stage==='delivered'?' (если не менялся — можно пусто)':''}
     <input value={number} onChange={e=>setNumber(e.target.value)} maxLength={48} autoComplete="off" spellCheck={false} disabled={busy}
      className="w-56 rounded-md border border-white/15 bg-[#111016] px-2 py-1.5 text-[13px] text-bone" placeholder="RR123456785UA"/></label></>}
   <button type="button" onClick={()=>void save()} disabled={busy} className="inline-flex items-center gap-2 rounded-md border border-[#d4b26a]/60 px-4 py-1.5 text-[13px] text-[#f4d6aa] disabled:opacity-50">
    {busy&&<Loader2 size={14} className="animate-spin"/>}Сохранить этап</button>
  </div>
  {message&&<p role="status" className="mt-2 text-[12px] text-[#e4c87d]">{message}</p>}
  <p className="mt-2 text-[11px] text-[var(--bone-dim)]">Каждое сохранение пишется в журнал и не стирается. Оплата не означает отправку: этапы ставятся только вручную.</p>
 </div>;
}
