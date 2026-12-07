'use client';
import Link from 'next/link';
import Image from 'next/image';
import {useEffect,useState,type FormEvent} from 'react';
import {ArrowRight,ArrowUpRight,Heart,PackageCheck,ShieldCheck,MessageCircle,LogOut,Ruler} from 'lucide-react';
import {SavedPiecesList} from '@/components/SavedPiecesClient';
import {CustomerSavedLooks} from './CustomerSavedLooks';
import s from './CustomerAccountPreview.module.css';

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

 return <div data-testid="customer-account-review" className={s.account}>
  <header className={s.heading}>
   <div><p className={s.kicker}>TheFEYA / Client atelier</p><h1>My account<span> Your private wardrobe.</span></h1></div>
   <Link href="/shop" className={s.textLink}>Continue exploring <ArrowUpRight size={17} aria-hidden="true"/></Link>
  </header>
  <div className={s.hero}>
   <div className={s.editorial}>
    <Image src="/editorial/about/about-stage-trio-v2.webp" alt="TheFEYA stage looks in gold, black and silver" width={1536} height={1024} sizes="(max-width: 760px) 90vw, (max-width: 1200px) 50vw, 680px" className={s.portrait}/>
    <div className={s.editorialCopy}>
     <p className={s.kicker}>Designed for your next moment</p>
     <p className={s.editorialTitle}>Make it<br/><em>your own.</em></p>
     <p>Collect the pieces that feel like you.</p>
    </div>
   </div>
   <section id="account-access" className={s.access} aria-labelledby="account-signin-title">
    <p className={s.kicker}>{checking?'Secure access':customer?'Your profile':'Private access'}</p>
    <h2 id="account-signin-title">{checking?'Checking your account':customer?'Welcome back.':step==='email'?'Welcome to TheFEYA.':'Check your email.'}</h2>
    {checking?<p role="status" className={s.description}>Checking your secure session…</p>:customer?<div>
     <p className={s.emailIdentity}>{customer.email}</p>
     <p className={s.description}>Your email is verified. Order linking is not enabled in this preview.</p>
     <button type="button" disabled={busy} onClick={logout} className={s.outline}><LogOut size={17} aria-hidden="true"/> Sign out</button>
    </div>:<>
     <p className={s.description}>{step==='email'?'Sign in or create an account with a one-time email code. No password needed.':'Enter the six-digit code sent to your email address.'}</p>
     {!configured&&<p role="status" className={s.previewNote}>Design preview · email sign-in is not enabled yet.</p>}
     <form onSubmit={submit} className={s.form}>
      <label htmlFor="account-email">Email address</label>
      <input id="account-email" type="email" autoComplete="email" required maxLength={254} className={s.field} disabled={!configured||checking||busy||step==='code'} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
      {step==='code'&&<><label htmlFor="account-code">Verification code</label><input id="account-code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={s.field} disabled={busy} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))}/></>}
      <button type="submit" disabled={!configured||checking||busy} className={s.primary}>{busy?'Please wait…':step==='email'?'Continue with email':'Verify and sign in'} <ArrowRight size={17} aria-hidden="true"/></button>
      {step==='code'&&<button type="button" disabled={busy} onClick={()=>{setStep('email');setCode('');setMessage('');}} className={s.changeEmail}>Change email or request another code</button>}
     </form>
     <p className={s.privacy}><ShieldCheck size={17} aria-hidden="true"/> <span>Sign-in is separate from marketing consent. <Link href="/privacy">Privacy policy</Link>.</span></p>
     <Link href="/shop" className={s.guestLink}>You can always shop as a guest <ArrowUpRight size={14} aria-hidden="true"/></Link>
    </>}
    {message&&<p role="status" className={s.notice}>{message}</p>}
   </section>
  </div>
  <nav aria-label="Account sections" className={s.navigation}>
   <a href="#saved-looks"><Heart aria-hidden="true" size={18}/> <span>Saved looks</span><ArrowUpRight aria-hidden="true" size={14}/></a>
   <a href="#orders"><PackageCheck aria-hidden="true" size={18}/> <span>Orders & delivery</span><ArrowUpRight aria-hidden="true" size={14}/></a>
   <a href="#atelier"><MessageCircle aria-hidden="true" size={18}/> <span>Atelier support</span><ArrowUpRight aria-hidden="true" size={14}/></a>
  </nav>
  <section id="saved-looks" className={s.wardrobe} aria-labelledby="saved-looks-title">
   <div className={s.sectionHeading}><div><p className={s.kicker}>01 / Your collection</p><h2 id="saved-looks-title">Saved looks</h2></div><Link href="/shop" className={s.textLink}>Discover pieces <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
   <div className={s.savedContent}>{checking?<p role="status" className={s.description}>Checking your account…</p>:customer&&savedLooksEnabled?<CustomerSavedLooks key={customer.email}/>:<SavedPiecesList/>}</div>
  </section>
  <div className={s.serviceGrid}>
   <section id="orders" className={s.service} aria-labelledby="orders-title">
    <div className={s.serviceTop}><p className={s.kicker}>02 / Your order</p><PackageCheck aria-hidden="true" size={24}/></div>
    <h2 id="orders-title">Orders & delivery</h2>
    <p className={s.description}>Already placed an order? Open the private order link from checkout to review your order details, or contact the atelier with your order number.</p>
    <Link href="/contact" className={s.outline}>Get order support <ArrowUpRight size={15} aria-hidden="true"/></Link>
   </section>
   <section id="atelier" className={s.service} aria-labelledby="atelier-title">
    <div className={s.serviceTop}><p className={s.kicker}>03 / Made for you</p><Ruler aria-hidden="true" size={24}/></div>
    <h2 id="atelier-title">Atelier support</h2>
    <p className={s.description}>Planning a performance, finding your fit or working towards an event date? Tell us about your next look.</p>
    <div className={s.serviceActions}><Link href="/size-guide" className={s.outline}>Size guide <ArrowUpRight size={15} aria-hidden="true"/></Link><Link href="/contact" className={s.textLink}>Contact us <ArrowUpRight size={15} aria-hidden="true"/></Link></div>
   </section>
  </div>
 </div>;
}
