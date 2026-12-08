'use client';
/* Owner design review of the selected concept B (refined). Demo data only; the live account renders the
   same AccountSections components with server data once F1a-2 is installed and enabled. */
import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,LogOut} from 'lucide-react';
import type {AccountOrder} from '@/lib/customer/accountDataContract';
import {AccountTabs,DataPanel,LooksPanel,OrdersPanel,ProfilePanel} from './account/AccountSections';
import s from './CustomerAccountPreview.module.css';
import a from './account/AccountSections.module.css';
import c from './AccountConcepts.module.css';

const IMG={
 a:'https://i.etsystatic.com/54033853/r/il/eb4fff/7028709518/il_fullxfull.7028709518_ceou.jpg',
 b:'https://i.etsystatic.com/54033853/r/il/99afc2/6791380453/il_fullxfull.6791380453_shyu.jpg',
 c:'https://i.etsystatic.com/54033853/r/il/3924b5/6997775874/il_fullxfull.6997775874_nmgg.jpg',
 d:'https://i.etsystatic.com/54033853/r/il/b21f91/6755212548/il_fullxfull.6755212548_4dne.jpg',
 e:'https://i.etsystatic.com/54033853/r/il/7ee0de/7026838771/il_fullxfull.7026838771_rwq7.jpg',
};
const ORDERS:AccountOrder[]=[
 {order_number:'FEYA-104233',status:'paid',currency:'EUR',total_minor:61200,refunded_minor:0,shipping_minor:1900,remote_minor:0,handling_minor:0,extras:[],created_at:'2026-12-02T10:00:00Z',paid_at:'2026-12-02T10:02:00Z',
  shipping_method:'standard',country_code:'ES',lines:[
   {title:'Silver Metallic Dress Costume for Stage',option:'Full look',color:'Silver',size:'M',quantity:1,line_minor:41200,image:IMG.a},
   {title:'Silver Rave Outfit With Skirt',option:'Top + skirt',color:'Silver',size:'M',quantity:1,line_minor:18100,image:IMG.d}]},
 {order_number:'FEYA-103870',status:'partially_refunded',currency:'EUR',total_minor:28650,refunded_minor:4000,shipping_minor:3200,remote_minor:0,handling_minor:0,extras:[{label:'Gift box',quantity:1,amount_minor:800}],created_at:'2026-11-14T10:00:00Z',paid_at:'2026-11-14T10:03:00Z',
  shipping_method:'express',country_code:'FR',lines:[
   {title:'Silver Futuristic Armor Costume for Stage',option:'Top + skirt',color:'Silver',size:'S',quantity:1,line_minor:24650,image:IMG.c}]},
];
const LOOKS=[{id:'1',piece:{slug:'demo-1',title:'Silver Metallic Top And Skirt Set',image:IMG.b}},{id:'2',piece:{slug:'demo-2',title:'Silver Rave Outfit With Skirt',image:IMG.d}},
 {id:'3',piece:{slug:'demo-3',title:'Silver Metallic Top And Skirt Set for Burning Man',image:IMG.e}},{id:'4',piece:{slug:'demo-4',title:'Silver Metallic Dress Costume for Stage',image:IMG.a}}];

export function AccountConcepts(){
 return <>
  <div className={c.bar} role="note"><strong>Final design · concept B</strong><span>demo data · not a working account · links are disabled</span></div>
  <div className={s.account}>
   <div className={s.hero}>
    <div className={s.lightArt} aria-hidden="true"/>
    <div className={s.editorial} aria-hidden="true">
     <div className={s.editorialSignature}><p>Your private<br/>wardrobe</p><span/></div>
     <div className={s.portraitFrame}><Image src="/editorial/home-couture/carnival-hero-cutout-v1.webp" alt="" width={731} height={960} sizes="460px" className={s.portrait}/></div>
    </div>
    <section className={s.access} aria-label="Signed-in account">
     <h1>My account</h1>
     <h2>Welcome back, Alexandra</h2>
     <p className={s.emailIdentity}>alexandra@example.com</p>
     <p className={s.description}>Your saved looks and orders are private to you and available on any device where you sign in.</p>
     <button type="button" className={s.outline+' '+s.signOut}><LogOut size={18} aria-hidden="true"/> Sign out</button>
     <Link href="/shop" className={s.outline+' '+s.continueShopping}>Continue shopping <ArrowUpRight size={18} aria-hidden="true"/></Link>
    </section>
   </div>
   <AccountTabs counts={{orders:ORDERS.length,saved:LOOKS.length}}
    saved={<LooksPanel items={LOOKS} importCount={0} onRemove={()=>{}}/>}
    orders={<OrdersPanel orders={ORDERS} importCount={1} onImport={()=>{}}/>}
    profile={<div className={a.twoCol}><ProfilePanel profile={{display_name:'Alexandra',measurement_unit:'cm'}} onSave={()=>{}}/><DataPanel onDeletion={()=>{}}/></div>}/>
  </div>
 </>;
}
