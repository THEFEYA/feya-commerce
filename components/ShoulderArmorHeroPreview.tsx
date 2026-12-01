'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowDown,ArrowUpRight} from 'lucide-react';
import styles from './ShoulderArmorHeroPreview.module.css';

type Tile={key:string;href:string;filter:string;label:string;imageUrl:string;imageAlt:string;objectPosition:string};
type Chip={label:string;href:string};
type Mode='static'|'hover'|'auto'|'original';
const ASSETS='/editorial/shoulder-hero-preview/';
const ART=[
  {id:'silver',match:/silver/i,title:'Silver & Futuristic',sub:'SCI-FI ARMOR'},
  {id:'men',match:/\bmen\b/i,title:'Shoulder Armor for Men',sub:'STAGE & PERFORMANCE'},
  {id:'gold',match:/gold/i,title:'Gold Warrior',sub:'WARRIOR & GODDESS'},
  {id:'full',match:/full outfit/i,title:'Shoulders as Part of a Full Outfit',sub:'COMPLETE LOOKS'},
] as const;
const MODES:ReadonlyArray<{id:Mode;label:string}>=[{id:'static',label:'Static'},{id:'hover',label:'On hover'},{id:'auto',label:'Auto motion'},{id:'original',label:'Original HD'}];
const FRAME_W=343,FRAME_H=309,FRAME_COUNT=12;

export function ShoulderArmorHeroPreview({eyebrow,title,intro,tiles,chips}:{eyebrow:string;title:string;intro:string;tiles:Tile[];chips:Chip[]}){
  const [mode,setMode]=useState<Mode>('auto');
  const [ready,setReady]=useState(false);
  const [motionAllowed,setMotionAllowed]=useState(false);
  const root=useRef<HTMLElement>(null);
  const target=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const ordered=ART.flatMap(art=>{const tile=tiles.find(t=>art.match.test(t.label));return tile?[{...art,tile}]:[]});
  // Guard against accidental duplicate/reordered or missing governed modules.
  const orderedTiles=ordered.length===4&&new Set(ordered.map(t=>t.tile.key)).size===4?ordered:[];
  useEffect(()=>{
    const mq=window.matchMedia('(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)');
    const sync=()=>setMotionAllowed(mq.matches);
    sync();mq.addEventListener('change',sync);return()=>mq.removeEventListener('change',sync);
  },[]);
  useEffect(()=>{
    if(!motionAllowed||mode==='static'||mode==='original')return;
    const c=canvas.current, hit=target.current, host=root.current;
    const ctx=c?.getContext('2d',{alpha:true});
    if(!ctx||!hit||!host)return;
    const sheet=new window.Image();
    let dead=false,visible=false,loaded=false,progress=0,raf=0,timer=0,holdTimer=0,hovering=false;
    const draw=(value:number)=>{
      if(!loaded||dead)return;
      const frame=Math.max(0,Math.min(FRAME_COUNT-1,value*(FRAME_COUNT-1)));
      const a=Math.floor(frame),b=Math.min(FRAME_COUNT-1,a+1);
      const put=(n:number,opacity:number)=>{ctx.globalAlpha=opacity;ctx.drawImage(sheet,(n%4)*FRAME_W,Math.floor(n/4)*FRAME_H,FRAME_W,FRAME_H,0,0,FRAME_W,FRAME_H)};
      ctx.clearRect(0,0,FRAME_W,FRAME_H);put(a,1);if(b!==a)put(b,frame-a);ctx.globalAlpha=1;
    };
    const stop=()=>{cancelAnimationFrame(raf);window.clearTimeout(timer);window.clearTimeout(holdTimer);};
    const go=(dest:number,done?:()=>void)=>{
      cancelAnimationFrame(raf);
      const from=progress,started=performance.now(),duration=1550*Math.max(.2,Math.abs(dest-from));
      const tick=(now:number)=>{
        if(dead||!visible||document.hidden)return;
        const t=Math.min(1,(now-started)/duration),ease=t*t*(3-2*t);
        progress=from+(dest-from)*ease;draw(progress);
        if(t<1)raf=requestAnimationFrame(tick);else done?.();
      };
      raf=requestAnimationFrame(tick);
    };
    // A single gentle glance, then rest for nine seconds. No camera movement.
    const schedule=(delay:number)=>{
      window.clearTimeout(timer);if(mode!=='auto'||!visible||!loaded||document.hidden)return;
      timer=window.setTimeout(()=>go(1,()=>{holdTimer=window.setTimeout(()=>go(0,()=>schedule(9000)),450)}),delay);
    };
    const enter=()=>{hovering=true;if(mode==='hover'&&loaded&&visible)go(1)};
    const leave=()=>{hovering=false;if(mode==='hover'&&loaded&&visible)go(0)};
    const reset=()=>{stop();progress=0;draw(0);};
    const observer=new IntersectionObserver(entries=>{
      visible=Boolean(entries[0]?.isIntersecting);
      if(!visible){reset();return;}
      if(mode==='hover'&&hovering&&loaded)go(1);else schedule(3000);
    },{threshold:.35});
    observer.observe(host);
    const visibility=()=>{if(document.hidden)reset();else schedule(3000)};
    document.addEventListener('visibilitychange',visibility);
    hit.addEventListener('pointerenter',enter);hit.addEventListener('pointerleave',leave);
    sheet.onload=()=>{if(dead)return;loaded=true;draw(0);setReady(true);if(mode==='hover'&&hovering&&visible)go(1);else schedule(3000)};
    sheet.onerror=()=>{if(!dead)setReady(false)};
    sheet.src=ASSETS+'hero-motion-sheet.webp';
    return()=>{dead=true;stop();observer.disconnect();hit.removeEventListener('pointerenter',enter);hit.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',visibility);setReady(false)};
  },[mode,motionAllowed]);
  const original=mode==='original'||!motionAllowed;
  const moving=motionAllowed&&(mode==='hover'||mode==='auto');
  return <section ref={root} className={styles.wrap} aria-label="Shoulder Armor editorial preview">
    <div className={styles.hero}>
      <div className={styles.arc} aria-hidden="true"/>
      <div className={styles.copy}>
        <div className={styles.eyebrow}>{eyebrow}</div>
        <h1>{title}</h1>
        <p>{intro}</p>
        <a className={styles.cta} href="#catalog" onClick={e=>{const catalog=document.getElementById('catalog');if(!catalog)return;e.preventDefault();catalog.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});window.history.replaceState(window.history.state,'',location.pathname+location.search+'#catalog')}}>Explore the collection <ArrowDown size={15} aria-hidden="true"/></a>
        <nav className={styles.chips} aria-label="Collection themes">{chips.map(c=><Link key={c.label} href={c.href} prefetch={false}>{c.label}</Link>)}</nav>
      </div>
      <nav className={styles.tiles} aria-label="Shop by look" data-testid="collection-edit-tiles">
        {orderedTiles.length?orderedTiles.map(({id,title:label,sub,tile})=><Link className={styles.tile} key={tile.key} href={tile.href} data-edit-filter={tile.filter} prefetch={false} aria-label={tile.label}>
          <div className={styles.tileInner}>
            <div className={styles.pictures}>
              <Image className={styles.baseImage} src={ASSETS+id+'-default.webp'} alt={tile.label} width={880} height={400} sizes="(max-width: 899px) 48vw, 28vw" unoptimized/>
              <Image className={styles.hoverImage} src={ASSETS+id+'-hover.webp'} alt="" width={880} height={400} sizes="(max-width: 899px) 48vw, 28vw" unoptimized loading="lazy"/>
            </div>
            <div className={styles.tileText}><span>{label}</span><small>{sub}</small><ArrowUpRight size={17} aria-hidden="true"/></div>
          </div>
        </Link>):tiles.map(tile=><Link className={styles.tile} key={tile.key} href={tile.href} data-edit-filter={tile.filter} prefetch={false}><div className={styles.tileInner}><Image src={tile.imageUrl} alt={tile.imageAlt} fill sizes="30vw" style={{objectFit:'cover',objectPosition:tile.objectPosition}}/><div className={styles.tileText}><span>{tile.label}</span><ArrowUpRight size={17} aria-hidden="true"/></div></div></Link>)}
      </nav>
      <div className={styles.figure} aria-hidden="true">
        <Image src={ASSETS+(original?'hero-original.webp':'hero-motion-poster.webp')} className={styles.portrait} alt="" fill sizes="(max-width: 899px) 55vw, 33vw" priority unoptimized style={{opacity:moving&&ready?0:1}}/>
        {moving?<canvas ref={canvas} width={FRAME_W} height={FRAME_H} className={styles.motionCanvas} style={{opacity:ready?1:0}}/>:null}
      </div>
      <div ref={target} className={styles.hit} aria-hidden="true"/>
    </div>
    <div className={styles.review} aria-label="Preview motion mode"><span>Design preview · hero motion</span><div>{MODES.map(m=><button type="button" key={m.id} aria-pressed={mode===m.id} onClick={()=>setMode(m.id)} disabled={!motionAllowed&&(m.id==='hover'||m.id==='auto')}>{m.label}</button>)}</div><span className={styles.note}>Hover over the model in On hover mode. Desktop only.</span></div>
  </section>;
}
