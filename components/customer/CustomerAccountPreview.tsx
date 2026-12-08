'use client';
import Link from 'next/link';
import Image from 'next/image';
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {ArrowRight,ArrowUpRight,Heart,PackageCheck,ShieldCheck,MessageCircle,LogOut,Mail} from 'lucide-react';
import {SavedPiecesList} from '@/components/SavedPiecesClient';
import {CustomerSavedLooks} from './CustomerSavedLooks';
import {CustomerAccountData} from './CustomerAccountData';
import s from './CustomerAccountPreview.module.css';
import {writeAccountHint} from '@/lib/customer/accountHint';

type Result={ok?:boolean;enabled?:boolean;customer?:{email:string}|null;code?:string};
const API='/api/customer/session';
async function sessionRequest(body?:object):Promise<Result>{
 const response=await fetch(API,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'same-origin'}:{cache:'no-store',credentials:'same-origin'});
 return response.json();
}
const errors:Record<string,string>={
 already_signed_in:'You are already signed in. Sign out before using another email address.',
 code_invalid:'That code is invalid or has expired. Check your email or request a new code.',
 try_later:'Too many requests. Please try again later.',
 email_unavailable:'The email could not be sent. Please try again later.',
 not_available:'This address is not enabled for the private account test.',
 preview_disabled:'Sign-in is not enabled for this preview.',
 session_unavailable:'Your session could not be checked. Please try again.',
};
export function CustomerAccountPreview({configured,savedLooksEnabled,accountDataEnabled=false}:{configured:boolean;savedLooksEnabled:boolean;accountDataEnabled?:boolean}){
 const [displayName,setDisplayName]=useState<string|null>(null);
 const onProfile=useCallback((p:{display_name:string|null})=>setDisplayName(p.display_name),[]);
 const onSignedOut=useCallback(()=>{setCustomer(null);setDisplayName(null);},[]);
 const [email,setEmail]=useState(''),[code,setCode]=useState(''),[step,setStep]=useState<'email'|'code'>('email');
 const [customer,setCustomer]=useState<{email:string}|null>(null),[checking,setChecking]=useState(configured),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  if(!configured)return;
  let active=true;
  sessionRequest().then(r=>{if(active){if(r.ok)setCustomer(r.customer??null);else setMessage(errors[r.code||'']||errors.session_unavailable);}}).catch(()=>{if(active)setMessage(errors.session_unavailable);}).finally(()=>{if(active)setChecking(false);});
  return()=>{active=false;};
 },[configured]);
 // Product pages use this only to decide whether to ask the server; the server session still decides.
 useEffect(()=>{if(!configured){writeAccountHint(false);return;}if(!checking)writeAccountHint(!!customer&&savedLooksEnabled);},[configured,checking,customer,savedLooksEnabled]);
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
  try{const r=await sessionRequest({action:'logout'});if(!r.ok){setMessage(errors.session_unavailable);return;}setCustomer(null);setDisplayName(null);setEmail('');setStep('email');}
  catch{setMessage(errors.session_unavailable);}finally{setBusy(false);}
 }



 return <div data-testid="customer-account-review" className={s.account}>
  <div className={s.hero}>
   <div className={s.lightArt} data-testid="account-light-art" aria-hidden="true"/>
   <div className={s.editorial} aria-hidden="true">
    <div className={s.editorialSignature}><p>Your private<br/>wardrobe</p><span/></div>
    <div className={s.portraitFrame}>
     <Image src="/editorial/home-couture/carnival-hero-cutout-v1.webp" alt="" width={731} height={960} sizes="(max-width: 760px) 190px, (max-width: 1100px) 36vw, 460px" fetchPriority="high" className={s.portrait}/>
    </div>
   </div>
   <section id="account-access" className={s.access} aria-labelledby="account-signin-title">
    <h1>My account</h1>
    <h2 id="account-signin-title">{checking?'Checking your account…':customer?(displayName?'Welcome back, '+displayName:'Welcome back'):step==='email'?'Sign in or create an account':'Check your email'}</h2>
    {checking?<p role="status" className={s.description}>Checking your secure session…</p>:customer?<div>
     <p className={s.emailIdentity}>{customer.email}</p>
     <p className={s.description}>{accountDataEnabled?'Your saved looks and orders are private to you and available on any device where you sign in.':'Your email is verified. Order linking is not enabled in this preview.'}</p>
     <button type="button" disabled={busy} onClick={logout} className={s.outline+' '+s.signOut}><LogOut size={18} aria-hidden="true"/> Sign out</button>
    </div>:<>
     <p className={s.description}>{step==='email'?'Enter your email for a one-time sign-in code. No password needed.':'Enter the six-digit code sent to your email address.'}</p>
     <form onSubmit={submit} className={s.form}>
      <label htmlFor="account-email" className={s.srOnly}>Email address</label>
      <div className={s.inputWrap}><Mail size={21} strokeWidth={1.4} aria-hidden="true"/><input id="account-email" name="email" type="email" autoComplete="email" spellCheck={false} required maxLength={254} className={s.field} disabled={!configured||checking||busy||step==='code'} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      {step==='code'&&<><label htmlFor="account-code">Verification code</label><input id="account-code" name="code" autoComplete="one-time-code" inputMode="numeric" spellCheck={false} pattern="[0-9]{6}" maxLength={6} required className={s.field} disabled={busy} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))}/></>}
      <button type="submit" disabled={!configured||checking||busy} className={s.primary}>{busy?'Please wait…':step==='email'?'Send sign-in code':'Verify and sign in'} <ArrowRight size={20} aria-hidden="true"/></button>
      {step==='code'&&<button type="button" disabled={busy} onClick={()=>{setStep('email');setCode('');setMessage('');}} className={s.changeEmail}>Change email or request another code</button>}
      {message&&<p role="status" className={s.notice}>{message}</p>}
     </form>
    </>}
    <Link href="/shop" className={s.outline+' '+s.continueShopping}>Continue shopping <ArrowUpRight size={18} aria-hidden="true"/></Link>
    <p className={s.privacy}><ShieldCheck size={19} aria-hidden="true"/> <span>Guest checkout is always available. <Link href="/privacy">Privacy policy</Link>.</span></p>
    {!configured&&<p role="status" className={s.previewNote}>Design preview · email sign-in is not enabled yet.</p>}
    {(customer||checking)&&message&&<p role="status" className={s.notice}>{message}</p>}
   </section>
  </div>
  {customer&&accountDataEnabled&&savedLooksEnabled?<CustomerAccountData key={customer.email} onProfile={onProfile} onSignedOut={onSignedOut}/>:
  <div className={s.accountBody}>
   <section id="saved-looks" className={s.wardrobe} aria-labelledby="saved-looks-title">
    <div className={s.sectionHeading}><h2 id="saved-looks-title"><Heart size={36} strokeWidth={1.35} aria-hidden="true"/> Saved looks</h2><p className={s.description}>Save your favorite pieces and full looks to revisit, compare, and shop later.</p></div>
    <div className={s.savedContent}>{checking?<p role="status" className={s.description}>Checking your account…</p>:customer&&savedLooksEnabled?<CustomerSavedLooks key={customer.email}/>:<SavedPiecesList accountLayout/>}</div>
   </section>
   <aside className={s.services} aria-label="Order and atelier assistance">
    <section id="orders" className={s.service} aria-labelledby="orders-title">
     <PackageCheck className={s.serviceIcon} size={34} strokeWidth={1.4} aria-hidden="true"/>
     <div className={s.serviceCopy}><h2 id="orders-title">Orders & delivery</h2><p className={s.description}>Use the private link from checkout to review your order. Need help with delivery?</p>
     <Link href="/contact" className={s.outline}>Order support <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    </section>
    <section id="atelier" className={s.service} aria-labelledby="atelier-title">
     <MessageCircle className={s.serviceIcon} size={34} strokeWidth={1.4} aria-hidden="true"/>
     <div className={s.serviceCopy}><h2 id="atelier-title">Atelier support</h2><p className={s.description}>Questions about fit, custom designs or your event date?</p>
     <div className={s.serviceActions}><Link href="/size-guide" className={s.outline}>Size guide <ArrowUpRight size={16} aria-hidden="true"/></Link><Link href="/contact" className={s.textLink}>Contact us <ArrowUpRight size={16} aria-hidden="true"/></Link></div></div>
    </section>
   </aside>
  </div>}
 </div>;
}
