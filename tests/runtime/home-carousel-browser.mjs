import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { ARC_ANGLE, ARC_FRONT_SCALE, offsetOf, projectOffset, easeArc, rangeForWidth } from '../../app/home-design-preview/arcGeometry.ts';

// Uses the actual CSS module and the actual projection functions. No production data,
// credentials, mock transforms, or a request to the production storefront.
const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
const script=[
 'const ARC_ANGLE='+ARC_ANGLE+';const ARC_FRONT_SCALE='+ARC_FRONT_SCALE+';',
 offsetOf.toString(),projectOffset.toString(),easeArc.toString(),rangeForWidth.toString(),
 `const arc=document.querySelector('.arc'),track=document.querySelector('.arcTrack');
 for(let i=0;i<9;i++){
  const tile=document.createElement('a');tile.className='arcTile';tile.dataset.index=i;
  tile.innerHTML='<span class="arcArt"><span class="arcFrame"></span><span class="arcLabel">'+i+'</span></span>';
  track.appendChild(tile);
 }
 window.draw=(phase)=>{
  const range=rangeForWidth(innerWidth);
  for(const [i,tile] of [...track.children].entries()){
   const d=offsetOf(i,phase,9),p=projectOffset(d,range);
   for(const [key,value] of Object.entries({'--x':p.x,'--y':p.y,'--s':p.scale,'--tone':'#9a7444'}))tile.style.setProperty(key,value);
   tile.style.opacity=p.opacity;
   tile.style.zIndex=Math.max(1,50-Math.round(Math.abs(d)*8));
   tile.dataset.offset=offsetOf(i,Math.round(phase),9);
   if(p.opacity>=.85)tile.removeAttribute('aria-hidden');else tile.setAttribute('aria-hidden','true');
  }
 };
 window.snapshot=()=>[...track.children].map(tile=>{
  const r=tile.getBoundingClientRect(),s=getComputedStyle(tile);
  return {id:Number(tile.dataset.index),opacity:Number(s.opacity),x:r.x+r.width/2,y:r.bottom,w:r.width,transform:s.transform};
 });
 window.draw(3);
 window.animate=(from,to)=>new Promise(resolve=>{
  let start=null;const samples=[];
  const tick=now=>{
   if(start===null)start=now;
   const t=Math.min(1,(now-start)/740);window.draw(from+(to-from)*easeArc(t));
   samples.push({progress:t,...window.snapshot().find(tile=>tile.id===4)});
   if(t<1)requestAnimationFrame(tick);else resolve(samples);
  };requestAnimationFrame(tick);
 });`
].join('\n');
const browser=await chromium.launch(process.env.FEYA_TEST_BROWSER_CHANNEL?{channel:process.env.FEYA_TEST_BROWSER_CHANNEL}:{});
try {
 for(const [width,height,range] of [[1424,778,3],[820,1180,2],[390,844,1]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
  await page.setContent('<style>*{box-sizing:border-box}body{margin:0}'+css+'</style><section class="collectionSection"><div class="arc" data-ready="true" data-dragging="false"><div class="arcTrack"></div></div></section>');
  await page.addScriptTag({content:script});
  const all=await page.evaluate(()=>window.snapshot());
  const visible=all.filter(t=>t.opacity>.99).sort((a,b)=>a.x-b.x);
  assert.equal(visible.length,2*range+1);
  assert.ok(visible.every(t=>t.transform!=='none'),'every card needs a computed transform');
  assert.equal(new Set(visible.map(t=>Math.round(t.x))).size,visible.length,'cards must not stack');
  const center=visible[range],left=visible[0],right=visible.at(-1);
  assert.ok(Math.abs(left.y-right.y)<.2,'symmetrical ellipse');
  assert.ok(center.y-left.y>20,'center must be lower');
  assert.ok(center.w>left.w*1.35,'center must be closer/larger');
  const next=await page.evaluate(()=>window.animate(3,4));
  const moving=next.filter(f=>f.progress>.15&&f.progress<.85);
  assert.ok(moving.length>=5,'measure intermediate animation frames');
  assert.ok(moving.at(-1).x<moving[0].x&&moving.at(-1).y>moving[0].y&&moving.at(-1).w>moving[0].w,'approach along ellipse');
  assert.ok(Math.abs(next.at(-1).x-center.x)<.2);
  const reverse=await page.evaluate(()=>window.animate(4,3));
  assert.ok(reverse.at(-1).x>reverse[0].x,'reverse movement');
  await page.evaluate(()=>{document.querySelector('.arc').dataset.dragging='true';window.draw(3.5);});
  const drag=await page.locator('.arcTrack').evaluate(el=>({transform:getComputedStyle(el).transform,width:el.clientWidth,root:el.parentElement.clientWidth,cursor:getComputedStyle(el).cursor}));
  assert.equal(drag.transform,'none');assert.equal(drag.width,drag.root);assert.equal(drag.cursor,'grabbing');
  console.log(JSON.stringify({width,visible:visible.length,rise:center.y-left.y,scaleRatio:center.w/left.w,frames:next.length,drag:drag.transform}));
  await page.close();
 }
} finally {await browser.close();}
