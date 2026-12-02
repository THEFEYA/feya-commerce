// Front half of a projected horizontal ellipse. One continuous phase controls
// the horizontal coordinate, vertical depth and perspective scale at every frame.
export const AUTOPLAY_MS=6000;
export const ARC_ANGLE=Math.PI/3;
export const ARC_FRONT_SCALE=1.18;
export const ARC_EDGE_SCALE=ARC_FRONT_SCALE/1.4;
export function offsetOf(index:number,phase:number,count:number){
 if(count<=0)return 0;
 let d=((index-phase)%count+count)%count;
 if(d>count/2)d-=count;
 return d;
}
export function projectOffset(offset:number,range=3){
 const r=Math.max(1,range);
 const distance=Math.abs(offset);
 // Clamp beyond the visible ends before sine reverses; fade the wrap behind the scene.
 const theta=Math.min(Math.PI/2,ARC_ANGLE*distance/r);
 const z=1-Math.cos(theta);
 const x=Math.sign(offset)*r*Math.sin(theta)/Math.sin(ARC_ANGLE);
 const y=-z/(1-Math.cos(ARC_ANGLE));
 const scale=ARC_FRONT_SCALE/(1+.8*z);
 const fade=Math.max(0,Math.min(1,(distance-r)/.62));
 const opacity=1-fade*fade*(3-2*fade);
 return {x,scale,y,opacity};
}
export function rangeForWidth(width:number){
 return width<=700?1:width<=1100?2:3;
}
export function indexOfPhase(phase:number,count:number){
 return count>0?((Math.round(phase)%count)+count)%count:0;
}
export function easeArc(progress:number){
 const t=Math.max(0,Math.min(1,progress));
 return t*t*t*(t*(t*6-15)+10);
}

/** Continuous, symmetric lighting and hover response across the existing orbit.
 * Normalize by visible range so desktop, tablet and phone share the same edge bounds.
 * The nearest card has the strongest response; the outer card is never inactive.
 */
export function projectDepthAppearance(offset:number,range=3){
 const distance=Math.min(1,Math.abs(offset)/Math.max(1,range));
 const near=1-distance;
 const weight=near*near*(3-2*near);
 return {
  light:.82+.22*weight,
  hoverLight:.98+.08*weight,
  hoverScale:1.018+.027*weight,
  figureScale:1.025+.065*weight,
  photoScale:1.248+.032*weight,
  reflection:.44+.4*weight,
  hoverReflection:.75+.25*weight,
 };
}
