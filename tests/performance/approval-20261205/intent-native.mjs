import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='https://thefeya.com', sha=process.env.EXPECTED_RELEASE, phase=process.env.EXPECTED_MODE;
const mobile=process.argv[2]==='mobile', width=mobile?390:1440, out='runtime-results/about-intent-'+width;
const browser=await chromium.launch({channel:'chrome',headless:true});
const contextDefaults={locale:'en-US',viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'};
const guard=async()=>{const r=await fetch(origin+'/api/production-revision',{cache:'no-store',signal:AbortSignal.timeout(20000)});assert.equal(r.status,200);assert.equal((await r.json()).sha,sha);};
const rows=[], failures=[];
const selector='img[alt^="Three TheFEYA stage looks"]';
await mkdir(out,{recursive:true});
async function visit(slug,mode,n){
 const ctx=await browser.newContext(contextDefaults),page=await ctx.newPage(),c=await ctx.newCDPSession(page);
 const network=new Map(),errors=[];const isPhoto=url=>decodeURIComponent(url).includes('about-stage-trio-v2.webp');
 page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
 c.on('Network.requestWillBeSent',e=>{const url=e.request.url;network.set(e.requestId,{url,kind:e.type,bytes:0,done:false,prefetch:new URL(url).pathname==='/about'&&Object.keys(e.request.headers).some(k=>k.toLowerCase().includes('router-prefetch')||k.toLowerCase().includes('segment-prefetch'))});});
 c.on('Network.loadingFinished',e=>{const v=network.get(e.requestId);if(v){v.bytes=e.encodedDataLength;v.done=true;}});
 await c.send('Network.enable');await c.send('Network.setCacheDisabled',{cacheDisabled:false});
 if(mobile){await c.send('Emulation.setCPUThrottlingRate',{rate:4});await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});}
 await page.addInitScript(()=>{window.auditLcp=0;new PerformanceObserver(list=>{for(const e of list.getEntries())window.auditLcp=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true});});
 const read=()=>{const a=[...network.values()];return {bytes:a.reduce((n,r)=>n+r.bytes,0),photo:a.filter(r=>isPhoto(r.url)).reduce((n,r)=>n+r.bytes,0),photoRequests:a.filter(r=>isPhoto(r.url)).length,aboutRoutes:a.filter(r=>r.prefetch).length};};
 try{
  const path=slug?'/collections/'+slug:'/about',r=await page.goto(origin+path,{waitUntil:'load',timeout:85000});assert.equal(r.status(),200);
  if(slug)await page.locator('#catalog a[data-testid^="product-card-"]').first().waitFor();
  else await page.locator(selector).evaluate(i=>i.decode());
  await page.waitForTimeout(mobile?2300:2300);
  const initial=read(), lcp=await page.evaluate(()=>window.auditLcp),beforeNav=new URL(page.url()).pathname;assert.ok(lcp);
  let hoverWarm=null,clickMs=null,footerBefore=null;
  if(slug){
   assert.equal(await page.locator(selector).count(),0);
   if(phase==='intent'){assert.equal(initial.photoRequests,0);assert.equal(initial.aboutRoutes,0);}
   if(phase==='baseline'&&!mobile)assert.ok(initial.photo>400000);
   let link=page.locator('header a[href="/about"]:visible').first();
   if(mode==='footer'){link=page.locator('footer a[href="/about"]');await link.scrollIntoViewIfNeeded();await page.waitForTimeout(1000);footerBefore=read();if(phase==='intent')assert.equal(footerBefore.photoRequests,0);}
   if(mode==='touch'){await page.locator('button[aria-controls="mobile-site-navigation"]').tap();link=page.locator('#mobile-site-navigation a[href="/about"]');await link.waitFor();}
   if(mode==='hover')await link.hover();
   if(mode==='keyboard'||mode==='footer')await link.focus();
   if(['hover','keyboard','footer'].includes(mode)){await page.waitForTimeout(350);hoverWarm=read();}
   const start=Date.now();
   if(mode==='keyboard'||mode==='footer')await page.keyboard.press('Enter');
   else if(mode==='touch')await link.tap();
   else await link.click();
   await page.waitForURL(u=>u.pathname==='/about',{timeout:35000});
   await page.getByRole('heading',{name:'Our Story'}).waitFor();
   await page.locator(selector).evaluate(i=>i.decode());
   clickMs=Date.now()-start;
   await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(u=>u.pathname===beforeNav);await page.locator('#catalog a[data-testid^="product-card-"]').first().waitFor();
  }
  assert.deepEqual(errors,[]);
  return {slug:slug||'about-direct',mode,n,width,lcp,...initial,clickMs,afterWarm: hoverWarm,footerBefore,errors};
 }finally{await ctx.close();}
}
try {
 await guard();
 for(let n=1;n<=3;n++){
   const tests=mobile?[[null,'direct'],['rave-tops','touch']]:[[null,'direct'],['rave-tops',['quick','hover','keyboard'][n-1]],['festival-outfits',['quick','keyboard','footer'][n-1]]];
   for(const [slug,mode] of tests){
    try{const row=await visit(slug,mode,n);rows.push(row);console.log('INTENT',row.width,row.n,row.slug,row.mode,row.lcp,row.photo,row.aboutRoutes,row.bytes,row.clickMs??0);}
    catch(e){failures.push({slug,mode,n,message:e.message.slice(0,450)});console.log('FAILED',width,n,slug,mode,e.message.slice(0,200));}
   }
   await guard();await writeFile(out+'/evidence.json',JSON.stringify({sha,phase,width,rows,failures}));
 }
}finally{await browser.close();await writeFile(out+'/evidence.json',JSON.stringify({sha,phase,width,rows,failures}));}
assert.deepEqual(failures,[]);
