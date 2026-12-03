import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { ARC_ANGLE, ARC_FRONT_SCALE, offsetOf, projectOffset, easeArc, rangeForWidth, projectDepthAppearance } from '../../app/home-design-preview/arcGeometry.ts';

// Uses the actual CSS module and the actual projection functions. No production data,
// credentials, mock transforms, or a request to the production storefront.
const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
const script=[
 'const ARC_ANGLE='+ARC_ANGLE+';const ARC_FRONT_SCALE='+ARC_FRONT_SCALE+';',
 offsetOf.toString(),projectOffset.toString(),easeArc.toString(),rangeForWidth.toString(),projectDepthAppearance.toString(),
 `const arc=document.querySelector('.arc'),track=document.querySelector('.arcTrack');
 for(let i=0;i<10;i++){
  const tile=document.createElement('a');tile.className='arcTile';tile.dataset.index=i;
  tile.dataset.collection=i===1?'futuristic-outfits':'tile-'+i;
  tile.dataset.cutout=i===1?'true':'false';
  tile.innerHTML='<span class="arcShadow"></span><span class="arcReflection"></span><span class="arcArt"><span class="arcFrame"><span class="arcMedia"></span></span>'+(i===1?'<span class="arcCutout"><img alt="" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27700%27 height=%271050%27%3E%3Crect width=%27700%27 height=%271050%27 fill=%27%23caa46e%27/%3E%3C/svg%3E" style="position:absolute;inset:0;width:100%;height:100%"></span>':'')+'<span class="arcLabel">'+i+'</span></span>';
  track.appendChild(tile);
 }
 window.draw=(phase)=>{
  const range=rangeForWidth(innerWidth);
  for(const [i,tile] of [...track.children].entries()){
   const d=offsetOf(i,phase,10),p=projectOffset(d,range),a=projectDepthAppearance(d,range);
   for(const [key,value] of Object.entries({'--x':p.x,'--y':p.y,'--s':p.scale,'--tone':'#9a7444','--rest-light':a.light,'--hover-light':a.hoverLight,'--hover-boost':a.hoverScale,'--figure-boost':a.figureScale,'--photo-boost':a.photoScale,'--rest-reflection':a.reflection,'--hover-reflection':a.hoverReflection}))tile.style.setProperty(key,value);
   tile.style.opacity=p.opacity;
   tile.style.zIndex=Math.max(1,50-Math.round(Math.abs(d)*8));
   tile.dataset.offset=offsetOf(i,Math.round(phase),10);
   tile.dataset.front=i===((Math.round(phase)%10)+10)%10?"true":"false";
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
  const wraps=await page.evaluate(()=>[4.99,5.01,9,10,-1].map(phase=>{window.draw(phase);return window.snapshot();}));
  assert.equal(wraps[0][0].opacity,0,'back wrap hidden before crossing');
  assert.equal(wraps[1][0].opacity,0,'back wrap hidden after crossing');
  for(const frame of wraps.slice(2))assert.equal(frame.filter(t=>t.opacity>.99).length,2*range+1);
  await page.evaluate(()=>window.draw(3));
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
  await page.evaluate(()=>{document.querySelector('.arc').dataset.dragging='false';window.draw(1);});
  const art=page.locator('[data-collection="futuristic-outfits"]');
  const metrics=()=>art.evaluate(el=>{
   const fig=el.querySelector('.arcCutout img'),frame=el.querySelector('.arcFrame'),shadow=el.querySelector('.arcShadow'),r=fig.getBoundingClientRect(),f=frame.getBoundingClientRect(),s=shadow.getBoundingClientRect();
   const matrix=new DOMMatrixReadOnly(getComputedStyle(fig).transform);
   return {scale:matrix.a,cardScale:new DOMMatrixReadOnly(getComputedStyle(el.querySelector('.arcArt')).transform).a,light:parseFloat(getComputedStyle(fig).filter.match(/brightness\(([^)]+)\)/)?.[1]||'1'),head:r.top,frameTop:f.top,figureBottom:r.bottom,frameBottom:f.bottom,shadowX:s.x,shadowY:s.y,shadowW:s.width,tileX:el.getBoundingClientRect().x};
  });
  const unhovered=await metrics();
  await art.evaluate(el=>el.dataset.hovered='true');
  await page.waitForTimeout(500);
  const hovered=await metrics();
  assert.ok(Math.abs(hovered.scale-1.09)<.002,'separate figure zoom');
  assert.ok(hovered.head-hovered.frameTop<unhovered.head-unhovered.frameTop-12,'additional head clearance');
  assert.ok(Math.abs(hovered.figureBottom-hovered.frameBottom)<Math.abs(unhovered.figureBottom-unhovered.frameBottom)+1.5,'bottom anchor');
  assert.equal(hovered.shadowX,unhovered.shadowX);assert.equal(hovered.shadowY,unhovered.shadowY);assert.equal(hovered.shadowW,unhovered.shadowW);
  assert.equal(hovered.tileX,unhovered.tileX,'no rail movement during hover');
  await art.evaluate(el=>el.dataset.hovered='false');
  await page.waitForTimeout(500);
  assert.ok(Math.abs((await metrics()).scale-1)<.002,'smooth return to resting scale');
  await page.evaluate(()=>window.draw(2));
  await art.evaluate(el=>el.dataset.hovered='true');
  await page.waitForTimeout(500);
  const side=await metrics();
  assert.ok(side.scale>1&&side.scale<hovered.scale,'side cutout pops out more gently');
  assert.ok(side.cardScale>1&&side.cardScale<hovered.cardScale,'side card grows less than center');
  await art.evaluate(el=>el.dataset.hovered='false');
  await page.waitForTimeout(500);
  const sideRest=await metrics();
  assert.ok(sideRest.light<unhovered.light,'more distant figure is dimmer');
  assert.ok(side.light>sideRest.light,'hover restores light on side');
  await page.evaluate(()=>window.draw(1+range));
  await art.evaluate(el=>el.dataset.hovered='true');
  await page.waitForTimeout(500);
  const edge=await metrics();
  assert.ok(Math.abs(edge.scale-1.025)<.002,'outermost figure still pops');
  assert.ok(Math.abs(edge.cardScale-1.018)<.002,'outermost frame still grows');
  assert.ok(edge.scale<=side.scale+.002,'edge has the smallest response');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>window.draw(1));
  assert.ok(Math.abs((await metrics()).scale-1)<.002,'reduced motion disables the extra pop');
  console.log(JSON.stringify({width,visible:visible.length,rise:center.y-left.y,scaleRatio:center.w/left.w,frames:next.length,drag:drag.transform,figureScale:hovered.scale,sideScale:side.scale,edgeScale:edge.scale,popExtra:unhovered.head-unhovered.frameTop-(hovered.head-hovered.frameTop)}));
  await page.close();
 }
} finally {await browser.close();}
