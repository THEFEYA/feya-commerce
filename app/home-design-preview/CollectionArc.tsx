'use client';
import {useCallback,useEffect,useRef,useState,type CSSProperties,type KeyboardEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight} from 'lucide-react';
import type {CollectionTile} from './collections';
import s from './homeDesign.module.css';

// Tiles sit on an imagined semicircle that bows toward the viewer: the front tile is the
// largest and lifted, the others shrink, turn their inner edge forward and step back.
const SCALE=[1.2,0.97,0.9,0.84,0.78];
const LIFT=[-16,0,5,9,12];
const TURN=9; // degrees of rotateY per step away from the front
const AUTOPLAY_MS=3200;

function offsetOf(index:number,active:number,count:number){
 let d=((index-active)%count+count)%count;
 if(d>count/2)d-=count;
 return d;
}
function visibleRange(){
 if(typeof window==='undefined')return 3;
 if(window.matchMedia('(max-width: 700px)').matches)return 1;
 if(window.matchMedia('(max-width: 1100px)').matches)return 2;
 return 3;
}

export function CollectionArc({items,startId}:{items:CollectionTile[];startId:string}){
 const count=items.length;
 const [active,setActive]=useState(()=>Math.max(0,items.findIndex(item=>item.id===startId)));
 const [hovered,setHovered]=useState<number|null>(null);
 const [range,setRange]=useState(3);
 const [paused,setPaused]=useState(false);
 const [reduced,setReduced]=useState(false);
 const [announce,setAnnounce]=useState('');
 const root=useRef<HTMLDivElement>(null);

 useEffect(()=>{
  const update=()=>{setRange(visibleRange());setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);};
  update();
  window.addEventListener('resize',update);
  return()=>window.removeEventListener('resize',update);
 },[]);

 const go=useCallback((step:number,manual=true)=>{
  setHovered(null);
  setActive(current=>{
   const next=((current+step)%count+count)%count;
   if(manual)setAnnounce(`${items[next]?.label}, ${next+1} of ${count}`);
   return next;
  });
 },[count,items]);

 // Autoplay: one step every ~3 s; stops while the visitor points at or focuses the carousel,
 // while the tab is hidden, and entirely for reduced-motion users.
 useEffect(()=>{
  if(paused||reduced||count<2)return;
  const timer=setInterval(()=>{if(!document.hidden)go(1,false);},AUTOPLAY_MS);
  return()=>clearInterval(timer);
 },[paused,reduced,count,go]);

 function key(event:KeyboardEvent<HTMLDivElement>){
  if(event.key==='ArrowRight'){event.preventDefault();go(1);}
  else if(event.key==='ArrowLeft'){event.preventDefault();go(-1);}
 }
 if(!count)return null;
 const hoverOffset=hovered===null?null:offsetOf(hovered,active,count);

 return <div ref={root} className={s.arc} data-testid="home-collection-arc" role="region" aria-roledescription="carousel" aria-label="Shop by collection"
  onPointerEnter={()=>setPaused(true)} onPointerLeave={()=>{setPaused(false);setHovered(null);}}
  onFocus={()=>setPaused(true)} onBlur={event=>{if(!root.current?.contains(event.relatedTarget as Node))setPaused(false);}} onKeyDown={key}>
  <button type="button" className={s.arcArrow+' '+s.arcPrev} aria-label="Previous collection" onClick={()=>go(-1)}><ArrowLeft size={18} strokeWidth={1.4}/></button>
  <div className={s.arcTrack}>
   {items.map((item,i)=>{
    const d=offsetOf(i,active,count);
    const distance=Math.abs(d);
    const visible=distance<=range;
    const front=d===0;
    const isHovered=hovered===i&&visible;
    let push=0;
    if(hoverOffset!==null&&!isHovered&&visible){
     const gap=d-hoverOffset;
     push=Math.sign(gap)*(Math.abs(gap)===1?46:24);
    }
    const scale=(SCALE[Math.min(distance,SCALE.length-1)]??0.78)+(isHovered?0.1:0);
    const lift=(LIFT[Math.min(distance,LIFT.length-1)]??12)+(isHovered?-10:0);
    const style={
     '--d':d,
     '--push':push+'px',
     '--s':scale,
     '--y':lift+'px',
     '--ry':(-d*TURN)+'deg',
     '--rz':front&&!isHovered?'-2deg':'0deg',
     '--tone':item.tone,
     zIndex:isHovered?30:20-distance,
     opacity:visible?1:0,
    } as CSSProperties;
    return <Link key={item.id} href={item.href} prefetch={false} className={s.arcTile} style={style}
     data-collection={item.id} data-offset={d} data-front={front?'true':'false'} data-hovered={isHovered?'true':'false'} data-cutout={item.cutout?'true':'false'}
     aria-hidden={visible?undefined:true} tabIndex={visible?undefined:-1} aria-label={item.label}
     onPointerEnter={()=>{if(visible)setHovered(i);}} onFocus={()=>{if(visible)setHovered(i);}} draggable={false}>
     <span className={s.arcReflection} aria-hidden="true"/>
     <span className={s.arcFrame}>
      <span className={s.arcMedia}>
       {!item.cutout?<Image src={item.imageUrl} alt="" fill sizes="(max-width: 700px) 62vw, (max-width: 1100px) 30vw, 22vw" style={{objectPosition:item.position}} className={s.arcPhoto} draggable={false}/>:null}
      </span>
     </span>
     {item.cutout?<span className={s.arcCutout} aria-hidden="true"><Image src={item.cutout} alt="" fill sizes="(max-width: 700px) 62vw, 24vw" unoptimized draggable={false}/></span>:null}
     <span className={s.arcShade} aria-hidden="true"/>
     <span className={s.arcLabel}><span>{item.lines.map((line,k)=><span key={k}>{line}</span>)}</span><ArrowUpRight size={18} strokeWidth={1.4} aria-hidden="true"/></span>
    </Link>;
   })}
  </div>
  <button type="button" className={s.arcArrow+' '+s.arcNext} aria-label="Next collection" onClick={()=>go(1)}><ArrowRight size={18} strokeWidth={1.4}/></button>
  <span className="sr-only" aria-live="polite">{announce}</span>
 </div>;
}
