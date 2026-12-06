'use client';
import {useCallback,useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from 'react';
import {ArcArtwork,ArcFloor} from './ArcArtwork';
import {MobileCollectionRail} from './MobileCollectionRail';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Pause,Play} from 'lucide-react';
import type {CollectionTile} from './collections';
import {AUTOPLAY_MS,offsetOf,projectOffset,rangeForWidth,indexOfPhase,easeArc,projectDepthAppearance} from './arcGeometry';
import s from './homeDesign.module.css';

type Gesture={id:number;x:number;y:number;step:number;phase:number;dragging:boolean};
export function CollectionArc({items,startId,autoAdvanceMs}:{items:CollectionTile[];startId:string;autoAdvanceMs?:number}){
 const count=items.length;
 const [phase,setPhase]=useState(()=>Math.max(0,items.findIndex(item=>item.id===startId)));
 const [hovered,setHovered]=useState<number|null>(null);
 const [range,setRange]=useState(3);
 const [over,setOver]=useState(false);
 const [playing,setPlaying]=useState(true);
 const [keyboardFocus,setKeyboardFocus]=useState(false);
 const pauseAfterInteraction=useCallback(()=>{if(autoAdvanceMs===undefined)setPlaying(false);},[autoAdvanceMs]);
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
   if(media.matches){pauseAfterInteraction();if(frame.current!==null){stopFrame();settle(targetRef.current,false);}}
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
 },[stopFrame,settle,pauseAfterInteraction]);

 const go=useCallback((step:number,manual=true)=>{
  if(count<2)return;
  animateTo(targetRef.current+step,manual);
 },[count,animateTo]);
 useEffect(()=>{
  if(range===1||!ready||!playing||over||keyboardFocus||reduced||dragging||count<2)return;
  const timer=window.setInterval(()=>{if(!document.hidden&&!gesture.current&&frame.current===null)go(1,false);},autoAdvanceMs??AUTOPLAY_MS);
  return()=>window.clearInterval(timer);
 },[range,ready,playing,over,keyboardFocus,reduced,dragging,count,go,autoAdvanceMs]);

 function key(event:KeyboardEvent<HTMLDivElement>){
  if(event.key==='ArrowRight'){event.preventDefault();pauseAfterInteraction();go(1);}
  else if(event.key==='ArrowLeft'){event.preventDefault();pauseAfterInteraction();go(-1);}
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
   setHovered(null);setMoving(false);setDragging(true);pauseAfterInteraction();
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
 if(ready && range===1)return <MobileCollectionRail items={items} initialIndex={nearest}
  reduced={reduced} playing={playing} setPlaying={setPlaying} autoAdvanceMs={autoAdvanceMs} pauseAfterInteraction={pauseAfterInteraction}/>;

 return <div ref={root} className={s.arc} data-testid="home-collection-arc" role="region" aria-roledescription="carousel" aria-label="Shop by collection"
  data-ready={ready?'true':'false'} data-dragging={dragging?'true':'false'} data-moving={moving?'true':'false'}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setOver(true);}}
  onPointerLeave={()=>{setOver(false);setHovered(null);}}
  onFocus={event=>{if(event.target.matches(':focus-visible')){if(autoAdvanceMs)setKeyboardFocus(true);else if(!root.current?.contains(event.relatedTarget as Node|null))setPlaying(false);}}}
  onBlur={event=>{if(!root.current?.contains(event.relatedTarget as Node|null)){setHovered(null);setKeyboardFocus(false);}}}
  onKeyDown={key}>
  <ArcFloor/>
  {autoAdvanceMs===undefined&&!reduced&&count>1?<button type="button" className={s.arcRotation} aria-label={playing?'Pause collection rotation':'Start collection rotation'} title={playing?'Pause rotation':'Start rotation'} onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={13}/>:<Play size={13}/>}</button>:null}
  <button type="button" className={s.arcArrow+' '+s.arcPrev} aria-label="Previous collection" onClick={()=>{pauseAfterInteraction();go(-1);}}><ArrowLeft size={18} strokeWidth={1.4}/></button>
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
     <ArcArtwork item={item}/>
    </Link>;
   })}
  </div>
  <button type="button" className={s.arcArrow+' '+s.arcNext} aria-label="Next collection" onClick={()=>{pauseAfterInteraction();go(1);}}><ArrowRight size={18} strokeWidth={1.4}/></button>
  <span className="sr-only" aria-live="polite">{announce}</span>
 </div>;
}
