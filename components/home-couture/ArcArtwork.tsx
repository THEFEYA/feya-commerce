import {EditorialPicture} from '@/components/EditorialPicture';
import {ArrowUpRight} from 'lucide-react';
import type {CollectionTile} from './collections';
import s from './homeDesign.module.css';

export function ArcFloor() {
  return (
  <svg className={s.arcFloor} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
   <defs><linearGradient id="couture-ellipse-light" x1="0" x2="1"><stop stopColor="#ab8051" stopOpacity=".12"/><stop offset=".18" stopColor="#d2a56d" stopOpacity=".65"/><stop offset=".5" stopColor="#ffe7b7" stopOpacity=".96"/><stop offset=".82" stopColor="#d2a56d" stopOpacity=".65"/><stop offset="1" stopColor="#ab8051" stopOpacity=".12"/></linearGradient><filter id="couture-ellipse-inner-shadow" x="-10%" y="-70%" width="120%" height="240%"><feGaussianBlur stdDeviation="9"/></filter><filter id="couture-ellipse-ambient-shadow" filterUnits="userSpaceOnUse" x="-220" y="-330" width="1440" height="600"><feGaussianBlur stdDeviation="38 36"/></filter></defs>
   <path className={s.arcAmbientShadow} d="M0 5 A577.3503 180 0 0 0 1000 5" transform="translate(0 -133)" fill="none" stroke="#08060a" strokeOpacity=".48" strokeWidth="155" strokeLinecap="round" filter="url(#couture-ellipse-ambient-shadow)"/>
   <path className={s.arcFloorShadow} d="M0 5 A577.3503 180 0 0 0 1000 5" transform="translate(0 -14)" fill="none" stroke="#080607" strokeOpacity=".64" strokeWidth="28" filter="url(#couture-ellipse-inner-shadow)"/>
   <path className={s.arcFloorLight} d="M0 5 A577.3503 180 0 0 0 1000 5" fill="none" stroke="url(#couture-ellipse-light)" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/>
  </svg>
  );
}

export function ArcArtwork({item}: {item: CollectionTile}) {
  return <>
     <span className={s.arcShadow} aria-hidden="true"/>
     <span className={s.arcReflection} aria-hidden="true"/>
     <span className={s.arcArt}>
     <span className={s.arcFrame}>
      <span className={s.arcMedia}/>
     </span>
     <span className={s.arcCutout} aria-hidden="true"><EditorialPicture src={item.cutout} alt="" fill mobileMaxWidth={700} mobileSizes="65vw" fetchPriority="low" draggable={false}/></span>
     <span className={s.arcShade} aria-hidden="true"/>
     <span className={s.arcLabel}><span>{item.lines.map((line,k)=><span key={k}>{line}</span>)}</span><ArrowUpRight size={16} strokeWidth={1.4} aria-hidden="true"/></span>
     </span>
  </>;
}
