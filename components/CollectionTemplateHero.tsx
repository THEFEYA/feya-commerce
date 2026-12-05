'use client';

import Link from 'next/link';
import Image from 'next/image';
import {CollectionPortrait} from './CollectionPortrait';
import {ArrowUpRight,ChevronDown} from 'lucide-react';
import type {PortraitStyle} from '@/config/collectionEditorialArt';
import styles from './CollectionTemplateHero.module.css';

/**
 * Owner canon 2026-12-02: every collection uses the approved Shoulder Armor
 * editorial composition (slanted 2x2 look tiles with a glowing frame, image swap
 * on hover, portrait between copy and tiles, quiet "More about" disclosure).
 * Shoulder Armor itself keeps its locked component and artwork; this is the
 * shared template for the other collections. Until editorial art exists, the
 * tiles and portrait use the collection's own product photos.
 */
export type EditorialHeroTile={
  key:string;href:string;filter:string;label:string;sub:string;
  imageUrl:string;imageAlt:string;objectPosition:string;
  hoverImageUrl?:string|null;
  hoverCrop?:{objectPosition:string;zoom?:number};
  zoom?:number;
  // Wide tiles: two photos split by a diagonal seam instead of one stretched shot.
  split?:EditorialImage[]|null;
};
export type EditorialImage={imageUrl:string;objectPosition:string;zoom?:number;alt?:string};
export type EditorialChip={label:string;href:string|null};
export type EditorialPortrait=PortraitStyle & {imageUrl:string;imageAlt:string;objectPosition?:string;zoom?:number};

// Crop-in from the focal point (art direction), separate from the hover scale.
function zoomStyle(zoom:number|undefined,position:string){
  return zoom&&zoom!==1?{transform:`scale(${zoom})`,transformOrigin:position}:undefined;
}

const SLANT_LEFT='M .13 .005 H .956 Q .997 .005 .986 .085 L .892 .918 Q .882 .995 .842 .995 H .043 Q .003 .995 .013 .915 L .107 .082 Q .116 .005 .13 .005 Z';
const SLANT_RIGHT='M .13 .005 H .955 Q .997 .005 .997 .09 V .91 Q .997 .995 .955 .995 H .042 Q .003 .995 .013 .915 L .107 .082 Q .116 .005 .13 .005 Z';
// A wide tile spans two slots: same slant angle, so half the relative offset.
const SLANT_WIDE='M .065 .005 H .978 Q .998 .005 .998 .09 V .91 Q .998 .995 .978 .995 H .021 Q .002 .995 .007 .915 L .054 .082 Q .058 .005 .065 .005 Z';

type Slot={cls:string;path:'left'|'right'|'wide'};
// 4 tiles: the approved 2x2. 3 tiles: two on top, one wide below.
// 2 tiles: two wide rows by default, or one row when the collection requests it.
function slots(count:number,compactPair:boolean):Slot[]{
  if(compactPair)return [{cls:'s0',path:'left'},{cls:'s1',path:'right'}];
  if(count>=4)return [{cls:'s0',path:'left'},{cls:'s1',path:'right'},{cls:'s2',path:'left'},{cls:'s3',path:'right'}];
  if(count===3)return [{cls:'s0',path:'left'},{cls:'s1',path:'right'},{cls:'wideBottom',path:'wide'}];
  return [{cls:'wideTop',path:'wide'},{cls:'wideBottom',path:'wide'}];
}

// Titles keep the approved two-line display size; long words shrink to fit the column.
function titleFit(title:string){
  const words=title.trim().split(/\s+/);
  let best=title.length;
  for(let i=1;i<words.length;i++)best=Math.min(best,Math.max(words.slice(0,i).join(' ').length,words.slice(i).join(' ').length));
  if(words.length===1)best=title.length;
  return Math.max(.7,Math.min(1,9/best));
}

export function CollectionTemplateHero({eyebrow,title,intro,tiles,chips,portrait,portraitKind,pairLayout,showCatalogLink=true}:{eyebrow:string;title:string;intro:string;tiles:EditorialHeroTile[];chips:EditorialChip[];portrait:EditorialPortrait|null;portraitKind?:'carnival'|'raveTops';pairLayout?:'centered'|'compact'|'festivalPortrait';showCatalogLink?:boolean}){
  const shown=tiles.slice(0,4);
  const paired=Boolean(pairLayout)&&shown.length===2;
  const layout=slots(shown.length,paired);
  const portraitPanelSizes=paired&&pairLayout==='centered'
    ? '(max-width: 899px) 50vw, (max-width: 1920px) 28vw, 538px'
    : undefined;
  const split=intro.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
  const lead=split?.[1]||intro;
  // A long first sentence is shown in three lines; the disclosure then carries
  // the full governed intro so no copy is dropped from the page.
  const longLead=lead.length>165;
  const rest=longLead?intro:split?.[2]||'';
  const fit=titleFit(title);
  return <section className={styles.wrap} aria-label={`${title} editorial`} data-testid="collection-template-hero">
    <div className={styles.hero} data-long-lead={longLead?'true':undefined} data-pair-layout={paired?pairLayout:undefined}>
      <svg className={styles.clipDefs} aria-hidden="true"><defs>
        <clipPath id="feya-ed-slant-left" clipPathUnits="objectBoundingBox"><path d={SLANT_LEFT}/></clipPath>
        <clipPath id="feya-ed-slant-right" clipPathUnits="objectBoundingBox"><path d={SLANT_RIGHT}/></clipPath>
        <clipPath id="feya-ed-slant-wide" clipPathUnits="objectBoundingBox"><path d={SLANT_WIDE}/></clipPath>
      </defs></svg>
      <svg className={styles.backdrop} viewBox="0 0 1672 440" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="feya-ed-arc-stroke" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#b77a38" stopOpacity=".15"/><stop offset=".40" stopColor="#f3aa55" stopOpacity=".65"/><stop offset=".83" stopColor="#fff0c5"/><stop offset="1" stopColor="#ba793c" stopOpacity=".15"/></linearGradient>
          <filter id="feya-ed-arc-glow" x="-60%" y="-50%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
          <linearGradient id="feya-ed-bottom-glow"><stop stopColor="#ae6b30" stopOpacity="0"/><stop offset=".27" stopColor="#ffc777" stopOpacity=".8"/><stop offset=".50" stopColor="#d29650" stopOpacity=".25"/><stop offset="1" stopColor="#ae6b30" stopOpacity="0"/></linearGradient>
        </defs>
        <path d="M376 441 C355 280 408 91 580 -5" fill="none" stroke="#ec9e4b" strokeWidth="15" opacity=".55" filter="url(#feya-ed-arc-glow)"/>
        <path d="M376 441 C355 280 408 91 580 -5" fill="none" stroke="url(#feya-ed-arc-stroke)" strokeWidth="2.3"/>
        <path d="M0 439 H1672" stroke="url(#feya-ed-bottom-glow)" strokeWidth="3"/>
      </svg>
      <div className={styles.copy}>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h1 style={{['--fit' as string]:fit}}>{title}</h1>
        <p className={styles.intro}>{lead}</p>
        {showCatalogLink&&<a className={styles.cta} href="#catalog" onClick={e=>{const catalog=document.getElementById('catalog');if(!catalog)return;e.preventDefault();catalog.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});window.history.replaceState(window.history.state,'',location.pathname+location.search+'#catalog')}}>Explore the collection <ArrowUpRight size={15} aria-hidden="true"/></a>}
        {chips.length?<nav className={styles.chips} aria-label="Collection themes">{chips.map(c=>c.href?<Link key={c.label} href={c.href} prefetch={false}>{c.label}</Link>:<span key={c.label}>{c.label}</span>)}</nav>:null}
      </div>
      <nav className={`${styles.tiles} ${styles['count'+Math.min(shown.length,4)]||''}${paired?' '+styles.compactPair:''}`} aria-label="Shop by look" data-testid="collection-edit-tiles">
        {shown.map((tile,index)=>{
          const slot=layout[index]||layout[layout.length-1];
          const standardSizes=slot.path==='wide'?'(max-width: 899px) 50vw, 26vw':'(max-width: 899px) 30vw, 18vw';
          const imageSizes=portraitPanelSizes??(tile.zoom&&tile.zoom>1?'(max-width: 899px) 60vw, 30vw':standardSizes);
          const hoverSizes=portraitPanelSizes??(tile.hoverCrop?.zoom&&tile.hoverCrop.zoom>=1.5?'(max-width: 899px) 60vw, 32vw':standardSizes);
          return <Link className={`${styles.tile} ${styles[slot.cls]}`} data-slant={slot.path} key={tile.key} href={tile.href} data-edit-filter={tile.filter} prefetch={false} aria-label={tile.label}>
            <div className={styles.tileSurface}>
              <div className={styles.pictures}>
                {slot.path==='wide'&&tile.split&&tile.split.length>=2?<div className={`${styles.photo} ${styles.splitPhoto}`}>
                  {tile.split.slice(0,2).map((image,paneIndex)=><div key={image.imageUrl} className={`${styles.pane} ${paneIndex?styles.paneRight:styles.paneLeft}`}>
                    <div className={styles.zoomBox} style={zoomStyle(image.zoom,image.objectPosition)}><Image className={styles.baseImage} src={image.imageUrl} alt={paneIndex?'':tile.imageAlt} fill sizes="(max-width: 899px) 40vw, 18vw" style={{objectFit:'cover',objectPosition:image.objectPosition}} priority={index<2&&!portraitKind}/></div>
                  </div>)}
                  <svg className={styles.seam} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="55" y1="0" x2="45" y2="100" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg>
                </div>:<div className={styles.photo}>
                  <div className={styles.zoomBox} style={zoomStyle(tile.zoom,tile.objectPosition)}>
                    <Image className={styles.baseImage} src={tile.imageUrl} alt={tile.imageAlt} fill sizes={imageSizes} style={{objectFit:'cover',objectPosition:tile.objectPosition}} priority={index<2&&!portraitKind}/>
                  </div>
                  {tile.hoverImageUrl?<Image className={styles.hoverImage} data-portrait-alternate={portraitKind?'':undefined} src={tile.hoverImageUrl} alt="" fill sizes={hoverSizes} style={{objectFit:'cover',objectPosition:tile.hoverCrop?.objectPosition??tile.objectPosition,scale:tile.hoverCrop?.zoom,transformOrigin:tile.hoverCrop?.zoom?tile.hoverCrop.objectPosition:undefined}} loading="lazy"/>:null}
                </div>}
              </div>
              <div className={styles.tileText}><span>{tile.label}</span>{tile.sub?<small>{tile.sub}</small>:null}<ArrowUpRight size={17} aria-hidden="true"/></div>
            </div>
            <svg className={styles.frame} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={slot.path==='wide'?SLANT_WIDE:slot.path==='right'?SLANT_RIGHT:SLANT_LEFT} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg>
          </Link>;
        })}
      </nav>
      {portrait?<div className={`${styles.figure} ${portrait.cutout?styles.cutout:styles.photoFigure}`} data-backlight={portrait.backlight} aria-hidden="true">
        <div className={styles.zoomBox} data-mobile-frame={portraitKind==='raveTops'?'':undefined} style={zoomStyle(portrait.zoom,portrait.objectPosition||'50% 18%')}>
          {portraitKind?<CollectionPortrait kind={portraitKind} className={styles.portrait} style={{objectPosition:portrait.objectPosition||'50% 18%'}}/>:
            <Image src={portrait.imageUrl} className={styles.portrait} alt="" fill sizes={pairLayout==='festivalPortrait'?'(max-width: 899px) 71vw, 41vw':portrait.zoom&&portrait.zoom>1?'(max-width: 899px) 90vw, 40vw':'(max-width: 899px) 58vw, 27vw'} priority style={{objectPosition:portrait.objectPosition||'50% 18%'}}/>}
        </div>
      </div>:null}
    </div>
    {rest?<details className={styles.more} data-testid="collection-template-description"><summary><span>More about this collection</span><ChevronDown size={13} strokeWidth={1.6} aria-hidden="true"/></summary><div>{rest}</div></details>:null}
  </section>;
}
