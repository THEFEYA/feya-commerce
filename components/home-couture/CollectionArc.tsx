'use client';
import {useCallback,useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight,Pause,Play} from 'lucide-react';
import type {CollectionTile} from './collections';
import {AUTOPLAY_MS,offsetOf,projectOffset,rangeForWidth,indexOfPhase,easeArc,projectDepthAppearance} from './arcGeometry';
import s from './homeDesign.module.css';

type Gesture={id:number;x:number;y:number;step:number;phase:number;dragging:boolean};
export function CollectionArc({items,startId}:{items:CollectionTile[];startId:string}){
 const count=items.length;
 const [phase,setPhase]=useState(()=>Math.max(0,items.findIndex(item=>item.id===startId)));
 const [hovered,setHovered]=useState<number|null>(null);
 const [range,setRange]=useState(3);
 const [over,setOver]=useState(false);
 const [playing,setPlaying]=useState(true);
 const [reduced,setReduced]=useState(false);
 const [ready,setReady]=useState(false);
 const [moving,setMoving]=useState(false);
 const [dragging,setDragging]=useState(false);
 const [announce,setAnnounce]=useState('');
 const root=useRef<HTMLDivElement>(null);
 const gesture=useRef<Gesture|null>(null);
 const suppressClick=useRef(false);
 const phaseRef=useRef(phase);
 const targetRef=useRef(phase);
 const frame=useRef<number|null>(null);
 const reducedRef=useRef(false);

 const stopFrame=useCallback(()=>{
  if(frame.current!==null)window.cancelAnimationFrame(frame.current);
  frame.current=null;
 },[]);
 const updatePhase=useCallback((value:number)=>{
  phaseRef.current=value;
  setPhase(value);
 },[]);
 const settle=useCallback((value:number,manual:boolean)=>{
  const index=indexOfPhase(value,count);
  targetRef.current=index;
  updatePhase(index);
  setMoving(false);
  if(manual)setAnnounce(`${items[index]?.label}, ${index+1} of ${count}`);
 },[count,items,updatePhase]);
 const animateTo=useCallback((target:number,manual=true,touch=false)=>{
  stopFrame();
  targetRef.current=target;
  setHovered(null);
  const from=phaseRef.current;
  if(reducedRef.current||document.hidden||Math.abs(target-from)<.001){settle(target,manual);return;}
  setMoving(true);
  const distance=Math.abs(target-from);
  const quick=manual&&(touch||range===1);
  const duration=quick?140+80*Math.min(1,distance):Math.min(1050,Math.max(460,740*Math.sqrt(distance)));
  let started:number|null=null;
  const tick=(now:number)=>{
   if(started===null)started=now;
   const t=Math.min(1,(now-started)/duration);
   if(t>=1){frame.current=null;settle(target,manual);return;}
   // Evaluate the curve itself, not a straight interpolation of screen positions.
   const eased=quick?1-(1-t)**3:easeArc(t);
   updatePhase(from+(target-from)*eased);
   frame.current=window.requestAnimationFrame(tick);
  };
  frame.current=window.requestAnimationFrame(tick);
 },[range,stopFrame,settle,updatePhase]);

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const resize=()=>setRange(rangeForWidth(window.innerWidth));
  const motion=()=>{
   reducedRef.current=media.matches;setReduced(media.matches);
   if(media.matches){setPlaying(false);if(frame.current!==null){stopFrame();settle(targetRef.current,false);}}
  };
  const visibility=()=>{if(document.hidden&&frame.current!==null){stopFrame();settle(targetRef.current,false);}};
  // Keep the responsive server layout until the first client frame knows the viewport and motion setting.
  const firstFrame = window.requestAnimationFrame(() => {
   resize();
   motion();
   setReady(true);
  });
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',visibility);
  media.addEventListener('change',motion);
  return () => {
   window.cancelAnimationFrame(firstFrame);
   stopFrame();
   window.removeEventListener('resize',resize);
   document.removeEventListener('visibilitychange',visibility);
   media.removeEventListener('change',motion);
  };
 },[stopFrame,settle]);

 const go=useCallback((step:number,manual=true)=>{
  if(count<2)return;
  animateTo(targetRef.current+step,manual);
 },[count,animateTo]);
 useEffect(()=>{
  if(!playing||over||reduced||dragging||count<2)return;
  const timer=window.setInterval(()=>{if(!document.hidden&&!gesture.current&&frame.current===null)go(1,false);},AUTOPLAY_MS);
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
  gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,step:width*(range===1?.45:range===2?.22:.165),phase:phaseRef.current,dragging:false};
 }
 function move(event:PointerEvent<HTMLDivElement>){
  const g=gesture.current;
  if(!g||g.id!==event.pointerId)return;
  const dx=event.clientX-g.x,dy=event.clientY-g.y;
  if(!g.dragging){
   if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
   if(Math.abs(dy)>Math.abs(dx)){gesture.current=null;return;}
   stopFrame();g.phase=phaseRef.current;g.dragging=true;
   event.currentTarget.setPointerCapture(event.pointerId);
   suppressClick.current=true;
   setHovered(null);setMoving(false);setDragging(true);setPlaying(false);
  }
  // Sample the latest finger position once per paint, even on 120 Hz touchscreens.
  phaseRef.current=g.phase-dx/Math.max(1,g.step);
  if(frame.current===null)frame.current=window.requestAnimationFrame(()=>{
   frame.current=null;
   setPhase(phaseRef.current);
  });
 }
 function finish(event:PointerEvent<HTMLDivElement>,cancel=false){
  const g=gesture.current;
  if(!g||g.id!==event.pointerId)return;
  gesture.current=null;
  if(g.dragging){
   const dx=event.clientX-g.x;
   const origin=Math.round(g.phase);
   let target=origin;
   if(!cancel&&Math.abs(dx)>=Math.min(32,g.step*.18)){
    target=Math.round(g.phase-dx/Math.max(1,g.step));
    if(target===origin)target=origin-Math.sign(dx);
   }
   setDragging(false);
   animateTo(target,true,event.pointerType==='touch'||event.pointerType==='pen');
   if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  }
 }
 if(!count)return null;
 const nearest=indexOfPhase(phase,count);

 return <div ref={root} className={s.arc} data-testid="home-collection-arc" role="region" aria-roledescription="carousel" aria-label="Shop by collection"
  data-ready={ready?'true':'false'} data-dragging={dragging?'true':'false'} data-moving={moving?'true':'false'}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setOver(true);}}
  onPointerLeave={()=>{setOver(false);setHovered(null);}}
  onFocus={event=>{if(!root.current?.contains(event.relatedTarget as Node|null)&&event.target.matches(':focus-visible'))setPlaying(false);}}
  onBlur={event=>{if(!root.current?.contains(event.relatedTarget as Node|null))setHovered(null);}}
  onKeyDown={key}>
  <svg className={s.arcFloor} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
   <defs><linearGradient id="couture-ellipse-light" x1="0" x2="1"><stop stopColor="#ab8051" stopOpacity=".12"/><stop offset=".18" stopColor="#d2a56d" stopOpacity=".65"/><stop offset=".5" stopColor="#ffe7b7" stopOpacity=".96"/><stop offset=".82" stopColor="#d2a56d" stopOpacity=".65"/><stop offset="1" stopColor="#ab8051" stopOpacity=".12"/></linearGradient><filter id="couture-ellipse-inner-shadow" x="-10%" y="-70%" width="120%" height="240%"><feGaussianBlur stdDeviation="9"/></filter><filter id="couture-ellipse-ambient-shadow" filterUnits="userSpaceOnUse" x="-220" y="-330" width="1440" height="600"><feGaussianBlur stdDeviation="38 36"/></filter></defs>
   <path className={s.arcAmbientShadow} d="M0 5 A577.3503 180 0 0 0 1000 5" transform="translate(0 -133)" fill="none" stroke="#08060a" strokeOpacity=".48" strokeWidth="155" strokeLinecap="round" filter="url(#couture-ellipse-ambient-shadow)"/>
   <path className={s.arcFloorShadow} d="M0 5 A577.3503 180 0 0 0 1000 5" transform="translate(0 -14)" fill="none" stroke="#080607" strokeOpacity=".64" strokeWidth="28" filter="url(#couture-ellipse-inner-shadow)"/>
   <path className={s.arcFloorLight} d="M0 5 A577.3503 180 0 0 0 1000 5" fill="none" stroke="url(#couture-ellipse-light)" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/>
  </svg>
  {!reduced&&count>1?<button type="button" className={s.arcRotation} aria-label={playing?'Pause collection rotation':'Start collection rotation'} title={playing?'Pause rotation':'Start rotation'} onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={13}/>:<Play size={13}/>}</button>:null}
  <button type="button" className={s.arcArrow+' '+s.arcPrev} aria-label="Previous collection" onClick={()=>{setPlaying(false);go(-1);}}><ArrowLeft size={18} strokeWidth={1.4}/></button>
  <div className={s.arcTrack} onPointerDown={down} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)}
   onLostPointerCapture={event=>{
    // Transferring implicit touch capture from the link fires a bubbling loss on that link.
    // Only loss of the track's own capture ends our drag.
    if(event.target===event.currentTarget)finish(event,true);
   }}
   onPointerLeave={event=>{if(!gesture.current?.dragging&&gesture.current?.id===event.pointerId)gesture.current=null;}}
   onClickCapture={event=>{if(suppressClick.current&&event.detail!==0){suppressClick.current=false;event.preventDefault();event.stopPropagation();}}}>
   {items.map((item,i)=>{
    const d=offsetOf(i,phase,count);
    const projected=projectOffset(d,range);
    const appearance=projectDepthAppearance(d,range);
    const visible=projected.opacity>=.85;
    const front=i===nearest;
    const isHovered=hovered===i&&visible&&!dragging&&!moving;
    const style={
     '--x':projected.x,
     '--s':projected.scale,
     '--y':projected.y,
     '--tone':item.tone,
     '--rest-light':appearance.light,
     '--hover-light':appearance.hoverLight,
     '--hover-boost':appearance.hoverScale,
     '--figure-boost':appearance.figureScale,
     '--photo-boost':appearance.photoScale,
     '--rest-reflection':appearance.reflection,
     '--hover-reflection':appearance.hoverReflection,
     zIndex:isHovered?100:Math.max(1,50-Math.round(Math.abs(d)*8)),
     opacity:projected.opacity,
    } as CSSProperties;
    return <Link key={item.id} href={item.href} prefetch={false} className={s.arcTile} style={style}
     data-collection={item.id} data-offset={offsetOf(i,nearest,count)} data-front={front?'true':'false'} data-hovered={isHovered?'true':'false'} data-offscreen={projected.opacity===0||undefined} data-cutout="true"
     aria-hidden={visible?undefined:true} tabIndex={visible?undefined:-1} aria-label={item.label}
     onPointerEnter={event=>{if(event.pointerType==='mouse'&&visible&&!gesture.current?.dragging)setHovered(i);}}
     onPointerLeave={()=>setHovered(v=>v===i?null:v)} onFocus={()=>{if(visible)setHovered(i);}} onBlur={()=>setHovered(v=>v===i?null:v)} draggable={false}>
     <span className={s.arcShadow} aria-hidden="true"/>
     <span className={s.arcReflection} aria-hidden="true"/>
     <span className={s.arcArt}>
     <span className={s.arcFrame}>
      <span className={s.arcMedia}/>
     </span>
     <span className={s.arcCutout} aria-hidden="true"><Image src={item.cutout} alt="" fill sizes="(max-width: 700px) 65vw, 24vw" unoptimized draggable={false}/></span>
     <span className={s.arcShade} aria-hidden="true"/>
     <span className={s.arcLabel}><span>{item.lines.map((line,k)=><span key={k}>{line}</span>)}</span><ArrowUpRight size={16} strokeWidth={1.4} aria-hidden="true"/></span>
     </span>
    </Link>;
   })}
  </div>
  <button type="button" className={s.arcArrow+' '+s.arcNext} aria-label="Next collection" onClick={()=>{setPlaying(false);go(1);}}><ArrowRight size={18} strokeWidth={1.4}/></button>
  <span className="sr-only" aria-live="polite">{announce}</span>
 </div>;
}
