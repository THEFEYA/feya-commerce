export const instant = false;

import type {Metadata} from 'next';
import {Suspense,type ReactNode} from 'react';
import {connection} from 'next/server';
import {notFound} from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,Globe2,Ruler,Scissors,Sparkles,Truck,Diamond,Shirt,Layers,Plane} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {ProductCard} from '@/components/ProductCard';
import {HOME_PRESENTATION} from '@/config/homePresentation';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {readClosedReviewPresentation} from '@/lib/searchReviewPresentationServer';
import {isHybridVisualPreviewDeployment} from '@/lib/ownerPreviewPolicy';
import type {StorefrontProduct} from '@/lib/types';
import {FamilyRail,ProductRail} from './CoutureRails';
import {homeFamilyTiles} from './families';
import s from './homeDesign.module.css';

export const metadata:Metadata={title:'Homepage couture design review',robots:{index:false,follow:false},alternates:{canonical:'/'}};
const HERO='/editorial/home-couture/home-hero-dsc4953-v1.webp';
type Catalog=Map<string,StorefrontProduct>;
async function getProducts(){
 const review=isHybridVisualPreviewDeployment(process.env)?{status:'disabled' as const,release:null}:await readClosedReviewPresentation();
 if(review.status==='blocked')notFound();
 return review.status==='review'?review.release.entries.map(entry=>entry.product):await readCachedApprovedStorefrontCatalogV1();
}
function Media({product,label,position='50% 24%',sizes='(max-width: 700px) 50vw, 25vw'}:{product?:StorefrontProduct;label:string;position?:string;sizes?:string}){
 const src=product?.primary_image_url;
 return src?<Image src={src} alt={product?.primary_image_alt||label} fill sizes={sizes} loading="lazy" style={{objectPosition:position}} className={s.media}/>:<div className={s.mediaFallback}/>;
}
function StageAtmosphere(){
 // Real vector layers, not a flattened screenshot. Low-intensity arc and
 // broad satin curves leave the original costume as the brightest focal point.
 return <svg className={s.atmosphere} viewBox="0 0 1600 850" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id="coutureArc" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#59402c" stopOpacity="0"/><stop offset=".35" stopColor="#9b7856" stopOpacity=".4"/><stop offset=".63" stopColor="#e0b980" stopOpacity=".82"/><stop offset=".81" stopColor="#f4d6aa" stopOpacity=".54"/><stop offset="1" stopColor="#866748" stopOpacity=".08"/></linearGradient>
   <linearGradient id="coutureFold" x1=".2" y1="0" x2=".8" y2="1"><stop stopColor="#0d0c0e"/><stop offset=".34" stopColor="#3f3734"/><stop offset=".49" stopColor="#86796d" stopOpacity=".73"/><stop offset=".56" stopColor="#51443a"/><stop offset=".72" stopColor="#262123"/><stop offset="1" stopColor="#111012"/></linearGradient>
   <linearGradient id="coutureFold2" x1="0" y1="0" x2=".6" y2="1"><stop stopColor="#1c191b"/><stop offset=".47" stopColor="#65564b"/><stop offset=".57" stopColor="#a09181" stopOpacity=".52"/><stop offset=".72" stopColor="#2b2525"/><stop offset="1" stopColor="#111013"/></linearGradient>
   <linearGradient id="coutureEdge"><stop stopColor="#9a7a5d" stopOpacity="0"/><stop offset=".46" stopColor="#b5a393" stopOpacity=".45"/><stop offset="1" stopColor="#9a7a5d" stopOpacity="0"/></linearGradient>
   <radialGradient id="coutureFloor" cx=".5" cy=".35" r=".65"><stop stopColor="#88725d" stopOpacity=".29"/><stop offset=".6" stopColor="#312a25" stopOpacity=".3"/><stop offset="1" stopColor="#0e0d10" stopOpacity="0"/></radialGradient>
   <filter id="coutureBlur"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <ellipse cx="966" cy="274" rx="340" ry="239" transform="rotate(-23 966 274)" fill="none" stroke="#cf9c64" strokeOpacity=".13" strokeWidth="13" filter="url(#coutureBlur)"/>
  <ellipse cx="966" cy="274" rx="340" ry="239" transform="rotate(-23 966 274)" fill="none" stroke="url(#coutureArc)" strokeWidth="2.2"/>
  <path d="M-120 155 C185 438 442 541 743 382 C1005 246 1199 428 1710 123 L1710 519 C1380 385 1124 502 790 555 C350 624 72 373 -120 269Z" fill="url(#coutureFold)" opacity=".72"/>
  <path d="M-100 369 C177 556 405 525 652 443 C961 341 1150 514 1710 277 L1710 563 C1323 452 1140 612 775 603 C438 595 143 655 -100 478Z" fill="url(#coutureFold2)" opacity=".76"/>
  <path d="M-100 369 C177 556 405 525 652 443 C961 341 1150 514 1710 277" fill="none" stroke="url(#coutureEdge)" strokeWidth="2"/>
  <ellipse cx="800" cy="711" rx="890" ry="113" fill="url(#coutureFloor)"/>
 </svg>;
}
function Hero(){
 return <section className={s.hero} aria-label="Hero" data-testid="home-couture-hero">
  <div className={s.heroCopy}>
   <p className={s.brandKicker}>THEFEYA</p>
   <h1>COUTURE FOR <br/>PERFORMANCE ERA</h1>
   <p className={s.heroSub}>Sculptural Costumes for Stage, Screen &amp; Beyond</p>
   <p className={s.heroDescription}>Handmade statement pieces and full looks for stage, dance, festivals, drag, DJ sets and fashion performances.</p>
   <div className={s.heroActions}><Link href="/shop" className={s.goldButton}>Shop catalog <ArrowUpRight size={17}/></Link><Link href="/shop?piece=Full+Look" className={s.outlineButton}>Explore full looks</Link></div>
  </div>
  <Image src={HERO} alt="Silver sculptural costume with layered shoulders, mirror-finish cups, white bodysuit and open skirt, from the supplied TheFEYA portrait" width={684} height={805} priority unoptimized className={s.heroSubject}/>
  <div className={s.benefits} aria-label="TheFEYA benefits">
   <div><Diamond/><span>Handmade<br/>designs</span></div>
   <div><Shirt/><span>Fit<br/>guidance</span></div>
   <div><Layers/><span>Sculptural<br/>materials</span></div>
   <div><Plane/><span>Worldwide<br/>shipping</span></div>
  </div>
 </section>;
}
function Section({id,eyebrow,title,children,action}:{id:string;eyebrow:string;title:string;children:ReactNode;action?:ReactNode}){
 return <section className={'container-feya '+s.section} data-home-block={id} aria-labelledby={id+'-heading'}>
  <div className={s.sectionHead}><div><p className={s.kicker}>{eyebrow}</p><h2 className="font-tall" id={id+'-heading'}>{title}</h2></div><span className={s.sectionLine} aria-hidden="true"/>{action}</div>
  {children}
 </section>;
}
function Events({byId}:{byId:Catalog}){
 return <Section id="events" eyebrow="Events & Performance" title="Dressed for where you’re going." action={<Link href="/events-performance" className={s.sectionLink}>Explore events <ArrowUpRight size={15}/></Link>}>
  <div className={s.eventGrid}>{HOME_PRESENTATION.eventTiles.map(tile=><article key={tile.code} className={s.eventCard}>
   <Link href={tile.href} aria-label={tile.label} prefetch={false} className={s.eventImage}><Media product={byId.get(tile.productId)} label={tile.label} sizes="(max-width: 700px) 50vw, 35vw"/></Link>
   <div className={s.eventCopy}><p className={s.kicker}>{tile.eyebrow}</p><h3 className="font-tall"><Link href={tile.href}>{tile.label} <ArrowUpRight size={15}/></Link></h3><p>{tile.description}</p>
   {'shortcuts' in tile?<div className={s.shortcuts}>{tile.shortcuts.map(shortcut=><Link className="visual-chip" href={shortcut.href} key={shortcut.label}>{shortcut.label}</Link>)}</div>:null}</div>
  </article>)}</div>
 </Section>;
}
function Moods({byId}:{byId:Catalog}){
 return <Section id="moods" eyebrow="Find your look" title="Start from a mood." action={<Link href="/style" className={s.sectionLink}>Explore styles <ArrowUpRight size={15}/></Link>}>
  <div className={s.moodGrid}>{HOME_PRESENTATION.findTiles.map(tile=><Link className={s.moodCard} key={tile.code} href={tile.href} prefetch={false}><Media product={byId.get(tile.productId)} label={tile.label}/><span className={s.moodCaption}><small>{tile.axis}</small><span className="font-tall">{tile.label}</span><ArrowUpRight size={17}/></span></Link>)}</div>
 </Section>;
}
function Trust(){
 return <section className={'container-feya '+s.trust} aria-label="TheFEYA benefits" data-home-block="trust"><div><span><Scissors size={15}/> Handmade</span><span><Ruler size={15}/> Fit guidance</span><span><Truck size={15}/> Express options</span><span><Globe2 size={15}/> Worldwide</span><span><Sparkles size={15}/> Original designs</span></div></section>;
}
async function ReviewBody(){
 await connection();
 const products=await getProducts();
 if(!products.length)notFound();
 const byId=new Map(products.map(product=>[product.canonical_product_id,product]));
 const selectedIds:readonly string[]=HOME_PRESENTATION.selectedProductIds;
 const curated=selectedIds.map(id=>byId.get(id)).filter((p):p is StorefrontProduct=>Boolean(p));
 const ids=new Set(curated.map(p=>p.canonical_product_id));
 const selected=[...curated,...products.filter(p=>!ids.has(p.canonical_product_id))].slice(0,8);
 const families=homeFamilyTiles(products);
 return <div className={s.scope} data-testid="home-couture-preview">
  <div className={s.stage}>
   <StageAtmosphere/>
   <Hero/>
   <section className={s.familySection} aria-labelledby="home-family-heading" data-home-block="pieces">
    <div className={s.familyHeading}><h2 id="home-family-heading">Shop by product family</h2><span className={s.sectionLine} aria-hidden="true"/><Link className={s.sectionLink} href="/collections">Explore collections <ArrowUpRight size={15}/></Link></div>
    <FamilyRail items={families}/>
   </section>
  </div>
  <section className={'container-feya '+s.selectedSection} aria-labelledby="home-products-heading" data-home-block="selected">
   <div className={s.selectedHead}><div><p className={s.kicker}>Selected pieces</p><h2 id="home-products-heading" className="font-tall">TheFEYA Edit</h2></div><span className={s.sectionLine} aria-hidden="true"/></div>
   <ProductRail count={selected.length}>{selected.map((product,index)=><ProductCard key={product.canonical_product_id} product={product} index={index}/>)}</ProductRail>
  </section>
  <Events byId={byId}/><Moods byId={byId}/><Trust/>
 </div>;
}
export default function HomeDesignReview(){
 if(process.env.VERCEL_ENV!=='preview')notFound();
 return <main className={'visual-commerce-shell relative min-h-screen overflow-hidden '+s.shell}>
  <Suspense fallback={null}><Header/></Suspense>
  <Suspense fallback={<div className="min-h-[80vh]" aria-busy="true"/>}><ReviewBody/></Suspense>
  <Footer/>
 </main>;
}
