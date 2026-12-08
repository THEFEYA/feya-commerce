'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {Heart,RefreshCw,Trash2,ArrowRight} from 'lucide-react';
import {SAVED_PIECES_KEY,SAVED_PIECES_EVENT,parseSavedPieces} from '@/lib/savedPieces';
import type {CustomerSavedLook,SavedLooksCommand} from '@/lib/customer/savedLooksContract';
import {AccountWardrobeEmpty} from './AccountWardrobeEmpty';
import {LooksPanel} from './account/AccountSections';
import {SavedPiecesList} from '@/components/SavedPiecesClient';
const API='/api/customer/saved-looks';
type Result={ok?:boolean;items?:CustomerSavedLook[];code?:string;ignored?:number};
const messages:Record<string,string>={sign_in_required:'Your session has ended. Sign in again to manage saved looks.',saved_looks_limit:'Your saved list is full. Remove a piece before importing more.',no_current_products:'No currently available pieces were found in this browser list.',preview_disabled:'Saved-look synchronization is not enabled.',saved_looks_unavailable:'Your saved looks could not be loaded. Please try again.'};
export function useAccountSavedLooks({autoMove=false}:{autoMove?:boolean}={}){
 const [items,setItems]=useState<CustomerSavedLook[]|null>(null),[busy,setBusy]=useState(true),[notice,setNotice]=useState(''),[localCount,setLocalCount]=useState(0);
 const active=useRef(false),pending=useRef(true),moved=useRef(false);
 useEffect(()=>{
  active.current=true;
  const controller=new AbortController();
  const readLocal=()=>{try{setLocalCount(parseSavedPieces(localStorage.getItem(SAVED_PIECES_KEY)).length);}catch{setLocalCount(0);}};
  readLocal();window.addEventListener('storage',readLocal);window.addEventListener(SAVED_PIECES_EVENT,readLocal);
  fetch(API,{cache:'no-store',credentials:'same-origin',signal:controller.signal}).then(r=>r.json()).then((r:Result)=>{if(!active.current||controller.signal.aborted)return;if(r.ok&&Array.isArray(r.items))setItems(r.items);else setNotice(messages[r.code||'']||messages.saved_looks_unavailable);}).catch(()=>{if(active.current&&!controller.signal.aborted)setNotice(messages.saved_looks_unavailable);}).finally(()=>{if(active.current&&!controller.signal.aborted){pending.current=false;setBusy(false);}});
  return()=>{active.current=false;controller.abort();window.removeEventListener('storage',readLocal);window.removeEventListener(SAVED_PIECES_EVENT,readLocal);};
 },[]);
 async function request(command?:SavedLooksCommand){
  if(pending.current)return null;pending.current=true;setBusy(true);setNotice('');
  try{
   const response=await fetch(API,command?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store',credentials:'same-origin'}:{cache:'no-store',credentials:'same-origin'});
   const r:Result=await response.json();
   if(!active.current)return null;
   if(!r.ok||!Array.isArray(r.items)){if(r.code==='sign_in_required')setItems(null);setNotice(messages[r.code||'']||messages.saved_looks_unavailable);return null;}
   setItems(r.items);
   if(command?.action==='merge')setNotice(r.ignored?('Imported available pieces. '+r.ignored+' unavailable selections were skipped.'):'Your browser selections are now saved to your account.');
   return r;
  }catch{if(active.current)setNotice(messages.saved_looks_unavailable);return null;}
  finally{pending.current=false;if(active.current)setBusy(false);}
 }
 // Owner decision 2026-12-08: after sign-in, pieces saved in this browser move into the account automatically.
 // Only after the account list loaded; on success the browser copy is cleared so removed pieces never come back.
 useEffect(()=>{
  if(!autoMove||items===null||moved.current)return;
  moved.current=true;
  let ids:string[]=[];
  try{ids=parseSavedPieces(localStorage.getItem(SAVED_PIECES_KEY)).map(p=>p.id);}catch{return;}
  if(!ids.length)return;
  void request({action:'merge',ids}).then(r=>{
   if(!r)return;
   try{localStorage.removeItem(SAVED_PIECES_KEY);window.dispatchEvent(new Event(SAVED_PIECES_EVENT));}catch{}
   const added=ids.length-(r.ignored||0);
   setNotice(added>0?`${added} ${added===1?'piece':'pieces'} saved in this browser ${added===1?'was':'were'} added to your account.`+(r.ignored?` ${r.ignored} no longer available ${r.ignored===1?'was':'were'} skipped.`:'')
    :'Pieces saved in this browser are no longer available.');
  });
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[autoMove,items]);
 function importLocal(){
  try{const ids=parseSavedPieces(localStorage.getItem(SAVED_PIECES_KEY)).map(p=>p.id);if(ids.length)void request({action:'merge',ids});}
  catch{setNotice('This browser list could not be read.');}
 }
 return {items,busy,notice,localCount,request,importLocal};
}
export function CustomerSavedLooks(){
 const {items,busy,notice,localCount,request,importLocal}=useAccountSavedLooks();
 return <div data-testid="customer-saved-looks" className="mt-4">
  <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="visual-display text-[30px] text-[#f7f3ec]">Your saved looks</h2><button type="button" onClick={()=>void request()} disabled={busy} className="inline-flex min-h-11 items-center gap-2 text-sm text-[#e1c68e] disabled:opacity-50"><RefreshCw size={15}/> Refresh</button></div>
  <p className="mt-2 text-sm leading-6 text-[var(--bone-dim)]">Your account list is private and can be opened on another device. Import pieces from this browser only if you want to add them to your account. Current prices are on each product page.</p>
  {localCount>0&&<button type="button" onClick={importLocal} disabled={busy} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d4b26a]/35 px-4 py-2 text-sm text-[#e1c68e] disabled:opacity-50"><Heart size={16}/> Import {localCount} browser {localCount===1?'piece':'pieces'}</button>}
  {busy&&items===null&&<p role="status" className="mt-4 text-sm text-[var(--bone-dim)]">Loading saved looks…</p>}
  {notice&&<p role="status" className="mt-4 text-sm leading-6 text-[#e1c68e]">{notice}</p>}
  {items?.length===0&&<div className="mt-4"><AccountWardrobeEmpty/></div>}
  {!!items?.length&&<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(({id,piece})=><article key={id} className="overflow-hidden rounded-xl border border-[#d4b26a]/20 bg-[#0f0e10]">
    {piece?<Link href={'/shop/'+piece.slug} className="block">
      {piece.image&&(
        // eslint-disable-next-line @next/next/no-img-element
        <img src={piece.image} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover"/>
      )}
      <h3 className="px-4 pt-4 text-sm leading-6 text-[#f7f3ec]">{piece.title}</h3>
    </Link>:<p className="p-4 text-sm text-[var(--bone-dim)]">This saved piece is not currently available.</p>}
    <div className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">{piece&&<Link href={'/shop/'+piece.slug} className="inline-flex min-h-10 items-center gap-1 text-[#e1c68e]">View piece <ArrowRight size={14}/></Link>}
    <button type="button" disabled={busy} onClick={()=>void request({action:'remove',ids:[id]})} aria-label={'Remove '+(piece?.title||'unavailable piece')} className="inline-flex min-h-10 items-center gap-1 text-[var(--bone-dim)] disabled:opacity-50"><Trash2 size={15}/> Remove</button></div>
  </article>)}</div>}
  <details className="mt-5 border-t border-[#d4b26a]/20 pt-4"><summary className="cursor-pointer text-sm text-[#e1c68e]">Manage this browser's separate shortlist</summary><p className="mt-2 text-xs leading-5 text-[var(--bone-dim)]">Removing an account item does not remove its local browser copy. Re-importing can add it again.</p><SavedPiecesList/></details>
 </div>;
}

/** Owner-selected account tab: same data and rules, card language shared with My orders. */
export function CustomerSavedLooksPanel(){
 const {items,busy,notice,localCount,request,importLocal}=useAccountSavedLooks({autoMove:true});
 // The manual import stays only as a fallback when the automatic move could not complete (e.g. list full).
 return <div data-testid="customer-saved-looks"><LooksPanel items={items} busy={busy} notice={notice} importCount={busy?0:localCount} onImport={importLocal} onRemove={id=>void request({action:'remove',ids:[id]})}>
  {localCount>0&&!busy&&<details className="mt-5 border-t border-[#d4b26a]/20 pt-4"><summary className="cursor-pointer text-sm text-[#e1c68e]">Manage this browser's separate shortlist</summary><p className="mt-2 text-xs leading-5 text-[var(--bone-dim)]">These pieces could not be added to your account automatically.</p><SavedPiecesList/></details>}
 </LooksPanel></div>;
}
