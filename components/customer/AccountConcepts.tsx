'use client';
/* F1a-2 design concepts for owner selection. Demo data only; never wired to accounts or orders. */
import Image from 'next/image';
import Link from 'next/link';
import {useState} from 'react';
import {ArrowUpRight,ChevronDown,Download,Heart,LogOut,MessageCircle,PackageCheck,ShieldCheck,UserRound} from 'lucide-react';
import s from './CustomerAccountPreview.module.css';
import c from './AccountConcepts.module.css';

const IMG={
 a:'https://i.etsystatic.com/54033853/r/il/eb4fff/7028709518/il_fullxfull.7028709518_ceou.jpg',
 b:'https://i.etsystatic.com/54033853/r/il/99afc2/6791380453/il_fullxfull.6791380453_shyu.jpg',
 c:'https://i.etsystatic.com/54033853/r/il/3924b5/6997775874/il_fullxfull.6997775874_nmgg.jpg',
 d:'https://i.etsystatic.com/54033853/r/il/b21f91/6755212548/il_fullxfull.6755212548_4dne.jpg',
 e:'https://i.etsystatic.com/54033853/r/il/7ee0de/7026838771/il_fullxfull.7026838771_rwq7.jpg',
};
const ORDERS=[
 {n:'FEYA-104233',date:'2 Dec 2026',status:'Paid',title:'Silver Metallic Dress Costume for Stage',detail:'Full look · Silver · M · ×1',total:'€412.00',img:IMG.a,ship:'Standard delivery · Spain'},
 {n:'FEYA-103870',date:'14 Nov 2026',status:'Partially refunded',title:'Silver Futuristic Armor Costume for Stage',detail:'Top + skirt · Silver · S · ×1',total:'€286.50',img:IMG.c,ship:'Express delivery · France'},
];
const SAVED=[{t:'Silver Metallic Top And Skirt Set',i:IMG.b},{t:'Silver Rave Outfit With Skirt',i:IMG.d},{t:'Silver Metallic Top And Skirt Set for Burning Man',i:IMG.e}];
export type ConceptVariant='a'|'b'|'c';
const NAMES:Record<ConceptVariant,string>={a:'A · Two balanced columns',b:'B · Account tabs',c:'C · Two rows'};

function Hero(){
 return <div className={s.hero}>
  <div className={s.lightArt} aria-hidden="true"/>
  <div className={s.editorial} aria-hidden="true">
   <div className={s.editorialSignature}><p>Your private<br/>wardrobe</p><span/></div>
   <div className={s.portraitFrame}><Image src="/editorial/home-couture/carnival-hero-cutout-v1.webp" alt="" width={731} height={960} sizes="460px" className={s.portrait}/></div>
  </div>
  <section className={s.access} aria-label="Signed-in account">
   <h1>My account</h1>
   <p className={c.greeting}>Welcome back, Alexandra</p>
   <p className={s.emailIdentity}>alexandra@example.com</p>
   <p className={s.description}>Your saved looks and orders are private to you and available on any device where you sign in.</p>
   <div className={c.identityRow}>
    <Link href="/shop" className={s.outline}>Continue shopping <ArrowUpRight size={16} aria-hidden="true"/></Link>
    <button type="button" className={s.textLink}><LogOut size={17} aria-hidden="true"/> Sign out</button>
   </div>
  </section>
 </div>;
}
function Saved(){
 return <section className={s.wardrobe} aria-label="Saved looks">
  <div className={s.sectionHeading}><h2><Heart size={36} strokeWidth={1.35} aria-hidden="true"/> Saved looks</h2><p className={s.description}>Private to your account. Current prices are on each product page.</p></div>
  <div className={c.savedGrid}>{SAVED.map(x=><article key={x.t}>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={x.i} alt="" loading="lazy"/><h3>{x.t}</h3></article>)}</div>
 </section>;
}
function OrderRow({o,open,onToggle}:{o:typeof ORDERS[number];open?:boolean;onToggle?:()=>void}){
 return <article className={c.order}>
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img src={o.img} alt="" loading="lazy"/>
  <div className={c.orderMain}><h3>{o.n} · {o.date}</h3><p>{o.title}</p><p>{o.detail}</p>
   {open&&<div className={c.detail}><div><span>Delivery</span><span>{o.ship}</span></div><div><span>Paid</span><span>{o.total}</span></div><Link href="/contact" className={s.textLink}>Ask about this order <ArrowUpRight size={15} aria-hidden="true"/></Link></div>}
  </div>
  <div className={c.orderSide}><span className={o.status==='Paid'?c.chip:c.chip+' '+c.chipMuted}>{o.status}</span><span className={c.money}>{o.total}</span>
   {onToggle&&<button type="button" className={s.textLink} aria-expanded={!!open} onClick={onToggle}>{open?'Hide':'Details'} <ChevronDown size={15} aria-hidden="true"/></button>}</div>
 </article>;
}
function ImportRow(){
 return <div className={c.importRow}><p>We found <strong>1 order</strong> paid in this browser. Add it to your account to see it on every device.</p><button type="button" className={s.outline}>Add to my account</button></div>;
}
function Orders({full=false}:{full?:boolean}){
 const [open,setOpen]=useState<string|null>(full?ORDERS[0].n:null);
 const [all,setAll]=useState(full);
 return <section className={c.card} aria-label="My orders">
  <div className={c.cardHead}><PackageCheck size={30} strokeWidth={1.4} aria-hidden="true"/><h2>My orders</h2></div>
  <p className={s.description} style={{marginTop:8}}>Payment status is shown from verified payment records. Production and shipping updates arrive with the next release.</p>
  <ImportRow/>
  <div className={c.orderList}>{ORDERS.slice(0,all?2:1).map(o=><OrderRow key={o.n} o={o} open={open===o.n} onToggle={()=>setOpen(open===o.n?null:o.n)}/>)}</div>
  {!full&&<button type="button" className={s.textLink} aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Show latest only':'View all 2 orders'} <ChevronDown size={15} aria-hidden="true"/></button>}
 </section>;
}
function Profile(){
 const [unit,setUnit]=useState<'cm'|'in'>('cm');
 return <section className={c.card} aria-label="Profile">
  <div className={c.cardHead}><UserRound size={30} strokeWidth={1.4} aria-hidden="true"/><h2>Profile</h2></div>
  <div className={c.formGrid}>
   <label>Name <input className={s.field} defaultValue="Alexandra" maxLength={80} autoComplete="name"/></label>
   <div style={{display:'grid',gap:6}}><span style={{fontSize:14,fontWeight:550,color:'#f2e7d8'}}>Measurements</span>
    <div className={c.segmented} role="group" aria-label="Measurement units">{(['cm','in'] as const).map(u=><button key={u} type="button" aria-pressed={unit===u} onClick={()=>setUnit(u)}>{u}</button>)}</div></div>
  </div>
  <button type="button" className={s.outline} style={{marginTop:14}}>Save profile</button>
 </section>;
}
function Privacy(){
 return <section className={c.card} aria-label="Privacy">
  <div className={c.cardHead}><ShieldCheck size={30} strokeWidth={1.4} aria-hidden="true"/><h2>Your data</h2></div>
  <p className={s.description} style={{marginTop:8}}>Download everything stored in your account, or ask us to delete it. Order and payment records are kept as the law requires.</p>
  <div className={c.privacyRow}><button type="button" className={s.outline}><Download size={16} aria-hidden="true"/> Download my data</button><button type="button" className={c.danger}>Request account deletion</button></div>
 </section>;
}
function Atelier({compact=false}:{compact?:boolean}){
 if(compact)return <div className={c.strip}><MessageCircle size={26} aria-hidden="true"/><p>Questions about fit, custom designs or your event date?</p><Link href="/size-guide" className={s.outline}>Size guide <ArrowUpRight size={16} aria-hidden="true"/></Link><Link href="/contact" className={s.textLink}>Contact us <ArrowUpRight size={16} aria-hidden="true"/></Link></div>;
 return <section className={s.service} aria-label="Atelier support"><MessageCircle className={s.serviceIcon} size={34} strokeWidth={1.4} aria-hidden="true"/><div className={s.serviceCopy}><h2>Atelier support</h2><p className={s.description}>Questions about fit, custom designs or your event date?</p><div className={s.serviceActions}><Link href="/size-guide" className={s.outline}>Size guide <ArrowUpRight size={16} aria-hidden="true"/></Link><Link href="/contact" className={s.textLink}>Contact us <ArrowUpRight size={16} aria-hidden="true"/></Link></div></div></section>;
}
function Tabs(){
 const [tab,setTab]=useState<'wardrobe'|'orders'|'profile'>('orders');
 const labels={wardrobe:'Saved looks',orders:'My orders',profile:'Profile & data'} as const;
 return <>
  <div className={c.tabs} role="tablist" aria-label="Account sections">{(Object.keys(labels) as (keyof typeof labels)[]).map(k=><button key={k} type="button" role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{labels[k]}</button>)}</div>
  <div className={c.tabPanel} role="tabpanel">{tab==='wardrobe'?<Saved/>:tab==='orders'?<Orders full/>:<div className={c.twoCol}><Profile/><Privacy/></div>}</div>
  <Atelier compact/>
 </>;
}
export function AccountConcepts({variant}:{variant:ConceptVariant}){
 return <>
  <nav className={c.bar} aria-label="Design concepts"><strong>Design concept</strong><span>demo data · not a working account</span>
   {(Object.keys(NAMES) as ConceptVariant[]).map(v=><Link key={v} href={'/account/concepts?v='+v} aria-current={v===variant?'page':undefined}>{NAMES[v]}</Link>)}</nav>
  <div className={s.account}>
   <Hero/>
   {variant==='a'&&<div className={c.balanced}><div className={c.stack}><Saved/><Orders/></div><div className={c.stack}><Profile/><Privacy/><Atelier/></div></div>}
   {variant==='b'&&<Tabs/>}
   {variant==='c'&&<>
    <div className={s.accountBody}><Saved/><Orders/></div>
    <div className={c.threeCol}><Profile/><Privacy/><Atelier/></div>
   </>}
  </div>
 </>;
}
