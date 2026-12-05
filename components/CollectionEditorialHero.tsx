'use client';

import Link from 'next/link';
import Image from 'next/image';
import {CollectionPortrait} from './CollectionPortrait';
import {collectionPortraitSources} from '@/config/collectionPortraitSources';
import type {CSSProperties} from 'react';
import {ArrowUpRight,ChevronDown} from 'lucide-react';
import styles from './ShoulderArmorHeroPreview.module.css';

import type {EditorialHeroTile} from '@/lib/collectionEditorialCanon';
import photoStyles from './CollectionEditorialCanon.module.css';
type Tile=EditorialHeroTile;
type Chip={label:string;href:string};
const SLOTS=['silver','men','gold','full'] as const;
const SLANT_LEFT='M .13 .005 H .956 Q .997 .005 .986 .085 L .892 .918 Q .882 .995 .842 .995 H .043 Q .003 .995 .013 .915 L .107 .082 Q .116 .005 .13 .005 Z';
const SLANT_RIGHT='M .13 .005 H .955 Q .997 .005 .997 .09 V .91 Q .997 .995 .955 .995 H .042 Q .003 .995 .013 .915 L .107 .082 Q .116 .005 .13 .005 Z';

// Static editorial portrait, independent of the four interactive look links.
// All catalog navigation and product data are supplied by the existing collection route.
export function CollectionEditorialHero({eyebrow,title,intro,tiles,chips,heroPhoto,replacePhotoOnHover=false}:{eyebrow:string;title:string;intro:string;tiles:Tile[];chips:Chip[];heroPhoto:{src:string;alt:string;theme?:'neon-blue'};replacePhotoOnHover?:boolean}){
  // Preserve the complete governed copy; long introductory clauses are disclosed.
  const neon=heroPhoto.theme==='neon-blue';
  const cyberpunkPortrait=neon&&heroPhoto.src===collectionPortraitSources.cyberpunk;
  const stageTitle=title==='Stage & Performance Costumes';
  const colon=intro.indexOf(': ');
  const sentence=intro.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
  const lead=colon>55&&colon<130?intro.slice(0,colon)+':':sentence?.[1]||intro;
  const rest=colon>55&&colon<130?intro.slice(colon+2):sentence?.[2]||'';
  return <section className={styles.wrap} aria-label={title+" editorial"}>
    <div className={`${styles.hero}${neon?' '+photoStyles.neonHero:''}`}>
      <svg className={styles.clipDefs} aria-hidden="true"><defs>
        <clipPath id="feya-shoulder-slant-left" clipPathUnits="objectBoundingBox"><path d={SLANT_LEFT}/></clipPath>
        <clipPath id="feya-shoulder-slant-right" clipPathUnits="objectBoundingBox"><path d={SLANT_RIGHT}/></clipPath>
      </defs></svg>
      <svg className={styles.backdrop} viewBox="0 0 1672 440" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="feya-arc-stroke" x1="0" y1="1" x2="1" y2="0"><stop stopColor={neon?'#0d79c4':'#b77a38'} stopOpacity=".15"/><stop offset=".40" stopColor={neon?'#25b7ff':'#f3aa55'} stopOpacity=".65"/><stop offset=".83" stopColor={neon?'#d8f8ff':'#fff0c5'}/><stop offset="1" stopColor={neon?'#146be0':'#ba793c'} stopOpacity=".15"/></linearGradient>
          <filter id="feya-arc-glow" x="-60%" y="-50%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
          <linearGradient id="feya-bottom-glow"><stop stopColor={neon?'#114d94':'#ae6b30'} stopOpacity="0"/><stop offset=".27" stopColor={neon?'#35c9ff':'#ffc777'} stopOpacity=".8"/><stop offset=".50" stopColor={neon?'#3478f7':'#d29650'} stopOpacity=".25"/><stop offset="1" stopColor={neon?'#114d94':'#ae6b30'} stopOpacity="0"/></linearGradient>
        </defs>
        <path d="M376 441 C355 280 408 91 580 -5" fill="none" stroke={neon?'#169bff':'#ec9e4b'} strokeWidth="15" opacity=".55" filter="url(#feya-arc-glow)"/>
        <path d="M376 441 C355 280 408 91 580 -5" fill="none" stroke="url(#feya-arc-stroke)" strokeWidth="2.3"/>
        <path d="M0 439 H1672" stroke="url(#feya-bottom-glow)" strokeWidth="3"/>
      </svg>
      <div className={`${styles.copy} ${photoStyles.copy}${stageTitle?' '+photoStyles.stageCopy:''}`}>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h1>{title}</h1>
        <p className={styles.intro}>{lead}</p>
        <a className={styles.cta} href="#catalog" onClick={e=>{const catalog=document.getElementById('catalog');if(!catalog)return;e.preventDefault();catalog.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});window.history.replaceState(window.history.state,'',location.pathname+location.search+'#catalog')}}>Explore the collection <ArrowUpRight size={15} aria-hidden="true"/></a>
        <nav className={styles.chips} aria-label="Collection themes">{chips.map(c=><Link key={c.label} href={c.href} prefetch={false}>{c.label}</Link>)}</nav>
      </div>
      <nav className={styles.tiles} aria-label="Shop by look" data-testid="collection-edit-tiles">
        {tiles.slice(0,4).map((tile,index)=>{
          const id=SLOTS[index];
          const right=index===1||index===3;
          return <Link className={`${styles.tile} ${styles[id]}`} key={tile.key} href={tile.href} data-edit-filter={tile.filter} prefetch={false} aria-label={tile.label}>
            <div className={styles.tileSurface}>
              <div className={`${styles.pictures} ${photoStyles.tilePhoto}${neon&&tile.key==='edit-silver-and-chrome-cyber-armor'?' '+photoStyles.silverArmorPair:''}`}>
                <Image className={styles.baseImage} src={tile.photo.src} alt={tile.photo.alt||tile.label} fill sizes="(max-width: 899px) 32vw, 19vw" style={tile.photo.position?{'--editorial-tile-position':tile.photo.position} as CSSProperties:undefined}/>
                {tile.photo.hover?<Image key={tile.photo.hover} className={styles.hoverImage} data-portrait-alternate={cyberpunkPortrait?'':undefined} src={tile.photo.hover} alt="" fill sizes="(max-width: 899px) 32vw, 19vw" loading="lazy"
                  onLoad={replacePhotoOnHover ? ({currentTarget: image}) => image.toggleAttribute('data-hover-ready', image.naturalWidth > 0) : undefined}
                  onError={replacePhotoOnHover ? ({currentTarget: image}) => image.removeAttribute('data-hover-ready') : undefined}
                  style={tile.photo.hoverPosition?{'--editorial-tile-position':tile.photo.hoverPosition} as CSSProperties:undefined}/>:null}
              </div>
              <div className={styles.tileText}><span>{tile.title}</span><small>{tile.subtitle}</small><ArrowUpRight size={17} aria-hidden="true"/></div>
            </div>
            <svg className={styles.frame} viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={right?SLANT_RIGHT:SLANT_LEFT} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg>
          </Link>;
        })}
      </nav>
      <div className={`${styles.figure} ${photoStyles.heroPhoto}`} aria-hidden="true">
        {cyberpunkPortrait?<CollectionPortrait kind="cyberpunk" className={styles.portrait} testId="editorial-hero-photo"/>:
          <Image src={heroPhoto.src} className={styles.portrait} alt="" fill sizes="(max-width: 899px) 58vw, 27vw" priority unoptimized={neon} data-testid="editorial-hero-photo"/>}
      </div>
    </div>
    {rest?<details className={styles.more} data-testid="editorial-collection-description"><summary><span>More about this collection</span><ChevronDown size={13} strokeWidth={1.6} aria-hidden="true"/></summary><div>{rest}</div></details>:null}
  </section>;
}
