'use client';
/* Signed-in account sections (owner-selected concept B, refined). Presentational: the live account and the
   design-review page pass data in; nothing here fetches, stores or invents orders. */
import Link from 'next/link';
import {useId,useState,type ReactNode} from 'react';
import {ArrowUpRight,Check,ChevronDown,Download,Heart,MessageCircle,PackageCheck,ShieldCheck,Trash2,UserRound} from 'lucide-react';
import {paymentStatusLabel,receiptDeliveryLabel,receiptMoney} from '@/lib/payments/buyerOrderDetails';
import type {PaymentCurrency} from '@/lib/payments/marketMoney';
import {STUDIO_TOPICS,studioEnquiryMailto} from '@/lib/studioEnquiry';
import type {AccountOrder} from '@/lib/customer/accountDataContract';
import {CUSTOMER_STEPS,carrierLabel,progressStepIndex,trackingUrl} from '@/lib/customer/orderProgress';
import s from './AccountSections.module.css';
import v from '../CustomerAccountPreview.module.css';

export type AccountTab='saved'|'orders'|'profile';
const day=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const date=(iso:string|null)=>{if(!iso)return '';const d=new Date(iso);return Number.isFinite(d.valueOf())?day.format(d):'';};
const regions=(()=>{try{return new Intl.DisplayNames(['en'],{type:'region'});}catch{return null;}})();
const country=(code:string|null)=>code&&/^[A-Z]{2}$/.test(code)?(regions?.of(code)||code):'';
const money=(minor:number,currency:string)=>receiptMoney(minor,currency as PaymentCurrency);
const lineMeta=(l:AccountOrder['lines'][number])=>[l.option,l.color,l.size,'×'+l.quantity].filter(Boolean).join(' · ');
const ORDER_TOPICS=STUDIO_TOPICS.filter(t=>t.order&&t.label!=='Order questions');

export function AccountTabs({counts,initial='orders',saved,orders,profile}:{counts:Partial<Record<AccountTab,number>>;initial?:AccountTab;saved:ReactNode;orders:ReactNode;profile:ReactNode}){
 const [tab,setTab]=useState<AccountTab>(initial);
 const id=useId();
 const labels:Record<AccountTab,string>={saved:'Saved looks',orders:'My orders',profile:'Profile & data'};
 const order:AccountTab[]=['saved','orders','profile'];
 return <>
  <div className={s.tabs} role="tablist" aria-label="Account sections" onKeyDown={e=>{
   const i=order.indexOf(tab);if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();
   const next=order[(i+(e.key==='ArrowRight'?1:order.length-1))%order.length];setTab(next);
   (document.getElementById(id+next) as HTMLButtonElement|null)?.focus();}}>
   {order.map(k=><button key={k} id={id+k} type="button" role="tab" aria-selected={tab===k} aria-controls={id+k+'-panel'} tabIndex={tab===k?0:-1} onClick={()=>setTab(k)}>
    {labels[k]}{typeof counts[k]==='number'&&counts[k]!>0&&<span className={s.count}>{counts[k]}</span>}</button>)}
  </div>
  {order.map(k=><div key={k} id={id+k+'-panel'} role="tabpanel" aria-labelledby={id+k} hidden={tab!==k}>{k==='saved'?saved:k==='orders'?orders:profile}</div>)}
  <AtelierStrip/>
 </>;
}

export function AtelierStrip(){
 return <div className={s.strip}><MessageCircle size={26} strokeWidth={1.4} aria-hidden="true"/><p>Questions about fit, custom designs or your event date?</p>
  <Link href="/size-guide" className={v.outline}>Size guide <ArrowUpRight size={16} aria-hidden="true"/></Link>
  <Link href="/contact" className={v.textLink}>Contact us <ArrowUpRight size={16} aria-hidden="true"/></Link></div>;
}

export function HelpMenu({orderNumber}:{orderNumber:string}){
 return <details className={s.help}>
  <summary>Need help with this order? <ChevronDown size={14} aria-hidden="true"/></summary>
  <ul>{ORDER_TOPICS.map(t=><li key={t.label}><a href={studioEnquiryMailto(t,orderNumber,'')}>{t.label}</a></li>)}
   <li><Link href="/contact">Other ways to contact us</Link></li></ul>
 </details>;
}

/** F1b: Confirmed (verified payment) -> In production -> Shipped -> Delivered (owner events only). */
function OrderProgressNote({order}:{order:AccountOrder}){
 const p=order.progress;
 if(order.status==='refunded')return <>This order was refunded.</>;
 if(!p)return <>Your order is confirmed. Production and shipping updates will appear here.</>;
 if(p.stage==='in_production')return <>In production at our atelier since {date(p.updated_at)}.</>;
 const carrier=carrierLabel(p.carrier),url=trackingUrl(p.tracking_number);
 return <span className={s.parcel}><span>{p.stage==='shipped'?'Shipped':'Delivered'} {date(p.updated_at)}{carrier&&p.carrier!=='other'?' · '+carrier:''}{p.tracking_number?' · '+p.tracking_number:''}</span>
  {url&&p.stage==='shipped'&&<a href={url} target="_blank" rel="noopener noreferrer">Track parcel <ArrowUpRight size={14} aria-hidden="true"/></a>}</span>;
}
function OrderSteps({order}:{order:AccountOrder}){
 if(order.status==='refunded')return null;
 const current=progressStepIndex(order.progress);
 return <ol className={s.steps} aria-label="Order progress">{CUSTOMER_STEPS.map((step,i)=>
  <li key={step.key} data-state={i<current?'done':i===current?'current':'next'} aria-current={i===current?'step':undefined}>
   <span className={s.dot} aria-hidden="true">{i<current&&<Check size={12} strokeWidth={2.4}/>}</span><span>{step.label}</span></li>)}</ol>;
}

/** One order = its pieces, then one summary row with the full amount. No separate "order" tile:
 *  the owner rejected a duplicated lead item because it reads as an extra product. */
export function OrderCard({order}:{order:AccountOrder}){
 const paidOn=date(order.paid_at);
 const status=paymentStatusLabel(order.status);
 const pieces=order.lines.reduce((n,l)=>n+(l.quantity||1),0);
 // Delivery shows its own amount so pieces + extras + delivery add up to the order total.
 const delivery=order.shipping_minor+order.remote_minor+order.handling_minor;
 return <article className={s.order} aria-label={'Order '+order.order_number}>
  <header className={s.orderHead}>
   <p className={s.eyebrow}>{order.kind==='sample'?'Sample order':order.order_number} · {date(order.created_at)} · {pieces} {pieces===1?'piece':'pieces'}</p>
   <span className={s.chips}>{order.kind!=='customer'&&<span className={s.chip} data-tone="note">{order.kind==='sample'?'Sample':'Test order'}</span>}
    <span className={s.chip} data-tone={order.status==='paid'?undefined:'muted'}>{status}</span></span>
  </header>
  <div className={s.lines}>{order.lines.map((l,i)=><div key={i} className={s.line}>
   <div className={s.media}>{l.image?
    // eslint-disable-next-line @next/next/no-img-element
    <img src={l.image} alt="" loading="lazy"/>:<span className={s.placeholder}><PackageCheck size={28} aria-hidden="true"/></span>}</div>
   <div><h3 className={s.title}>{l.title||'Piece'}</h3><p className={s.meta}>{lineMeta(l)}</p></div>
   <span className={s.money}>{money(l.line_minor,order.currency)}</span></div>)}
   {order.extras.map((e,i)=><div key={'x'+i} className={s.extra}><span aria-hidden="true"/><span>{e.label}{e.quantity>1?' ×'+e.quantity:''}</span><span className={s.money}>{money(e.amount_minor,order.currency)}</span></div>)}</div>
  <dl className={s.summary}>
   <div><dt>Delivery</dt><dd>{receiptDeliveryLabel(order.shipping_method)}{order.country_code?' · '+country(order.country_code):''}<span className={s.sub}>{delivery>0?money(delivery,order.currency):'Included'}</span></dd></div>
   <div><dt>Payment</dt><dd>{status}{paidOn?' · '+paidOn:''}</dd></div>
   <div><dt>Order total</dt><dd className={s.total}>{money(order.total_minor,order.currency)}{order.refunded_minor>0&&<span className={s.sub}>Refunded {money(order.refunded_minor,order.currency)}</span>}</dd></div>
  </dl>
  <OrderSteps order={order}/>
  <div className={s.foot}><small><OrderProgressNote order={order}/>{order.kind==='sample'?' Sample order on the private review build — nothing was charged.':order.kind==='test'?' Internal test order.':''}</small>
   {order.kind==='customer'&&<HelpMenu orderNumber={order.order_number}/>}</div>
 </article>;
}

const VISIBLE_ORDERS=3;
export function OrdersPanel({orders,busy,notice,importCount=0,onImport}:{orders:AccountOrder[]|null;busy?:boolean;notice?:string;importCount?:number;onImport?:()=>void}){
 const [all,setAll]=useState(false);
 const shown=orders&&!all?orders.slice(0,VISIBLE_ORDERS):orders;
 return <section className={s.panel} aria-labelledby="account-orders-title">
  <div className={s.panelHead}><div><h2 id="account-orders-title"><PackageCheck size={32} strokeWidth={1.35} aria-hidden="true"/> My orders</h2>
   <p>Your paid orders with the exact pieces, options and amounts. Payment status comes from verified payment records.</p></div></div>
  {importCount>0&&onImport&&<div className={s.importRow}><p>We found <strong>{importCount} {importCount===1?'order':'orders'}</strong> paid in this browser. Add {importCount===1?'it':'them'} to your account to see {importCount===1?'it':'them'} on every device.</p>
   <button type="button" className={v.outline} disabled={busy} onClick={onImport}>Add to my account</button></div>}
  {notice&&<p role="status" className={s.notice}>{notice}</p>}
  {orders===null?<p role="status" className={s.notice}>Loading your orders…</p>
   :orders.length===0?<div className={s.empty}><p>No orders yet. Paid orders placed with this email appear here automatically, including orders placed as a guest.</p><Link href="/shop" className={v.outline}>Explore the collection <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
   :<><div className={s.list}>{shown!.map(o=><OrderCard key={o.order_number} order={o}/>)}</div>
    {orders.length>VISIBLE_ORDERS&&<button type="button" className={s.toggle} aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Show recent orders only':`Show ${orders.length-VISIBLE_ORDERS} earlier ${orders.length-VISIBLE_ORDERS===1?'order':'orders'}`} <ChevronDown size={16} aria-hidden="true"/></button>}</>}
 </section>;
}

export type LookItem={id:string;piece:{slug:string;title:string;image:string}|null};
export function LooksPanel({items,busy,notice,importCount,onImport,onRemove,children}:{items:LookItem[]|null;busy?:boolean;notice?:string;importCount:number;onImport?:()=>void;onRemove?:(id:string)=>void;children?:ReactNode}){
 return <section className={s.panel} aria-labelledby="account-saved-title">
  <div className={s.panelHead}><div><h2 id="account-saved-title"><Heart size={32} strokeWidth={1.35} aria-hidden="true"/> Saved looks</h2>
   <p>Private to your account and available on any device. Current prices and options are on each product page.</p></div></div>
  {importCount>0&&onImport&&<div className={s.importRow}><p>This browser has <strong>{importCount} saved {importCount===1?'piece':'pieces'}</strong>. Add {importCount===1?'it':'them'} to your account?</p>
   <button type="button" className={v.outline} disabled={busy} onClick={onImport}><Heart size={16} aria-hidden="true"/> Import</button></div>}
  {notice&&<p role="status" className={s.notice}>{notice}</p>}
  {items===null?<p role="status" className={s.notice}>Loading saved looks…</p>
   :items.length===0?<div className={s.empty}><p>Tap Save on any piece to keep it here.</p><Link href="/shop" className={v.outline}>Explore the collection <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
   :<div className={s.looks}>{items.map(({id,piece})=><article key={id} className={s.look}>
     {piece?<Link href={'/shop/'+piece.slug} className={s.media} aria-label={piece.title}>{piece.image?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={piece.image} alt="" loading="lazy"/>:<span className={s.placeholder}><Heart size={28} aria-hidden="true"/></span>}</Link>
      :<div className={s.unavailable}>This piece is not currently available.</div>}
     {piece&&<h3>{piece.title}</h3>}
     <div className={s.lookActions}>{piece?<Link href={'/shop/'+piece.slug}>View piece <ArrowUpRight size={15} aria-hidden="true"/></Link>:<span/>}
      {onRemove&&<button type="button" disabled={busy} onClick={()=>onRemove(id)} aria-label={'Remove '+(piece?.title||'unavailable piece')}><Trash2 size={15} aria-hidden="true"/> Remove</button>}</div>
    </article>)}</div>}
  {children}
 </section>;
}

export type ProfileValue={display_name:string|null;measurement_unit:'cm'|'in'};
export function ProfilePanel({profile,busy,notice,onSave}:{profile:ProfileValue|null;busy?:boolean;notice?:string;onSave?:(p:ProfileValue)=>void}){
 const [name,setName]=useState(profile?.display_name||'');const [unit,setUnit]=useState<'cm'|'in'>(profile?.measurement_unit||'cm');
 return <section className={s.panel} aria-labelledby="account-profile-title">
  <div className={s.panelHead}><div><h2 id="account-profile-title"><UserRound size={30} strokeWidth={1.35} aria-hidden="true"/> Profile</h2><p>How we greet you and which units we show for measurements.</p></div></div>
  <form className={s.formGrid} onSubmit={e=>{e.preventDefault();onSave?.({display_name:name.trim()||null,measurement_unit:unit});}}>
   <label>Name <input className={v.field} value={name} onChange={e=>setName(e.target.value)} maxLength={80} autoComplete="name" disabled={!profile||busy}/></label>
   <div style={{display:'grid',gap:6}}><span style={{fontSize:14,fontWeight:550,color:'#f2e7d8'}}>Measurements</span>
    <div className={s.segmented} role="group" aria-label="Measurement units">{(['cm','in'] as const).map(u=><button key={u} type="button" aria-pressed={unit===u} disabled={!profile||busy} onClick={()=>setUnit(u)}>{u}</button>)}</div></div>
   <div className={s.actions} style={{gridColumn:'1 / -1',marginTop:0}}><button type="submit" className={v.outline} disabled={!profile||busy}>Save profile</button></div>
  </form>
  {notice&&<p role="status" className={s.notice}>{notice}</p>}
 </section>;
}

export function DataPanel({busy,notice,deletionRequested,exportHref,onDeletion}:{busy?:boolean;notice?:string;deletionRequested?:boolean;exportHref?:string;onDeletion?:()=>void}){
 const [confirm,setConfirm]=useState(false);
 return <section className={s.panel} aria-labelledby="account-data-title">
  <div className={s.panelHead}><div><h2 id="account-data-title"><ShieldCheck size={30} strokeWidth={1.35} aria-hidden="true"/> Your data</h2>
   <p>Download everything stored in your account, or ask us to delete it. Order and payment records are kept as the law requires.</p></div></div>
  <div className={s.actions}>
   {exportHref?<a href={exportHref} download className={v.outline}><Download size={16} aria-hidden="true"/> Download my data</a>:<button type="button" className={v.outline} disabled><Download size={16} aria-hidden="true"/> Download my data</button>}
   {deletionRequested?<span className={s.quiet}>Deletion request received</span>
    :confirm?<><button type="button" className={v.outline} disabled={busy} onClick={()=>{onDeletion?.();setConfirm(false);}}>Confirm deletion request</button><button type="button" className={s.quiet} onClick={()=>setConfirm(false)}>Cancel</button></>
    :<button type="button" className={s.quiet} onClick={()=>setConfirm(true)}><Trash2 size={15} aria-hidden="true"/> Request account deletion</button>}
  </div>
  {notice&&<p role="status" className={s.notice}>{notice}</p>}
 </section>;
}

export function ProfileAndData(props:{profile:Parameters<typeof ProfilePanel>[0];data:Parameters<typeof DataPanel>[0]}){
 return <div className={s.twoCol}><ProfilePanel {...props.profile}/><DataPanel {...props.data}/></div>;
}
