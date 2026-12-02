// One continuous projected rail: card anchors share a floor; only their depth changes.
export const AUTOPLAY_MS = 6000;
export function offsetOf(index:number,active:number,count:number){
 if(count<=0)return 0;
 let d=((index-active)%count+count)%count;
 if(d>count/2)d-=count;
 return d;
}
export function projectOffset(offset:number){
 const distance=Math.abs(offset);
 // Arc-length compression near the edges; no per-card rotation or warped photos.
 const x=Math.sign(offset)*(distance-.045*distance*Math.max(0,distance-1));
 const scale=distance<=1?1.15-.185*distance:Math.max(.82,.965-.026*(distance-1));
 const y=4*Math.max(0,1-distance);
 return {x,scale,y};
}
export function rangeForWidth(width:number){
 return width<=700?1:width<=1100?2:3;
}
