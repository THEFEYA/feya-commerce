'use client';

import Link from 'next/link';
import {useEffect,useState} from 'react';
import {Heart,Trash2} from 'lucide-react';
import {AccountWardrobeEmpty} from '@/components/customer/AccountWardrobeEmpty';
import {SAVED_PIECES_KEY,SAVED_PIECES_EVENT,parseSavedPieces,toggleSavedPiece,type SavedPiece} from '@/lib/savedPieces';
import {accountSavedIds,readAccountHint,writeAccountHint} from '@/lib/customer/accountHint';

function useSavedPieces(){
  const [items,setItems]=useState<SavedPiece[]>([]);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    const read=()=>{
      try{setItems(parseSavedPieces(window.localStorage.getItem(SAVED_PIECES_KEY)));setError('');}
      catch{setError('Saving is unavailable in this browser. You can still copy a product link with Share.');}
      setReady(true);
    };
    const storage=(e:StorageEvent)=>{if(e.key===SAVED_PIECES_KEY||e.key===null)read();};
    read();window.addEventListener('storage',storage);window.addEventListener(SAVED_PIECES_EVENT,read);
    return()=>{window.removeEventListener('storage',storage);window.removeEventListener(SAVED_PIECES_EVENT,read);};
  },[]);
  function update(change:(current:SavedPiece[])=>SavedPiece[]){
    try{
      // Read at action time so another tab's newer shortlist is retained.
      const next=change(parseSavedPieces(window.localStorage.getItem(SAVED_PIECES_KEY)));
      window.localStorage.setItem(SAVED_PIECES_KEY,JSON.stringify(next));
      setItems(next);setError('');window.dispatchEvent(new Event(SAVED_PIECES_EVENT));
      return true;
    }catch{setError('This item could not be saved. Use Share to copy its link.');return false;}
  }
  return {items,ready,error,update};
}

const ACCOUNT_API='/api/customer/saved-looks';
const accountErrors:Record<string,string>={
  sign_in_required:'Your session has ended. Sign in again to save to your account.',
  saved_looks_limit:'Your saved list is full. Remove a piece in your account first.',
  no_current_products:'This piece cannot be saved to your account right now.',
};
/** Signed-in customers save to their private account list (canonical IDs only, server decides).
 * Guests never trigger a request: without the browser hint the browser shortlist is used as before.
 */
function useAccountSaved(){
  const [ids,setIds]=useState<Set<string>|null>(null);
  const [checking,setChecking]=useState(false);
  useEffect(()=>{
    if(!readAccountHint())return;
    const controller=new AbortController();setChecking(true);
    fetch(ACCOUNT_API+'?view=ids',{cache:'no-store',credentials:'same-origin',signal:controller.signal})
      .then(async r=>{const answer=accountSavedIds(r.status,await r.json().catch(()=>null));
        if(answer==='sign_out')writeAccountHint(false);else if(answer)setIds(answer);})
      .catch(()=>{/* keep the browser shortlist */})
      .finally(()=>{if(!controller.signal.aborted)setChecking(false);});
    return()=>controller.abort();
  },[]);
  return {ids,setIds,checking};
}

export function SavePieceButton({piece}:{piece:SavedPiece}){
  const {items,ready,error,update}=useSavedPieces();
  const account=useAccountSaved();
  const [notice,setNotice]=useState<''|'local'|'account-saved'|'account-removed'|string>('');
  const [busy,setBusy]=useState(false);
  const id=piece.id.toLowerCase();
  const inAccount=account.ids!==null;
  const saved=inAccount?account.ids!.has(id):items.some(p=>p.id===piece.id);
  async function toggleAccount(){
    if(!account.ids||busy)return;
    const was=account.ids.has(id);setBusy(true);setNotice('');
    try{
      const r=await fetch(ACCOUNT_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:was?'remove':'merge',ids:[id]}),cache:'no-store',credentials:'same-origin'});
      const body=await r.json().catch(()=>null) as {ok?:boolean;items?:{id?:unknown}[];code?:string}|null;
      if(r.ok&&body?.ok&&Array.isArray(body.items)){
        account.setIds(new Set(body.items.map(x=>String(x.id).toLowerCase())));
        setNotice(was?'account-removed':'account-saved');return;
      }
      // Session ended or sync disabled: return to the browser shortlist without silently copying anything.
      if(r.status===401||r.status===404){writeAccountHint(false);account.setIds(null);}
      setNotice('error:'+(r.status===401?'sign_in_required':body?.code||''));
    }catch{setNotice('error:');}
    finally{setBusy(false);}
  }
  const errorText=notice.startsWith('error:')?(accountErrors[notice.slice(6)]||'Your account could not be updated. Please try again.'):'';
  return <>
    <button type="button" aria-pressed={saved} disabled={!ready||account.checking||busy}
      title={inAccount?'Save this piece to your account':'Save this piece in this browser'} className="inline-flex items-center hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4b26a]"
      onClick={()=>{if(inAccount){void toggleAccount();return;}if(update(current=>toggleSavedPiece(current,piece)))setNotice('local');}}>
      <Heart size={11} className="inline mr-1" fill={saved?'currentColor':'none'}/>{saved?'Saved':'Save'}
    </button>
    {errorText?<span role="status" className="basis-full text-center text-[11px] normal-case tracking-normal">{errorText}</span>
      :error&&!inAccount?<span role="status" className="basis-full text-center text-[11px] normal-case tracking-normal">{error}</span>
      :notice==='account-saved'||notice==='account-removed'?<span role="status" className="basis-full text-center text-[11px] normal-case tracking-normal">
        {notice==='account-saved'?'Saved to your account. ':'Removed from your account. '}<Link href="/account" className="underline underline-offset-4">View saved looks</Link>
      </span>
      :notice==='local'?<span role="status" className="basis-full text-center text-[11px] normal-case tracking-normal">
        {saved?'Saved in this browser. ':'Removed from your saved pieces. '}<Link href="/account" className="underline underline-offset-4">View saved pieces</Link>
      </span>:null}
  </>;
}

export function SavedPiecesList({accountLayout=false}:{accountLayout?:boolean}={}){
  const {items,ready,error,update}=useSavedPieces();
  return <section className="mt-8" aria-label="Saved pieces">
    {!accountLayout&&<><h2 className="text-[24px] text-[#f7f3ec]">Your saved pieces</h2>
    <p className="mt-3 text-[14px] leading-6 text-[var(--bone-dim)]">Saved on this browser only. Clearing browser data removes this list. Open a piece to see its current price and options.</p></>}
    {error?<p role="status" className="mt-4 text-[13px] text-[#e9bd95]">{error}</p>:null}
    {!ready?<p role="status" className="mt-5 text-[14px]">Loading saved pieces…</p>
      :items.length===0?(accountLayout?<AccountWardrobeEmpty local/>:<p className="mt-5 text-[14px] text-[var(--bone-dim)]">No saved pieces yet. Use Save on a product page to keep it here.</p>)
      :<>{accountLayout&&<p className="text-[14px] leading-6 text-[var(--bone-dim)]">Saved in this browser. Open a piece for its current price and options.</p>}<div data-testid={accountLayout?"account-local-grid":undefined} className={accountLayout?"mt-4 grid":"mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
        {items.map(piece=><article key={piece.id} className="overflow-hidden rounded-xl border border-white/15 bg-white/[.025]">
          <Link href={'/shop/'+piece.slug} className="block">
            {piece.image?
              // eslint-disable-next-line @next/next/no-img-element
              <img src={piece.image} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover"/>:null}
            <h3 className="px-5 pt-5 text-[18px] leading-6 text-[#f7f3ec]">{piece.title}</h3>
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-[13px]">
            <Link href={'/shop/'+piece.slug} className="text-[#e1c681] underline underline-offset-4">View piece</Link>
            <button type="button" aria-label={'Remove saved '+piece.title} className="inline-flex min-h-10 items-center gap-1 text-[var(--bone-dim)] hover:text-white"
              onClick={()=>update(current=>current.filter(p=>p.id!==piece.id))}><Trash2 size={14}/>Remove</button>
          </div>
        </article>)}
      </div></>}
  </section>;
}
