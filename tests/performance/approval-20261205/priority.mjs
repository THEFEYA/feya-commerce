import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin='https://thefeya.com', sha='ae344ef95aae3b2f0ccd42b72d8a53d95f179774';
const group=process.argv[2], out='runtime-results/priority-'+group;
const pathGroups={
  primary:['/','/collections/shoulder-armor'],
  editorial:['/collections/carnival-costumes','/collections/burning-man-outfits','/collections/rave-tops','/collections/cyberpunk-outfits'],
  product:['/shop/apocalyptic-warrior-men-s-costume-burning-man-gold-armor-outfit-rave-festival-fashion-steampunk-leather-shoulders-futuristic-dune-wear-4348580005']
};
const carousel=['futuristic-card-cutout-v1','go-go-dancer-card-cutout-v1','drag-queen-card-cutout-v1','stage-fashion-card-cutout-v2','festival-card-cutout-v2','rave-card-cutout-v1','cyberpunk-card-cutout-v1','burning-man-card-cutout-v2','carnival-card-cutout-v1','cosplay-owner-cutout-v1'].map(n=>origin+'/editorial/home-couture/'+n+'.webp');
const shoulderHover=['men-default-v2','gold-hover-v2','silver-hover-v2','full-hover-v3'].map(n=>origin+'/editorial/shoulder-hero-preview/'+n+'.webp');
const report={sha,group,discoveries:[],rows:[],failures:[]};
const browser=await chromium.launch({channel:'chrome',headless:true});report.browser=browser.version();
await mkdir(out,{recursive:true});
const revision=async()=>fetch(origin+'/api/production-revision',{cache:'no-store'}).then(r=>r.json()).then(j=>j.sha);

async function observe(path,width,mode,round,reference) {
  const ctx=await browser.newContext({viewport:{width,height:width===360?800:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',serviceWorkers:'block'});
  const p=await ctx.newPage(), c=await ctx.newCDPSession(p);
  const errors=[],pending=new Map(),network=new Map(),finished=new Set(),select=path==='/'?carousel:path.endsWith('shoulder-armor')?shoulderHover:[];
  let releaseReason=null,held=0,timer;
  const carry=id=>c.send('Fetch.continueRequest',{requestId:id}).catch(()=>{});
  async function release(reason){if(releaseReason)return;releaseReason=reason;const ids=[...pending.keys()];pending.clear();await Promise.allSettled(ids.map(carry));}
  try{
    await c.send('Network.enable');await c.send('Network.setCacheDisabled',{cacheDisabled:true});
    await c.send('Emulation.setCPUThrottlingRate',{rate:4});
    await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
    p.on('pageerror',e=>errors.push(e.message));
    c.on('Network.requestWillBeSent',e=>network.set(e.requestId,{url:e.request.url,priority:e.request.initialPriority,type:e.type}));
    c.on('Network.loadingFinished',e=>{const r=network.get(e.requestId);if(!r)return;finished.add(r.url);if(reference&&r.url===reference.url)void release('hero downloaded');});
    if(select.length){
      c.on('Fetch.requestPaused',e=>{
        if(mode==='first-then-rest'&&!releaseReason){pending.set(e.requestId,e.request.url);held++;}else void carry(e.requestId);
      });
      await c.send('Fetch.enable',{patterns:select.map(urlPattern=>({urlPattern,resourceType:'Image',requestStage:'Request'}))});
    }
    if(mode==='first-then-rest'){
      await p.exposeBinding('__feyaReleaseDiagnosticImages',()=>release('visitor input'));
      await p.addInitScript(()=>{for(const t of ['pointerdown','keydown','wheel','touchstart'])addEventListener(t,()=>window.__feyaReleaseDiagnosticImages(),{once:true,passive:true});});
      timer=setTimeout(()=>void release('safety timeout'),8000);
    }
    await p.addInitScript(({early,ref})=>{
      window.observedLcp=null;window.observedCls=0;let start=0,last=0,score=0;
      new PerformanceObserver(list=>{for(const e of list.getEntries()){const el=e.element;window.observedLcp={
        at:Math.round(e.startTime),tag:el?.tagName,url:e.url||el?.currentSrc||null,srcset:el?.getAttribute('srcset')??'',sizes:el?.getAttribute('sizes')??''};}}).observe({type:'largest-contentful-paint',buffered:true});
      new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;if(!last||e.startTime-last>=1000||e.startTime-start>=5000){start=e.startTime;score=0;}last=e.startTime;score+=e.value;window.observedCls=Math.max(window.observedCls,score);}}).observe({type:'layout-shift',buffered:true});
      if(!early||!ref?.url)return;
      function install(){if(!document.head)return false;const l=document.createElement('link');l.rel='preload';l.as='image';l.fetchPriority='high';
        l.href=ref.url;if(ref.srcset)l.imageSrcset=ref.srcset;if(ref.sizes)l.imageSizes=ref.sizes;document.head.prepend(l);return true;}
      if(!install()){const observer=new MutationObserver(()=>{if(install())observer.disconnect();});observer.observe(document,{subtree:true,childList:true});}
    },{early:mode==='early-hero'||mode==='first-then-rest',ref:reference});
    const response=await p.goto(origin+path,{waitUntil:'load',timeout:85000});assert.equal(response.status(),200);
    await p.waitForTimeout(1400);
    const data=await p.evaluate(({ref,deferred})=>{
      const e=window.observedLcp, nav=performance.getEntriesByType('navigation')[0];const r=e?.url?performance.getEntriesByName(e.url).find(x=>x.entryType==='resource'):null;
      const imgs=[...document.querySelectorAll('img')];const key=ref?.url||e?.url;const hero=imgs.find(i=>i.currentSrc===key);
      const all=[...new Set(imgs.map(i=>i.getAttribute('src')).filter(Boolean))].sort();
      const deferredViews=imgs.filter(i=>deferred.includes(i.currentSrc)).map(i=>{const b=i.getBoundingClientRect();return {url:i.currentSrc,loaded:i.complete&&i.naturalWidth>0,inInitialViewport:b.width>0&&b.height>0&&b.right>0&&b.left<innerWidth&&b.top<innerHeight&&b.bottom>0};});
      return {entry:e,rt:r?{start:Math.round(r.startTime),end:Math.round(r.responseEnd)}:null,ttfb:Math.round(nav.responseStart),cls:window.observedCls,
        heading:document.querySelector('h1')?.textContent?.trim(),heroLoaded:!!(hero?.complete&&hero?.naturalWidth),visibleDeferred:deferredViews.filter(d=>d.inInitialViewport).length,
        loadedDeferred:new Set(deferredViews.filter(d=>d.loaded).map(d=>d.url)).size,all};
    },{ref:reference,deferred:select});
    const row={path,width,mode,round,entry:data.entry,rt:data.rt,lcp:data.entry?.at,ttfb:data.ttfb,cls:data.cls,heading:data.heading,heroLoaded:data.heroLoaded,
      publicImagesDigest:createHash('sha256').update(JSON.stringify(data.all)).digest('hex'),visibleDeferred:data.visibleDeferred,
      loadedDeferred:data.loadedDeferred,held,releaseReason,failedHeld:select.filter(url=>[...network.values()].some(e=>e.url===url)&&!finished.has(url)),
      heroRequests:[...network.values()].filter(r=>r.url===(reference?.url??data.entry?.url)).length,errors};
    if(mode!=='discover'){assert.ok(row.lcp>0);assert.ok(row.heroLoaded);assert.deepEqual(row.errors,[]);}
    return row;
  }finally{clearTimeout(timer);await release('cleanup');await ctx.close();}
}
try{
  assert.equal(await revision(),sha);
  for(const path of pathGroups[group]){
    for(const width of (group==='primary'?[390,360]:[390])){
      const observed=await observe(path,width,'discover',0,null);
      assert.equal(observed.entry?.tag,'IMG');assert.ok(observed.entry?.url);
      report.discoveries.push(observed);
      const modes=group==='primary'?['live','early-hero','first-then-rest']:['live','early-hero'];
      const rounds=width===390?4:3;
      for(let n=0;n<rounds;n++){
        const order=[...modes.slice(n%modes.length),...modes.slice(0,n%modes.length)];
        for(const mode of order){
          try{const row=await observe(path,width,mode,n+1,observed.entry);report.rows.push(row);console.log(path,width,mode,n+1,row.lcp,row.held,row.heroRequests);}
          catch(e){report.failures.push({path,width,n,mode,error:e.message.slice(0,320)});}
        }
      }
      await writeFile(out+'/evidence.json',JSON.stringify(report));
    }
  }
  assert.equal(await revision(),sha);report.complete=true;
}finally{await writeFile(out+'/evidence.json',JSON.stringify(report,null,2));await browser.close();}
assert.deepEqual(report.failures,[]);
