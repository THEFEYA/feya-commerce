export const instant = false;

import type {Metadata} from 'next';
import {Suspense,type ReactNode} from 'react';
import {connection} from 'next/server';
import {notFound} from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,Globe2,Ruler,Scissors,Sparkles,Truck} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {ProductCard} from '@/components/ProductCard';
import {HomePieceCarousel} from '@/components/HomePieceCarousel';
import {HOME_PRESENTATION,homePresentationProductIds} from '@/config/homePresentation';
import {readCachedHomePresentationProducts} from '@/lib/homePresentationServer';
import {readClosedReviewPresentation} from '@/lib/searchReviewPresentationServer';
import {isHybridVisualPreviewDeployment} from '@/lib/ownerPreviewPolicy';
import {productTitle} from '@/lib/storefront';
import type {StorefrontProduct} from '@/lib/types';
import styles from './homeDesign.module.css';

export const metadata:Metadata={title:'Homepage design review',robots:{index:false,follow:false},alternates:{canonical:'/'}};

type Variant='atelier'|'stage'|'discovery';
const variants=[{id:'atelier',label:'A · Atelier'},{id:'stage',label:'B · Stage editorial'},{id:'discovery',label:'C · Collection first'}] as const;
const previewPath='/home-design-preview';
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};

// No generated photos, synthetic products, new prices or unapproved search owners.
// Exact same catalog read path, IDs, fallback order, Header/Footer and ProductCard as Home.
async function getPresentationProducts(){
 const ids: readonly string[]=homePresentationProductIds();
 const review=isHybridVisualPreviewDeployment(process.env)?{status:'disabled' as const,release:null}:await readClosedReviewPresentation();
 if(review.status==='blocked')notFound();
 const products=review.status==='review'?review.release.entries.map(entry=>entry.product).filter(product=>ids.includes(product.canonical_product_id)):await readCachedHomePresentationProducts();
 return new Map(products.map(product=>[product.canonical_product_id,product]));
}
type Catalog=Map<string,StorefrontProduct>;
function Media({product,label,secondary=false,priority=false,sizes='(max-width: 700px) 50vw, 25vw',position='50% 28%'}:{product?:StorefrontProduct;label:string;secondary?:boolean;priority?:boolean;sizes?:string;position?:string}){
 const src=(secondary?product?.secondary_image_url:null)||product?.primary_image_url;
 if(!src)return <div className={styles.mediaFallback} aria-hidden="true"/>;
 return <Image src={src} alt={product?.primary_image_alt||label} fill sizes={sizes} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} style={{objectPosition:position}} className={styles.media}/>;
}
function PhotoLink({product,label,href,secondary,priority,position,className='',caption=true}:{product?:StorefrontProduct;label:string;href:string;secondary?:boolean;priority?:boolean;position?:string;className?:string;caption?:boolean}){
 return <Link href={href} prefetch={false} aria-label={label} className={styles.photoLink+' '+className}>
  <Media product={product} label={label} secondary={secondary} priority={priority} position={position} sizes="(max-width: 700px) 55vw, (max-width: 1100px) 35vw, 28vw"/>
  {caption?<span className={styles.photoCaption}>{label}<ArrowUpRight size={14} aria-hidden="true"/></span>:null}
 </Link>;
}
function HeroCopy(){
 return <div className={styles.heroCopy}>
  <p className={styles.kicker}>TheFEYA · Handmade stage &amp; festival wear</p>
  <h1 className="font-tall">Sculpted for<br className={styles.break}/> the spotlight.</h1>
  <p className={styles.intro}>Original handmade pieces and full looks for festival, stage, fashion and performance.</p>
  <div className={styles.ctas}>
   <Link href="/shop" className="visual-primary-cta visual-hero-cta">Shop catalog</Link>
   <Link href="/shop?piece=Full%20Look" className="visual-secondary-cta">Explore full looks</Link>
  </div>
 </div>;
}
function Hero({variant,byId}:{variant:Variant;byId:Catalog}){
 const gold=byId.get(HOME_PRESENTATION.heroProductId);
 const stage=byId.get(HOME_PRESENTATION.eventTiles[1].productId);
 const bodysuit=byId.get(HOME_PRESENTATION.pieceTiles[1].productId);
 const red=byId.get(HOME_PRESENTATION.findTiles[0].productId);
 const man=byId.get(HOME_PRESENTATION.selectedProductIds[3]);
 return <section aria-label="Hero" data-testid="home-design-hero" data-concept={variant} className={'container-feya '+styles.heroOuter}>
  <div className={styles.hero}>
   <HeroCopy/>
   {variant==='atelier'?<div className={styles.atelierArt}>
     <PhotoLink product={gold} label="Shoulder Armor" href="/collections/shoulder-armor" priority position="50% 24%" className={styles.mainPortrait}/>
     <PhotoLink product={stage} label="Stage & Fashion" href="/collections/performance-costumes" position="50% 24%" className={styles.sidePortrait}/>
    </div>:variant==='stage'?<div className={styles.stageArt}>
     <PhotoLink product={bodysuit} label="Bodysuits" href="/collections/bodysuits" priority position="50% 24%" className={styles.stageMain}/>
     <PhotoLink product={red} label="Futuristic" href="/shop?style=Futuristic" position="50% 22%" className={styles.stageRed}/>
     <PhotoLink product={man} label="Men" href="/shop?audience=Men" position="50% 24%" className={styles.stageMen}/>
    </div>:<div className={styles.discoveryArt}>
     <PhotoLink product={stage} label="Stage & Fashion" href="/collections/performance-costumes" priority position="50% 20%" className={styles.discoveryMain}/>
     <div className={styles.quickTiles}>
      {HOME_PRESENTATION.eventTiles.map(tile=><PhotoLink key={tile.code} product={byId.get(tile.productId)} label={tile.label} href={tile.href} secondary={tile.code==='stage'} position={tile.code==='halloween'?'50% 18%':'50% 25%'}/>)}
     </div>
    </div>}
  </div>
 </section>;
}
function Section({eyebrow,title,action,children,id}:{eyebrow:string;title:string;action?:ReactNode;children:ReactNode;id:string}){
 return <section className={styles.section} aria-labelledby={id+'-heading'} data-home-block={id}>
  <div aria-hidden="true" className="visual-section-divider"/>
  <div className={'container-feya '+styles.inner}>
   <div className={styles.sectionHead}>
    <div><p className={styles.kicker}>{eyebrow}</p><h2 id={id+'-heading'} className="font-tall">{title}</h2></div>
    {action}
   </div>
   {children}
  </div>
 </section>;
}
function Pieces({byId}:{byId:Catalog}){
 return <Section id="pieces" eyebrow="Shop by piece" title="Build it piece by piece." action={<Link href="/shop" className="visual-text-link">Shop all <ArrowUpRight size={13}/></Link>}>
  <div className={styles.pieceRail}><HomePieceCarousel items={HOME_PRESENTATION.pieceTiles.map(tile=>{
   const product=byId.get(tile.productId);
   return {code:tile.code,label:tile.label,href:tile.href,imageUrl:product?.primary_image_url||'',imageAlt:product?.primary_image_alt||tile.label};
  })}/></div>
 </Section>;
}
function Events({byId}:{byId:Catalog}){
 return <Section id="events" eyebrow="Events & Performance" title="Dressed for where you’re going." action={<Link href="/events-performance" className="visual-text-link">Explore events <ArrowUpRight size={13}/></Link>}>
  <div className={styles.eventGrid}>
   {HOME_PRESENTATION.eventTiles.map(tile=><article key={tile.code} className={styles.eventCard}>
    <Link href={tile.href} prefetch={false} className={styles.eventPhoto} aria-label={tile.label}>
     <Media product={byId.get(tile.productId)} label={tile.label} position={tile.code==='halloween'?'50% 16%':'50% 30%'}/>
    </Link>
    <div className={styles.eventCopy}>
     <p className={styles.kicker}>{tile.eyebrow}</p>
     <h3 className="font-tall"><Link href={tile.href} prefetch={false}>{tile.label}<ArrowUpRight size={16} aria-hidden="true"/></Link></h3>
     <p className={styles.description}>{tile.description}</p>
     {'shortcuts' in tile?<div className={styles.shortcuts}>{tile.shortcuts.map(shortcut=><Link className="visual-chip" href={shortcut.href} key={shortcut.label} prefetch={false}>{shortcut.label}</Link>)}</div>:null}
    </div>
   </article>)}
  </div>
 </Section>;
}
function Selected({byId}:{byId:Catalog}){
 const curated=HOME_PRESENTATION.selectedProductIds.map(id=>byId.get(id)).filter((p):p is StorefrontProduct=>Boolean(p));
 const ids=new Set(curated.map(p=>p.canonical_product_id));
 const selected=[...curated,...[...byId.values()].filter(p=>!ids.has(p.canonical_product_id))].slice(0,8);
 return selected.length?<Section id="selected" eyebrow="Selected pieces" title="TheFEYA Edit" action={<Link href="/shop" className="visual-text-link">Shop all <ArrowUpRight size={13}/></Link>}>
  <div className={styles.productGrid}>{selected.map((product,index)=><ProductCard key={product.canonical_product_id} product={product} index={index}/>)}</div>
 </Section>:null;
}
function Moods({byId}:{byId:Catalog}){
 return <Section id="moods" eyebrow="Find your look" title="Start from a mood." action={<Link href="/style" className="visual-text-link">Explore styles <ArrowUpRight size={13}/></Link>}>
  <div className={styles.moodGrid}>{HOME_PRESENTATION.findTiles.map(tile=><Link className={styles.moodCard} key={tile.code} href={tile.href} prefetch={false}>
   <Media product={byId.get(tile.productId)} label={tile.label} position="50% 26%"/>
   <span className={styles.moodCaption}><span className="visual-axis-pill">{tile.axis}</span><span className="font-tall">{tile.label}</span><ArrowUpRight size={15}/></span>
  </Link>)}</div>
 </Section>;
}
function Trust(){
 return <section className={'container-feya '+styles.trust} aria-label="TheFEYA benefits" data-home-block="trust">
  <div><span><Scissors size={15}/> Handmade</span><span><Ruler size={15}/> Fit guidance</span><span><Truck size={15}/> Express options</span><span><Globe2 size={15}/> Worldwide</span><span><Sparkles size={15}/> Original designs</span></div>
 </section>;
}
async function ReviewBody({searchParams}:Props){
 await connection();
 const p=await searchParams;
 const variant:Variant=p.variant==='stage'?'stage':p.variant==='discovery'?'discovery':'atelier';
 const byId=await getPresentationProducts();
 if(!byId.size)notFound();
 return <div className={styles.scope} data-home-concept={variant}>
  <nav className={'container-feya '+styles.switcher} aria-label="Homepage design concepts">
   <span>Design review</span><div>{variants.map(v=><Link key={v.id} href={previewPath+'?variant='+v.id} aria-current={v.id===variant?'page':undefined} prefetch={false}>{v.label}</Link>)}</div><Link href="/" prefetch={false} className={styles.original}>Original home ↗</Link>
  </nav>
  <Hero variant={variant} byId={byId}/>
  <Pieces byId={byId}/>
  <Events byId={byId}/>
  <Selected byId={byId}/>
  <Moods byId={byId}/>
  <Trust/>
 </div>;
}
export default function HomeDesignReview(props:Props){
 if(process.env.VERCEL_ENV!=='preview')notFound();
 return <main className="visual-commerce-shell relative min-h-screen overflow-hidden">
  <Suspense fallback={null}><Header/></Suspense>
  <Suspense fallback={<div className="min-h-[80vh]" aria-busy="true"/>}><ReviewBody {...props}/></Suspense>
  <Footer/>
 </main>;
}
