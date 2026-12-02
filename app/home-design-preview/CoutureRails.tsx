'use client';
import {useEffect,useRef,useState,type CSSProperties,type ReactNode,type PointerEvent,type MouseEvent,type KeyboardEvent} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight,Grid2X2,Rows3} from 'lucide-react';
import type {FamilyTile} from './families';
import s from './homeDesign.module.css';

function motion():ScrollBehavior{return window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';}
export function FamilyRail({items}:{items:FamilyTile[]}){
 const defaultIndex=Math.max(0,items.findIndex(i=>i.id==='tops'));
 const [selected,setSelected]=useState(defaultIndex);
 const [hovered,setHovered]=useState<number|null>(null);
 const [dragging,setDragging]=useState(false);
 const rail=useRef<HTMLDivElement>(null);
 const cards=useRef<Array<HTMLAnchorElement|null>>([]);
 const drag=useRef<{x:number;scroll:number;pointer:number;moved:boolean}|null>(null);
 const clickBlock=useRef(false);
 const settle=useRef<ReturnType<typeof setTimeout>|null>(null);
 const pending=useRef<number|null>(null);
 const programmaticUntil=useRef(0);
 const active=hovered??selected;

 useEffect(()=>()=>{if(settle.current)clearTimeout(settle.current)},[]);
 function center(index:number,behavior:ScrollBehavior=motion()){
  const el=rail.current,card=cards.current[index];if(!el||!card)return;
  const r=el.getBoundingClientRect(),c=card.getBoundingClientRect();
  el.scrollTo({left:el.scrollLeft+c.left+c.width/2-r.left-r.width/2,behavior});
 }
 function choose(index:number){
  const next=Math.max(0,Math.min(items.length-1,index));
  setHovered(null);setSelected(next);pending.current=next;
  programmaticUntil.current=Date.now()+850;
  requestAnimationFrame(()=>center(next));
 }
 useEffect(()=>{
  if(pending.current!==selected)return;
  const timer=setTimeout(()=>{center(selected);pending.current=null},340);
  return()=>clearTimeout(timer);
 },[selected]);
 function scrollSettled(){
  if(settle.current)clearTimeout(settle.current);
  settle.current=setTimeout(()=>{
   if(Date.now()<programmaticUntil.current||drag.current||hovered!==null)return;
   const el=rail.current;if(!el)return;const r=el.getBoundingClientRect(),mid=r.left+r.width/2;
   let closest=selected,dist=Infinity;
   cards.current.forEach((card,i)=>{if(!card)return;const q=card.getBoundingClientRect();const d=Math.abs(q.left+q.width/2-mid);if(d<dist){dist=d;closest=i;}});
   setSelected(closest);
  },140);
 }
 function pointerDown(e:PointerEvent<HTMLDivElement>){
  if(e.pointerType!=='mouse'||e.button!==0||!rail.current)return;
  clickBlock.current=false;drag.current={x:e.clientX,scroll:rail.current.scrollLeft,pointer:e.pointerId,moved:false};
 }
 function pointerMove(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||!rail.current||d.pointer!==e.pointerId)return;
  const dx=e.clientX-d.x;if(!d.moved&&Math.abs(dx)<7)return;
  if(!d.moved){d.moved=true;clickBlock.current=true;setHovered(null);setDragging(true);e.currentTarget.setPointerCapture(e.pointerId);}
  e.preventDefault();rail.current.scrollLeft=d.scroll-dx;
 }
 function pointerUp(e:PointerEvent<HTMLDivElement>){
  if(!drag.current)return;
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  drag.current=null;setDragging(false);scrollSettled();
 }
 function clickCapture(e:MouseEvent){if(clickBlock.current){e.preventDefault();e.stopPropagation();clickBlock.current=false;}}
 function key(e:KeyboardEvent<HTMLDivElement>){
  if(e.target!==e.currentTarget)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose(selected+(e.key==='ArrowRight'?1:-1));}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();choose(e.key==='Home'?0:items.length-1);}
 }
 if(!items.length)return null;
 return <div className={s.familyControls} data-testid="home-family-carousel">
  <button type="button" className={s.arrow+' '+s.prev} aria-label="Previous product family" onClick={()=>choose(active-1)} disabled={active===0}><ArrowLeft size={18}/></button>
  <div ref={rail} className={s.familyRail} data-dragging={dragging||undefined} tabIndex={0} role="region" aria-label="Browse product families" onKeyDown={key} onScroll={scrollSettled} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onPointerLeave={()=>{if(drag.current&&!drag.current.moved)drag.current=null;setHovered(null)}} onClickCapture={clickCapture}>
   {items.map((item,i)=><Link key={item.id} ref={node=>{cards.current[i]=node}} className={s.familyCard} data-family={item.id} data-count={item.count} data-product-id={item.productId} data-active={active===i?'true':'false'} data-cutout={item.cutout?'true':'false'} style={{'--family-tone':item.tone} as CSSProperties} href={item.href} prefetch={false} aria-label={item.label+', '+item.count+' pieces'} onMouseEnter={()=>{if(!drag.current)setHovered(i)}} onFocus={()=>setHovered(i)} onBlur={()=>setHovered(null)} draggable={false}>
    <span className={s.familyShadow} aria-hidden="true"/>
    <span className={s.familyFrame}>
     <span className={s.familyMedia}>
      {!item.cutout?<Image src={item.imageUrl} alt={item.imageAlt} fill sizes="(max-width: 700px) 170px, (max-width: 1200px) 190px, 250px" style={{objectPosition:item.position}} className={s.familyPhoto} draggable={false}/>:null}
     </span>
    </span>
    {item.cutout?<span className={s.cutoutLayer}><Image src={item.cutout} alt={item.imageAlt} fill sizes="(max-width: 700px) 180px, 280px" unoptimized draggable={false}/></span>:null}
    <span className={s.familyShade} aria-hidden="true"/>
    <span className={s.familyLabel}><span>{item.lines.map((line,k)=><span key={k}>{line}</span>)}</span><ArrowUpRight size={17} aria-hidden="true"/></span>
   </Link>)}
  </div>
  <button type="button" className={s.arrow+' '+s.next} aria-label="Next product family" onClick={()=>choose(active+1)} disabled={active===items.length-1}><ArrowRight size={18}/></button>
  <span className="sr-only" aria-live="polite">{items[selected]?.label}, {selected+1} of {items.length}</span>
 </div>;
}

export function ProductRail({children,count}:{children:ReactNode;count:number}){
 const ref=useRef<HTMLDivElement>(null);
 const [expanded,setExpanded]=useState(false);
 function scroll(dir:number){
  const el=ref.current;if(!el)return;
  const first=el.firstElementChild as HTMLElement|null;
  el.scrollBy({left:dir*((first?.offsetWidth||260)+14)*2,behavior:motion()});
 }
 return <div className={s.productControls} data-testid="home-product-carousel">
  <div className={s.productActions}>
   <button type="button" className={s.gridToggle} aria-expanded={expanded} aria-controls="home-featured-products" onClick={()=>setExpanded(v=>!v)}>{expanded?<Rows3 size={14}/>:<Grid2X2 size={14}/>} {expanded?'Show carousel':'Expand selection'}</button>
   <Link href="/shop" className={s.viewAll}>View full catalog <ArrowUpRight size={15}/></Link>
  </div>
  <div className={s.productViewport}>
   {!expanded&&count>1?<button type="button" className={s.arrow+' '+s.productPrev} onClick={()=>scroll(-1)} aria-label="Previous products"><ArrowLeft size={18}/></button>:null}
   <div ref={ref} id="home-featured-products" className={expanded?s.productGrid:s.productRail} role="region" aria-label="Selected products" tabIndex={expanded?undefined:0}>{children}</div>
   {!expanded&&count>1?<button type="button" className={s.arrow+' '+s.productNext} onClick={()=>scroll(1)} aria-label="Next products"><ArrowRight size={18}/></button>:null}
  </div>
 </div>;
}
