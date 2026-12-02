'use client';
import {useCallback,useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight,Pause,Play} from 'lucide-react';
import type {CollectionTile} from './collections';
import {AUTOPLAY_MS,offsetOf,projectOffset,rangeForWidth} from './arcGeometry';
import s from './homeDesign.module.css';

type Gesture={id:number;x:number;y:number;step:number;dragging:boolean};
export function CollectionArc({items,startId}:{items:CollectionTile[];startId:string}){
 const count=items.length;
 const [active,setActive]=useState(()=>Math.max(0,items.findIndex(item=>item.id===startId)));
 const [hovered,setHovered]=useState<number|null>(null);
 const [range,setRange]=useState(3);
 const [over,setOver]=useState(false);
 const [playing,setPlaying]=useState(true);
 const [reduced,setReduced]=useState(false);
 const [drag,setDrag]=useState(0);
 const [dragging,setDragging]=useState(false);
 const [announce,setAnnounce]=useState('');
 const root=useRef<HTMLDivElement>(null);
 const gesture=useRef<Gesture|null>(null);
 const suppressClick=useRef(false);
 const activeRef=useRef(active);

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const resize=()=>setRange(rangeForWidth(window.innerWidth));
  const motion=()=>{setReduced(media.matches);if(media.matches)setPlaying(false);};
  resize();motion();
  window.addEventListener('resize',resize);
  media.addEventListener('change',motion);
  return()=>{window.removeEventListener('resize',resize);media.removeEventListener('change',motion);};
 },[]);

 const go=useCallback((step:number,manual=true)=>{
  if(count<2)return;
  const next=((activeRef.current+step)%count+count)%count;
  activeRef.current=next;
  setHovered(null);
  setActive(next);
  if(manual)setAnnounce(`${items[next]?.label}, ${next+1} of ${count}`);
 },[count,items]);

 useEffect(()=>{
  if(!playing||over||reduced||dragging||count<2)return;
  const timer=window.setInterval(()=>{if(!document.hidden)go(1,false);},AUTOPLAY_MS);
  return()=>window.clearInterval(timer);
 },[playing,over,reduced,dragging,count,go]);

 function key(event:KeyboardEvent<HTMLDivElement>){
  if(event.key==='ArrowRight'){event.preventDefault();setPlaying(false);go(1);}
  else if(event.key==='ArrowLeft'){event.preventDefault();setPlaying(false);go(-1);}
 }
 function down(event:PointerEvent<HTMLDivElement>){
  if(!event.isPrimary||event.button!==0||count<2)return;
  suppressClick.current=false;
  const width=event.currentTarget.clientWidth;
  gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,step:width*(range===1?.49:range===2?.22:.154),dragging:false};
 }
 function move(event:PointerEvent<HTMLDivElement>){
  const g=gesture.current;
  if(!g||g.id!==event.pointerId)return;
  const dx=event.clientX-g.x,dy=event.clientY-g.y;
  if(!g.dragging){
   if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture.current=null;return;}
   if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy))return;
   g.dragging=true;
   event.currentTarget.setPointerCapture(event.pointerId);
   suppressClick.current=true;
   setHovered(null);setDragging(true);setPlaying(false);
  }
  setDrag(Math.max(-.96,Math.min(.96,dx/Math.max(1,g.step))));
 }
 function finish(event:PointerEvent<HTMLDivElement>,cancel=false){
  const g=gesture.current;
  if(!g||g.id!==event.pointerId)return;
  gesture.current=null;
  if(g.dragging){
   const dx=event.clientX-g.x;
   if(!cancel&&Math.abs(dx)>Math.min(65,g.step*.25))go(dx<0?1:-1);
   if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  }
  setDrag(0);setDragging(false);
 }
 if(!count)return null;

 return <div ref={root} className={s.arc} data-testid="home-collection-arc" role="region" aria-roledescription="carousel" aria-label="Shop by collection"
  data-dragging={dragging?'true':'false'}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setOver(true);}}
  onPointerLeave={()=>{setOver(false);setHovered(null);}}
  onFocus={event=>{if(!root.current?.contains(event.relatedTarget as Node|null)&&event.target.matches(':focus-visible'))setPlaying(false);}}
  onBlur={event=>{if(!root.current?.contains(event.relatedTarget as Node|null))setHovered(null);}}
  onKeyDown={key}>
  {!reduced&&count>1?<button type="button" className={s.arcRotation} aria-label={playing?'Pause collection rotation':'Start collection rotation'} title={playing?'Pause rotation':'Start rotation'} onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={13}/>:<Play size={13}/>}</button>:null}
  <button type="button" className={s.arcArrow+' '+s.arcPrev} aria-label="Previous collection" onClick={()=>{setPlaying(false);go(-1);}}><ArrowLeft size={18} strokeWidth={1.4}/></button>
  <div className={s.arcTrack} onPointerDown={down} onPointerMove={move} onPointerUp={finish} onPointerCancel={event=>finish(event,true)}
   onPointerLeave={event=>{if(!gesture.current?.dragging&&gesture.current?.id===event.pointerId)gesture.current=null;}}
   onClickCapture={event=>{if(suppressClick.current){suppressClick.current=false;event.preventDefault();event.stopPropagation();}}}>
   {items.map((item,i)=>{
    const d=offsetOf(i,active,count);
    const distance=Math.abs(d);
    const projected=projectOffset(d+drag);
    const visible=distance<=range;
    const emerging=dragging&&Math.abs(d+drag)<=range+.05;
    const front=d===0;
    const isHovered=hovered===i&&visible&&!dragging;
    const style={
     '--x':projected.x,
     '--s':projected.scale,
     '--y':projected.y+'px',
     '--tone':item.tone,
     zIndex:isHovered?30:20-Math.round(Math.abs(d+drag)*3),
     opacity:visible||emerging?1:0,
    } as CSSProperties;
    return <Link key={item.id} href={item.href} prefetch={false} className={s.arcTile} style={style}
     data-collection={item.id} data-offset={d} data-front={front?'true':'false'} data-hovered={isHovered?'true':'false'} data-cutout={item.cutout?'true':'false'}
     aria-hidden={visible?undefined:true} tabIndex={visible?undefined:-1} aria-label={item.label}
     onPointerEnter={event=>{if(event.pointerType==='mouse'&&visible&&!gesture.current?.dragging)setHovered(i);}}
     onPointerLeave={()=>setHovered(v=>v===i?null:v)} onFocus={()=>{if(visible)setHovered(i);}} onBlur={()=>setHovered(v=>v===i?null:v)} draggable={false}>
     <span className={s.arcReflection} aria-hidden="true"/>
     <span className={s.arcFrame}>
      <span className={s.arcMedia}>
       {!item.cutout?<Image src={item.imageUrl} alt="" fill sizes="(max-width: 700px) 65vw, (max-width: 1100px) 30vw, 22vw" style={{objectPosition:item.position}} className={s.arcPhoto} draggable={false}/>:null}
      </span>
     </span>
     {item.cutout?<span className={s.arcCutout} aria-hidden="true"><Image src={item.cutout} alt="" fill sizes="(max-width: 700px) 65vw, 24vw" unoptimized draggable={false}/></span>:null}
     <span className={s.arcShade} aria-hidden="true"/>
     <span className={s.arcLabel}><span>{item.lines.map((line,k)=><span key={k}>{line}</span>)}</span><ArrowUpRight size={16} strokeWidth={1.4} aria-hidden="true"/></span>
    </Link>;
   })}
  </div>
  <button type="button" className={s.arcArrow+' '+s.arcNext} aria-label="Next collection" onClick={()=>{setPlaying(false);go(1);}}><ArrowRight size={18} strokeWidth={1.4}/></button>
  <span className="sr-only" aria-live="polite">{announce}</span>
 </div>;
}
