'use client';

import Link from 'next/link';
import Image from 'next/image';
import {EditorialPicture,EditorialPicturePreload} from './EditorialPicture';
import {ArrowUpRight,ChevronDown} from 'lucide-react';
import styles from './ShoulderArmorHeroPreview.module.css';

type Tile={key:string;href:string;filter:string;label:string;imageUrl:string;imageAlt:string;objectPosition:string};
type Chip={label:string;href:string};
const ASSETS='/editorial/shoulder-hero-preview/';
const portrait={src:ASSETS+'hero-gold-smile-v1.webp',mobileMaxWidth:899,mobileSizes:'(max-width: 480px) 62vw, 57vw'};

export function ShoulderArmorPortraitPreload(){
  return <EditorialPicturePreload {...portrait}/>;
}
const ART=[
  {id:'silver',match:/silver/i,title:'Silver and\nFuturistic Pauldrons',sub:'SCI-FI ARMOR'},
  {id:'men',match:/\bmen\b/i,title:'Shoulder Armor\nfor Men',sub:'STAGE & PERFORMANCE'},
  {id:'gold',match:/gold/i,title:'Gold Warrior\nShoulders',sub:'WARRIOR & GODDESS'},
  {id:'full',match:/full outfit/i,title:'Shoulders as\nPart of a Full Outfit',sub:'COMPLETE LOOKS'},
] as const;
const SLANT_LEFT='M .13 .005 H .956 Q .997 .005 .986 .085 L .892 .918 Q .882 .995 .842 .995 H .043 Q .003 .995 .013 .915 L .107 .082 Q .116 .005 .13 .005 Z';
const SLANT_RIGHT='M .13 .005 H .955 Q .997 .005 .997 .09 V .91 Q .997 .995 .955 .995 H .042 Q .003 .995 .013 .915 L .107 .082 Q .116 .005 .13 .005 Z';

// Static editorial portrait, independent of the four interactive look links.
// All catalog navigation and product data are supplied by the existing collection route.
export function ShoulderArmorHeroPreview({eyebrow,title,intro,tiles,chips}:{eyebrow:string;title:string;intro:string;tiles:Tile[];chips:Chip[]}){
  const ordered=ART.flatMap(art=>{const tile=tiles.find(t=>art.match.test(t.label));return tile?[{...art,tile}]:[]});
  const orderedTiles=ordered.length===4&&new Set(ordered.map(t=>t.tile.key)).size===4?ordered:[];
  // Match the approved compact banner without deleting the governed collection copy.
  const split=intro.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
  const lead=split?.[1]||intro;
  const rest=split?.[2]||'';
  return <section className={styles.wrap} aria-label="Shoulder Armor editorial">
    <div className={styles.hero}>
      <svg className={styles.clipDefs} aria-hidden="true"><defs>
        <clipPath id="feya-shoulder-slant-left" clipPathUnits="objectBoundingBox"><path d={SLANT_LEFT}/></clipPath>
        <clipPath id="feya-shoulder-slant-right" clipPathUnits="objectBoundingBox"><path d={SLANT_RIGHT}/></clipPath>
      </defs></svg>
      <svg className={styles.backdrop} viewBox="0 0 1672 440" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="feya-arc-stroke" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#b77a38" stopOpacity=".15"/><stop offset=".40" stopColor="#f3aa55" stopOpacity=".65"/><stop offset=".83" stopColor="#fff0c5"/><stop offset="1" stopColor="#ba793c" stopOpacity=".15"/></linearGradient>
          <filter id="feya-arc-glow" x="-60%" y="-50%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
          <linearGradient id="feya-bottom-glow"><stop stopColor="#ae6b30" stopOpacity="0"/><stop offset=".27" stopColor="#ffc777" stopOpacity=".8"/><stop offset=".50" stopColor="#d29650" stopOpacity=".25"/><stop offset="1" stopColor="#ae6b30" stopOpacity="0"/></linearGradient>
        </defs>
        <path d="M376 441 C355 280 408 91 580 -5" fill="none" stroke="#ec9e4b" strokeWidth="15" opacity=".55" filter="url(#feya-arc-glow)"/>
        <path d="M376 441 C355 280 408 91 580 -5" fill="none" stroke="url(#feya-arc-stroke)" strokeWidth="2.3"/>
        <path d="M0 439 H1672" stroke="url(#feya-bottom-glow)" strokeWidth="3"/>
      </svg>
      <div className={styles.copy}>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h1>{title}</h1>
        <p className={styles.intro}>{lead}</p>
        <a className={styles.cta} href="#catalog" onClick={e=>{const catalog=document.getElementById('catalog');if(!catalog)return;e.preventDefault();catalog.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});window.history.replaceState(window.history.state,'',location.pathname+location.search+'#catalog')}}>Explore the collection <ArrowUpRight size={15} aria-hidden="true"/></a>
        <nav className={styles.chips} aria-label="Collection themes">{chips.map(c=><Link key={c.label} href={c.href} prefetch={false}>{c.label}</Link>)}</nav>
      </div>
      <nav className={styles.tiles} aria-label="Shop by look" data-testid="collection-edit-tiles">
        {orderedTiles.length?orderedTiles.map(({id,title:label,sub,tile})=>{
          const right=id==='men'||id==='full';
          return <Link className={`${styles.tile} ${styles[id]}`} key={tile.key} href={tile.href} data-edit-filter={tile.filter} prefetch={false} aria-label={tile.label}>
            <div className={styles.tileSurface}>
              <div className={styles.pictures}>
                <EditorialPicture className={styles.baseImage} src={ASSETS+id+(id==='men'?'-hover-v2.webp':(id==='silver'||id==='full')?'-default-v3.webp':'-default-v2.webp')} alt={tile.label} width={1000} height={450} mobileMaxWidth={899} mobileSizes="65vw"/>
                <EditorialPicture className={styles.hoverImage} src={ASSETS+id+(id==='men'?'-default-v2.webp':id==='full'?'-hover-v3.webp':'-hover-v2.webp')} alt="" width={1000} height={450} mobileMaxWidth={899} mobileSizes="65vw" fetchPriority="low"/>
              </div>
              <div className={styles.tileText}><span>{label}</span><small>{sub}</small><ArrowUpRight size={17} aria-hidden="true"/></div>
            </div>
            <svg className={styles.frame} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={right?SLANT_RIGHT:SLANT_LEFT} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg>
          </Link>;
        }):tiles.map((tile,index)=><Link className={`${styles.tile} ${styles[ART[index]?.id||'full']}`} key={tile.key} href={tile.href} data-edit-filter={tile.filter} prefetch={false}><div className={styles.tileSurface}><Image src={tile.imageUrl} alt={tile.imageAlt} fill sizes="30vw" style={{objectFit:'cover',objectPosition:tile.objectPosition}}/><div className={styles.tileText}><span>{tile.label}</span><ArrowUpRight size={17} aria-hidden="true"/></div></div></Link>)}
      </nav>
      <div className={styles.figure} aria-hidden="true">
        <EditorialPicture {...portrait} className={styles.portrait} alt="" fill fetchPriority="high"/>
      </div>
    </div>
    {rest?<details className={styles.more} data-testid="shoulder-collection-description"><summary><span>More about this collection</span><ChevronDown size={13} strokeWidth={1.6} aria-hidden="true"/></summary><div>{rest}</div></details>:null}
  </section>;
}
