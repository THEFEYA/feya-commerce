export const instant = false;

import type {Metadata} from 'next';
import {Suspense,type ReactNode} from 'react';
import type React from 'react';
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
import {ProductRail} from './CoutureRails';
import {CollectionArc} from './CollectionArc';
import {homeFamilyTiles,type FamilyTile} from './families';
import {HOME_COLLECTION_START,homeCollectionTiles} from './collections';
import s from './homeDesign.module.css';

export const metadata:Metadata={title:'Homepage couture design review',robots:{index:false,follow:false},alternates:{canonical:'/'}};
const HERO='/editorial/home-couture/home-hero-editorial-v3.webp';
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
 // Vector light layers that recreate the reference stage: warm umber glow behind the figure,
 // a thin champagne halo arc and two glossy satin ribbons sweeping in from both sides.
 // The costume stays the brightest thing on the page.
 return <svg className={s.atmosphere} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <defs>
   <radialGradient id="cGlow" cx=".63" cy=".33" r=".52"><stop stopColor="#755a44" stopOpacity=".82"/><stop offset=".38" stopColor="#392d26" stopOpacity=".75"/><stop offset=".74" stopColor="#121012" stopOpacity=".32"/><stop offset="1" stopColor="#100d0f" stopOpacity="0"/></radialGradient>
   <linearGradient id="cHalo" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#c99a5e" stopOpacity="0"/><stop offset=".27" stopColor="#d6a86a" stopOpacity=".7"/><stop offset=".47" stopColor="#ffe4b2" stopOpacity="1"/><stop offset=".65" stopColor="#cfa779" stopOpacity=".55"/><stop offset=".85" stopColor="#d9b07a" stopOpacity=".25"/><stop offset="1" stopColor="#a8835a" stopOpacity="0"/></linearGradient>
   <linearGradient id="cRibbonL" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#14100f" stopOpacity="0"/><stop offset=".42" stopColor="#5d4b3e" stopOpacity=".75"/><stop offset=".55" stopColor="#c9a983" stopOpacity=".7"/><stop offset=".62" stopColor="#6a5546" stopOpacity=".7"/><stop offset="1" stopColor="#14100f" stopOpacity="0"/></linearGradient>
   <linearGradient id="cRibbonFadeL" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff"/><stop offset=".62" stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
   <linearGradient id="cRibbonFadeR" x1="1" y1="0" x2="0" y2="0"><stop stopColor="#fff"/><stop offset=".55" stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
   <linearGradient id="cEdge" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#f0d3a4" stopOpacity="0"/><stop offset=".35" stopColor="#f6dfb7" stopOpacity=".85"/><stop offset=".7" stopColor="#d8b27c" stopOpacity=".5"/><stop offset="1" stopColor="#d8b27c" stopOpacity="0"/></linearGradient>
   <mask id="cMaskL"><rect width="1600" height="900" fill="url(#cRibbonFadeL)"/></mask>
   <mask id="cMaskR"><rect width="1600" height="900" fill="url(#cRibbonFadeR)"/></mask>
   <filter id="cSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
   <filter id="cBloom" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>
  </defs>
  <rect width="1600" height="900" fill="url(#cGlow)"/>
  <g transform="rotate(-12 1030 352)">
   <ellipse cx="1030" cy="352" rx="350" ry="222" fill="none" stroke="#e2b77c" strokeOpacity=".2" strokeWidth="14" filter="url(#cSoft)"/>
   <ellipse cx="1030" cy="352" rx="350" ry="222" fill="none" stroke="url(#cHalo)" strokeWidth="2"/>
  </g>
  <g mask="url(#cMaskL)">
   <path d="M-60 540 C210 600 365 590 590 506 C780 427 874 478 1000 510 L1000 575 C860 615 760 568 615 570 C352 658 160 644 -60 608Z" fill="url(#cRibbonL)"/>
   <path d="M-60 540 C210 600 365 590 590 506 C780 427 874 478 1000 510" fill="none" stroke="url(#cEdge)" strokeWidth="2.4" filter="url(#cBloom)"/>
   <path d="M-60 540 C210 600 365 590 590 506 C780 427 874 478 1000 510" fill="none" stroke="url(#cEdge)" strokeWidth="1"/>
  </g>
  <g mask="url(#cMaskR)">
   <path d="M1660 174 C1515 248 1505 394 1320 490 C1130 587 995 551 900 540 L900 600 C1060 631 1220 624 1380 540 C1515 471 1580 353 1660 300Z" fill="url(#cRibbonL)" opacity=".9"/>
   <path d="M1660 174 C1515 248 1505 394 1320 490 C1130 587 995 551 900 540" fill="none" stroke="url(#cEdge)" strokeWidth="2.2" filter="url(#cBloom)"/>
   <path d="M1660 174 C1515 248 1505 394 1320 490 C1130 587 995 551 900 540" fill="none" stroke="url(#cEdge)" strokeWidth=".9"/>
  </g>
  <path d="M1640 120 C1480 170 1370 250 1250 300" fill="none" stroke="#c9a57a" strokeOpacity=".16" strokeWidth="22" filter="url(#cSoft)"/>
 </svg>;
}
function Sparkle(){
 return <svg className={s.sparkle} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 0 C12.6 7.6 16.4 11.4 24 12 C16.4 12.6 12.6 16.4 12 24 C11.4 16.4 7.6 12.6 0 12 C7.6 11.4 11.4 7.6 12 0Z" fill="currentColor"/></svg>;
}
function Hero(){
 return <section className={s.hero} aria-label="Hero" data-testid="home-couture-hero">
  <div className={s.heroCopy}>
   <p className={s.brandKicker}>THEFEYA</p>
   <h1><span>COUTURE FOR<Sparkle/></span><span>PERFORMANCE ERA</span></h1>
   <p className={s.heroSub}>Sculptural Costumes for Stage, Screen &amp; Beyond</p>
   <p className={s.heroDescription}>Handmade statement pieces and full looks for stage, dance, festivals, drag, DJ sets and fashion performances.</p>
   <div className={s.heroActions}><Link href="/shop" className={s.goldButton}>Shop catalog <ArrowUpRight size={17}/></Link><Link href="/shop?piece=Full+Look" className={s.outlineButton}>Explore full looks</Link></div>
  </div>
  <div className={s.heroPortrait} data-testid="home-editorial-portrait">
   <Image src={HERO} alt="Silver sculptural costume with layered shoulders, mirror-finish cups, white bodysuit and open skirt — AI-assisted TheFEYA editorial illustration" width={950} height={1196} priority unoptimized className={s.heroSubject}/>
  </div>
  <div className={s.benefits} aria-label="TheFEYA benefits">
   <div><Diamond/><span>Handmade<br/>designs</span></div>
   <div><Shirt/><span>Fit<br/>guidance</span></div>
   <div><Layers/><span>Sculptural<br/>materials</span></div>
   <div><Plane/><span>Worldwide<br/>shipping</span></div>
  </div>
 </section>;
}
function FamilyStrip({items}:{items:FamilyTile[]}){
 if(!items.length)return null;
 return <section className={'container-feya '+s.familyStripSection} aria-labelledby="home-family-heading" data-home-block="pieces">
  <div className={s.selectedHead}><div><p className={s.kicker}>Shop by piece</p><h2 id="home-family-heading" className="font-tall">Product families</h2></div><span className={s.sectionLine} aria-hidden="true"/><Link className={s.sectionLink} href="/shop">View full catalog <ArrowUpRight size={15}/></Link></div>
  <div className={s.familyStrip} role="list" data-testid="home-family-strip">{items.map(item=><Link key={item.id} role="listitem" href={item.href} prefetch={false} className={s.stripTile} data-family={item.id} data-count={item.count} style={{'--tone':item.tone} as React.CSSProperties} aria-label={item.label+', '+item.count+' pieces'}>
   <span className={s.stripFrame}><span className={s.stripMedia}><Image src={item.imageUrl} alt="" fill sizes="(max-width: 700px) 42vw, 16vw" style={{objectPosition:item.position}} className={s.stripPhoto}/></span></span>
   <span className={s.stripLabel}><span>{item.label}</span><small>{item.count} pieces</small></span>
  </Link>)}</div>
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
 const collections=homeCollectionTiles(byId);
 return <div className={s.scope} data-testid="home-couture-preview">
  <div className={s.stage}>
   <StageAtmosphere/>
   <Hero/>
   <section className={s.collectionSection} aria-labelledby="home-collection-heading" data-home-block="collections">
    <div className={s.collectionHeading}><h2 id="home-collection-heading">Shop by collection</h2><span className={s.sectionLine} aria-hidden="true"/><Link className={s.sectionLink} href="/collections">Explore collections <ArrowUpRight size={15}/></Link></div>
    <CollectionArc items={collections} startId={HOME_COLLECTION_START}/>
   </section>
  </div>
  <FamilyStrip items={families}/>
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
