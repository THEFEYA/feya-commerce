'use client';
/* Live F1a-2 account: orders (verified-email match + receipts remembered by this browser, added automatically
   after sign-in), profile, data rights. Server decides everything; this component never sends an email, a customer id
   or anything but the browser's own receipt proofs. */
import {useCallback,useEffect,useRef,useState} from 'react';
import {CHECKOUT_RECEIPTS_KEY} from '@/lib/payments/checkoutBrowser';
import {receiptProofs,type AccountOrder,type ReceiptProof} from '@/lib/customer/accountDataContract';
import {AccountTabs,DataPanel,OrdersPanel,ProfilePanel,type ProfileValue} from './account/AccountSections';
import {CustomerSavedLooksPanel} from './CustomerSavedLooks';
import s from './account/AccountSections.module.css';

type Json=Record<string,unknown>|null;
const send=async(path:string,body?:object)=>{
 const r=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'same-origin'}:{cache:'no-store',credentials:'same-origin'});
 return {status:r.status,body:await r.json().catch(()=>null) as Json};
};
const SESSION_ENDED='Your session has ended. Sign in again to continue.';
const UNAVAILABLE='This could not be completed. Please try again.';
function browserReceipts():ReceiptProof[]{
 try{const raw=JSON.parse(localStorage.getItem(CHECKOUT_RECEIPTS_KEY)||'[]');return Array.isArray(raw)&&raw.length?receiptProofs(raw.slice(0,10).map((r:Json)=>({order_number:r?.order_number,access_token:r?.access_token})))??[]:[];}
 catch{return [];}
}
export function CustomerAccountData({onProfile,onSignedOut}:{onProfile?:(p:ProfileValue)=>void;onSignedOut?:()=>void}){
 const [orders,setOrders]=useState<AccountOrder[]|null>(null);
 const [profile,setProfile]=useState<ProfileValue|null>(null);
 const claimed=useRef(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState<{orders?:string;profile?:string;data?:string}>({});
 const [deletionRequested,setDeletionRequested]=useState(false);
 const live=useRef(true);
 useEffect(()=>{
  live.current=true;
  void send('/api/customer/orders').then(r=>{if(!live.current)return;if(r.status===401){onSignedOut?.();return;}
   if(r.body?.ok&&Array.isArray(r.body.orders))setOrders(r.body.orders as AccountOrder[]);else{setOrders([]);setNotice(n=>({...n,orders:UNAVAILABLE}));}});
  void send('/api/customer/profile').then(r=>{if(!live.current)return;if(r.body?.ok&&r.body.profile){const p=r.body.profile as ProfileValue;setProfile(p);onProfile?.(p);}});
  return()=>{live.current=false;};
 },[onProfile,onSignedOut]);
 // Owner decision 2026-12-08: orders paid in this browser before sign-in are added automatically, once per visit.
 const claim=useCallback(async(pending:ReceiptProof[])=>{
  setBusy(true);
  try{
   const r=await send('/api/customer/orders',{action:'claim',receipts:pending});
   if(!live.current)return;
   if(r.status===401){setNotice(n=>({...n,orders:SESSION_ENDED}));onSignedOut?.();return;}
   if(!r.body?.ok||!Array.isArray(r.body.orders))return;
   setOrders(r.body.orders as AccountOrder[]);
   const added=Number(r.body.added)||0,missed=Number(r.body.not_added)||0;
   const word=(n:number)=>n===1?'order':'orders';
   setNotice(n=>({...n,orders:[added?`${added} ${word(added)} paid in this browser ${added===1?'was':'were'} added to your account.`:'',
    missed?`${missed} ${word(missed)} paid in this browser used a different email, so ${missed===1?'it is':'they are'} not shown here.`:''].filter(Boolean).join(' ')}));
  }catch{}finally{if(live.current)setBusy(false);}
 },[onSignedOut]);
 useEffect(()=>{
  if(orders===null||claimed.current)return;
  claimed.current=true;
  const pending=browserReceipts().filter(r=>!orders.some(o=>o.order_number===r.order_number));
  if(pending.length)void claim(pending);
 },[orders,claim]);
 async function saveProfile(p:ProfileValue){
  setBusy(true);setNotice(n=>({...n,profile:''}));
  try{const r=await send('/api/customer/profile',p);
   if(r.body?.ok&&r.body.profile){const next=r.body.profile as ProfileValue;setProfile(next);onProfile?.(next);setNotice(n=>({...n,profile:'Profile saved.'}));}
   else setNotice(n=>({...n,profile:r.status===401?SESSION_ENDED:r.body?.code==='invalid_profile'?'Please use up to 80 characters for your name.':UNAVAILABLE}));
  }catch{setNotice(n=>({...n,profile:UNAVAILABLE}));}finally{setBusy(false);}
 }
 async function requestDeletion(){
  setBusy(true);setNotice(n=>({...n,data:''}));
  try{const r=await send('/api/customer/privacy',{action:'request_deletion'});
   if(r.body?.ok){setDeletionRequested(true);setNotice(n=>({...n,data:'We received your request. We will confirm by email what can be deleted and what must be kept by law.'}));}
   else setNotice(n=>({...n,data:r.status===401?SESSION_ENDED:UNAVAILABLE}));
  }catch{setNotice(n=>({...n,data:UNAVAILABLE}));}finally{setBusy(false);}
 }
 return <div data-testid="customer-account-data">
  <AccountTabs counts={{orders:orders?.length}} saved={<CustomerSavedLooksPanel/>}
   orders={<OrdersPanel orders={orders} busy={busy} notice={notice.orders}/>}
   profile={<div className={s.twoCol}><ProfilePanel key={profile?'ready':'loading'} profile={profile} busy={busy} notice={notice.profile} onSave={p=>void saveProfile(p)}/>
    <DataPanel busy={busy} notice={notice.data} deletionRequested={deletionRequested} exportHref="/api/customer/privacy" onDeletion={()=>void requestDeletion()}/></div>}/>
 </div>;
}
