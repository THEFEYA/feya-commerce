'use client';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowRight} from 'lucide-react';
import s from './AccountWardrobeEmpty.module.css';

// Existing brand-approved editorial assets, not fake saved products. The links
// lead to real collections, and nothing is added to a customer's list.
const inspiration=[
 {src:'/editorial/home-couture/carnival-hero-cutout-v1.webp',href:'/collections/carnival-costumes',label:'Carnival',position:'50% 32%'},
 {src:'/editorial/go-go-looks/go-go-hero-gold-black-natural-v2.webp',href:'/collections/performance-costumes',label:'Stage',position:'50% 40%'},
 {src:'/editorial/collections-directory/gold-braid-stage.webp',href:'/collections/performance-costumes',label:'Performance',position:'50% 65%'},
] as const;
export function AccountWardrobeEmpty({local=false}:{local?:boolean}){
 return <div className={s.empty} data-testid={local?'account-local-empty':'account-cloud-empty'}>
  <div className={s.inspiration}>
   <p className={s.label}>Explore for inspiration</p>
   <div className={s.tiles}>
    {inspiration.map(item=><Link className={s.tile} href={item.href} key={item.src} aria-label={'Explore '+item.label+' collection'}>
     <div className={s.art}><Image src={item.src} alt="" fill sizes="(max-width: 760px) 25vw, 180px" style={{objectPosition:item.position}}/></div>
     <span>{item.label}</span>
    </Link>)}
   </div>
  </div>
  <div className={s.copy}>
   <svg className={s.hanger} width="48" height="42" viewBox="0 0 48 42" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 8a4.5 4.5 0 1 1 7 3.8c-2.6 1.8-3 3.4-3 5.2v1.5L4 32a2 2 0 0 0 1.1 3.6h37.8A2 2 0 0 0 44 32L24 18.5"/></svg>
   <p className={s.title}>Your wardrobe<br/>is waiting</p>
   <p className={s.description}>Explore the collection and save the looks you love.{local?' Your list is saved in this browser.':''}</p>
   <Link href="/shop" className={s.button}>Explore collection <ArrowRight size={18} aria-hidden="true"/></Link>
  </div>
 </div>;
}
