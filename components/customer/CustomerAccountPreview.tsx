'use client';
import Link from 'next/link';
import {useEffect,useState,type FormEvent} from 'react';
import {ArrowRight,Heart,Mail,PackageCheck,ShieldCheck,UserRound,MessageCircle,LogOut} from 'lucide-react';
import {SavedPiecesList} from '@/components/SavedPiecesClient';
import {CustomerSavedLooks} from './CustomerSavedLooks';

type Result={ok?:boolean;enabled?:boolean;customer?:{email:string}|null;code?:string};
const API='/api/customer/session';
async function sessionRequest(body?:object):Promise<Result>{
 const response=await fetch(API,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'same-origin'}:{cache:'no-store',credentials:'same-origin'});
 return response.json();
}
const errors:Record<string,string>={
 code_invalid:'That code is invalid or has expired. Check your email or request a new code.',
 try_later:'Too many requests. Please try again later.',
 email_unavailable:'The email could not be sent. Please try again later.',
 not_available:'This address is not enabled for the private account test.',
 preview_disabled:'Sign-in is not enabled for this preview.',
 session_unavailable:'Your session could not be checked. Please try again.',
};
const panel='rounded-2xl border border-[#d4b26a]/20 bg-[#171518] p-5 sm:p-7';
const field='w-full min-h-12 rounded-lg border border-[#d4b26a]/30 bg-[#0f0e10] px-4 py-3 text-[#f7f3ec] outline-none focus:border-[#d4b26a] disabled:opacity-55';
const action='inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#d8b875] px-5 py-3 font-medium text-[#15100c] transition hover:bg-[#efd29b] disabled:opacity-45 disabled:cursor-not-allowed';
export function CustomerAccountPreview({configured,savedLooksEnabled}:{configured:boolean;savedLooksEnabled:boolean}){
 const [email,setEmail]=useState(''),[code,setCode]=useState(''),[step,setStep]=useState<'email'|'code'>('email');
 const [customer,setCustomer]=useState<{email:string}|null>(null),[checking,setChecking]=useState(configured),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  if(!configured)return;
  let active=true;
  sessionRequest().then(r=>{if(active){if(r.ok)setCustomer(r.customer??null);else setMessage(errors[r.code||'']||errors.session_unavailable);}}).catch(()=>{if(active)setMessage(errors.session_unavailable);}).finally(()=>{if(active)setChecking(false);});
  return()=>{active=false;};
 },[configured]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!configured||busy||checking)return;
  setBusy(true);setMessage('');
  try{
   const r=await sessionRequest(step==='email'?{action:'start',email}:{action:'verify',email,code});
   if(!r.ok){setMessage(errors[r.code||'']||errors.session_unavailable);return;}
   if(step==='email'){setStep('code');setCode('');setMessage('A sign-in code was requested. Check your inbox and spam folder.');}
   else {setCustomer(r.customer??null);setCode('');setMessage('');}
  }catch{setMessage(errors.session_unavailable);}finally{setBusy(false);}
 }
 async function logout(){
  if(busy)return;setBusy(true);setMessage('');
  try{const r=await sessionRequest({action:'logout'});if(!r.ok){setMessage(errors.session_unavailable);return;}setCustomer(null);setEmail('');setStep('email');}
  catch{setMessage(errors.session_unavailable);}finally{setBusy(false);}
 }
 return <div data-testid="customer-account-review" className="mx-auto max-w-[1080px]">
  <div className="mb-6 border-b border-[#d4b26a]/20 pb-5 sm:mb-8">
   <div className="eyebrow-gold flex items-center gap-2"><UserRound size={15}/> THEFEYA · Your private wardrobe</div>
   <h1 className="visual-display mt-3 text-[clamp(42px,5vw,68px)] leading-[.98] text-[#f7f3ec]">My Account</h1>
   <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--bone-dim)]">Save the pieces you love and keep your order information close at hand.</p>
  </div>
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]">
   <section className={panel} aria-labelledby="account-signin-title">
    <div className="flex items-center gap-3 text-[#e1c68e]"><Mail size={21}/><span className="eyebrow-gold">Your access</span></div>
    <h2 id="account-signin-title" className="visual-display mt-3 text-[32px] leading-tight text-[#f7f3ec]">{customer?'Welcome back':'Sign in or create an account'}</h2>
    {customer?<div className="mt-4"><p className="break-all text-sm text-[#e1c68e]">{customer.email}</p><p className="mt-2 text-sm leading-6 text-[var(--bone-dim)]">Your email is verified. Order linking is not enabled in this preview.</p><button disabled={busy} onClick={logout} className={action+' mt-5'}><LogOut size={16}/> Sign out</button></div>:<>
     <p className="mt-2 text-sm leading-6 text-[var(--bone-dim)]">Use your email and a one-time code. No password to remember. You can always shop as a guest.</p>
     {!configured&&<p role="status" className="mt-4 rounded-lg border border-[#d4b26a]/25 bg-[#d4b26a]/5 p-3 text-xs leading-5 text-[#e1c68e]">Private design review. Email sign-in is disabled until the separate authentication service and email delivery are configured.</p>}
     <form onSubmit={submit} className="mt-5 grid gap-3">
      <label htmlFor="account-email" className="text-sm text-[#f7f3ec]">Email address</label>
      <input id="account-email" type="email" autoComplete="email" required maxLength={254} className={field} disabled={!configured||checking||busy||step==='code'} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
      {step==='code'&&<><label htmlFor="account-code" className="text-sm text-[#f7f3ec]">Verification code</label><input id="account-code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={field} disabled={busy} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))}/></>}
      <button type="submit" disabled={!configured||checking||busy} className={action}>{busy?'Please wait…':step==='email'?'Send sign-in code':'Verify and sign in'} <ArrowRight size={17}/></button>
      {step==='code'&&<button type="button" disabled={busy} onClick={()=>{setStep('email');setCode('');setMessage('');}} className="text-left text-sm text-[#e1c68e] underline underline-offset-4">Change email or request another code</button>}
     </form>
     <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[var(--bone-dim)]"><ShieldCheck size={17} className="shrink-0 text-[#d4b26a]"/> Your sign-in is separate from promotional emails. Read our <Link className="text-[#e1c68e] underline" href="/privacy">Privacy Policy</Link>.</p>
    </>}
    {message&&<p role="status" className="mt-4 text-sm leading-6 text-[#e1c68e]">{message}</p>}
   </section>
   <div className="grid gap-4">
    <section className={panel}>
     <PackageCheck size={23} className="text-[#d4b26a]"/>
     <h2 className="visual-display mt-3 text-[29px] text-[#f7f3ec]">Orders & delivery</h2>
     <p className="mt-2 text-sm leading-6 text-[var(--bone-dim)]">Already placed an order? Use the private order link from checkout to review your order details. Contact our studio with your order number if you need help.</p>
     <Link href="/contact" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#e1c68e] underline underline-offset-4">Get order support <ArrowRight size={16}/></Link>
    </section>
    <section className={panel}>
     <MessageCircle size={23} className="text-[#d4b26a]"/>
     <h2 className="visual-display mt-3 text-[29px] text-[#f7f3ec]">The atelier</h2>
     <p className="mt-2 text-sm leading-6 text-[var(--bone-dim)]">Questions about sizing, your look or a delivery deadline? Our studio can help before you order.</p>
     <div className="mt-4 flex flex-wrap gap-4 text-sm"><Link href="/size-guide" className="text-[#e1c68e] underline underline-offset-4">Size guide</Link><Link href="/contact" className="text-[#e1c68e] underline underline-offset-4">Contact TheFEYA</Link></div>
    </section>
   </div>
  </div>
  <section className={panel+' mt-4'}><div className="flex items-center gap-2 text-[#e1c68e]"><Heart size={20}/><span className="eyebrow-gold">Saved looks</span></div>{customer&&savedLooksEnabled?<CustomerSavedLooks key={customer.email}/>:<SavedPiecesList/>}<Link href="/shop" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-[#e1c68e] underline underline-offset-4">Explore the collection <ArrowRight size={16}/></Link></section>
 </div>;
}
