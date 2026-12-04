'use client';
import {useRef,useState,type ReactNode} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight,Grid2X2,Rows3} from 'lucide-react';
import s from './homeDesign.module.css';

function motion():ScrollBehavior{return window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';}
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
