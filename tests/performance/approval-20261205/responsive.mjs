import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin='https://thefeya.com', sha='6b656aaa381b199602aab7e182e14ddf8b015110';
const group=process.argv[2], out='runtime-results/responsive-'+group;
const pathGroups={home:['/'], shoulder:['/collections/shoulder-armor']};
const report={sha,group,discoveries:[],rows:[],failures:[]};
const browser=await chromium.launch({channel:'chrome',headless:true});report.browser=browser.version();
await mkdir(out,{recursive:true});
const revision=async()=>fetch(origin+'/api/production-revision',{cache:'no-store'}).then(r=>r.json()).then(j=>j.sha);

async function observe(path,width,mode,round,reference) {
  const ctx=await browser.newContext({viewport:{width,height:width===360?800:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',serviceWorkers:'block'});
  const p=await ctx.newPage(), c=await ctx.newCDPSession(p);
  const errors=[],pending=new Map(),network=new Map(),finished=new Set(),select=reference?.deferUrls??[];
  const rewrites=new Map(Object.entries(reference?.responsive??{}));
  let releaseReason=null,held=0,timer;
  const rewritten=[];
  const requestUrlById=new Map();
  const carry=(id)=>{
    const original=requestUrlById.get(id);
    const target=mode==='mobile-sources'?rewrites.get(original):null;
    if(target)rewritten.push({original,target});
    return c.send('Fetch.continueRequest',{requestId:id,...(target?{url:target}:{})}).catch(()=>{});
  };
  async function release(reason){if(releaseReason)return;releaseReason=reason;const ids=[...pending.keys()];pending.clear();await Promise.allSettled(ids.map(carry));}
  try{
    await c.send('Network.enable');await c.send('Network.setCacheDisabled',{cacheDisabled:true});
    await c.send('Emulation.setCPUThrottlingRate',{rate:4});
    await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
    p.on('pageerror',e=>errors.push(e.message));
    c.on('Network.requestWillBeSent',e=>network.set(e.requestId,{url:e.request.url,priority:e.request.initialPriority,type:e.type}));
    c.on('Network.loadingFinished',e=>{const r=network.get(e.requestId);if(!r)return;finished.add(r.url);if(reference&&(r.url===reference.url||r.url===rewrites.get(reference.url)))void release('hero downloaded');});
    if(reference){
      c.on('Fetch.requestPaused',e=>{
        requestUrlById.set(e.requestId,e.request.url);
        if(select.includes(e.request.url)&&!releaseReason){pending.set(e.requestId,e.request.url);held++;}else void carry(e.requestId);
      });
      await c.send('Fetch.enable',{patterns:[{urlPattern:'*',resourceType:'Image',requestStage:'Request'}]});
    }
    if(reference){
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
    },{early:!!reference,ref:reference});
    const response=await p.goto(origin+path,{waitUntil:'load',timeout:85000});assert.equal(response.status(),200);
    await p.waitForTimeout(1400);
    const data=await p.evaluate(({ref,deferred})=>{
      const e=window.observedLcp, nav=performance.getEntriesByType('navigation')[0];const r=e?.url?performance.getEntriesByName(e.url).find(x=>x.entryType==='resource'):null;
      const imgs=[...document.querySelectorAll('img')];const key=ref?.url||e?.url;const hero=imgs.find(i=>i.currentSrc===key||i.currentSrc===ref?.url);
      const all=[...new Set(imgs.map(i=>i.getAttribute('src')).filter(Boolean))].sort();
      function onScreen(el){
        const rect=el.getBoundingClientRect();
        if(rect.width<4||rect.height<4||rect.right<=0||rect.left>=innerWidth||rect.bottom<=0||rect.top>=innerHeight)return false;
        for(let n=el;n;n=n.parentElement){const css=getComputedStyle(n);if(css.visibility==='hidden'||css.display==='none'||+css.opacity<0.05)return false;}
        return true;
      }
      const net=performance.getEntriesByType('resource');
      const visible=new Set(imgs.filter(onScreen).map(i=>i.currentSrc).filter(Boolean));
      const visibleEnd=Math.round(Math.max(0,...net.filter(v=>visible.has(v.name)).map(v=>v.responseEnd)));
      const candidates=[...new Set(imgs.map(i=>i.currentSrc).filter(src=>src&&src.startsWith(location.origin+'/')&&src!==key&&!visible.has(src)&&net.some(r=>r.name===src&&r.startTime<(window.observedLcp?.at??Infinity))))];
      const responsive={};
      const eligible=/^\/editorial\/(home-couture|shoulder-hero-preview)\/[^/]+\.webp$/;
      for(const img of imgs){
        if(!img.currentSrc||img.naturalWidth<1)continue;
        const u=new URL(img.currentSrc), width=img.getBoundingClientRect().width;
        if(u.origin!==location.origin||!eligible.test(u.pathname)||width<=0)continue;
        const minWidth=img.closest('[data-collection]')?innerWidth*.65:0;
        const pixels=Math.ceil(Math.max(minWidth,width)*devicePixelRatio);
        const bucket=[256,384,640,750,828,1080].find(x=>x>=pixels);
        if(!bucket||bucket>=img.naturalWidth)continue;
        const dest=new URL('/_next/image',location.origin);
        dest.searchParams.set('url',u.pathname);dest.searchParams.set('w',String(bucket));dest.searchParams.set('q','75');
        if(u.searchParams.has('dpl'))dest.searchParams.set('dpl',u.searchParams.get('dpl'));
        responsive[img.currentSrc]=dest.href;
      }
      const mainResource=net.find(y=>y.name===ref?.url||y.name===ref?.responsive?.[ref?.url]||y.name===e?.url);
      const measuredImages=net.filter(y=>y.initiatorType==='img'||imgs.some(i=>i.currentSrc===y.name));
      const deferredViews=imgs.filter(i=>deferred.includes(i.currentSrc)).map(i=>{const b=i.getBoundingClientRect();return {url:i.currentSrc,loaded:i.complete&&i.naturalWidth>0,inInitialViewport:b.width>0&&b.height>0&&b.right>0&&b.left<innerWidth&&b.top<innerHeight&&b.bottom>0};});
      return {entry:e,visibleEnd,candidates,responsive,heroBytes:mainResource?.encodedBodySize,imageBytes:measuredImages.reduce((n,x)=>n+x.encodedBodySize,0),heroRatio:hero?hero.naturalWidth/hero.naturalHeight:null, rt:r?{start:Math.round(r.startTime),end:Math.round(r.responseEnd)}:null,ttfb:Math.round(nav.responseStart),cls:window.observedCls,
        heading:document.querySelector('h1')?.textContent?.trim(),heroLoaded:!!(hero?.complete&&hero?.naturalWidth),visibleDeferred:deferredViews.filter(d=>d.inInitialViewport).length,
        loadedDeferred:new Set(deferredViews.filter(d=>d.loaded).map(d=>d.url)).size,all};
    },{ref:reference,deferred:select});
    const row={path,width,mode,round,entry:data.entry,rt:data.rt,lcp:data.entry?.at,ttfb:data.ttfb,cls:data.cls,heading:data.heading,heroLoaded:data.heroLoaded,
      visibleEnd:data.visibleEnd, imageBytes:data.imageBytes,heroBytes:data.heroBytes,heroRatio:data.heroRatio, variants:mode==='discover'?data.responsive:undefined, rewritten, offscreenCandidates:data.candidates.length,deferUrls:mode==='discover'?data.candidates:undefined,publicImagesDigest:createHash('sha256').update(JSON.stringify(data.all)).digest('hex'),visibleDeferred:data.visibleDeferred,
      loadedDeferred:data.loadedDeferred,held,releaseReason,failedHeld:select.filter(url=>[...network.values()].some(e=>e.url===url)&&!finished.has(url)),
      heroRequests:[...network.values()].filter(r=>r.url===(reference?.url??data.entry?.url)).length,errors};
    if(mode!=='discover'){assert.ok(row.lcp>0);assert.ok(row.heroLoaded);assert.deepEqual(row.errors,[]);if(mode==='mobile-sources')assert.ok(rewritten.length>0,'mobile source rewrite must take place');}
    return row;
  }finally{clearTimeout(timer);await release('cleanup');await ctx.close();}
}
try{
  assert.equal(await revision(),sha);
  for(const path of pathGroups[group]){
    for(const width of [390]){
      const observed=await observe(path,width,'discover',0,null);
      assert.equal(observed.entry?.tag,'IMG');assert.ok(observed.entry?.url);
      report.discoveries.push(observed);
      const allowed={};const variantProbe=[];
      for(const [original,target] of Object.entries(observed.variants)){
        const res=await fetch(target,{headers:{accept:'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'}});
        const bytes=(await res.arrayBuffer()).byteLength;
        if(res.ok&&res.headers.get('content-type')?.startsWith('image/'))allowed[original]=target;
        variantProbe.push({original,target,status:res.status,bytes,type:res.headers.get('content-type')});
      }
      observed.variantProbe=variantProbe;
      const modes=['scheduled','mobile-sources'];
      const rounds=4;
      for(let n=0;n<rounds;n++){
        const order=[...modes.slice(n%modes.length),...modes.slice(0,n%modes.length)];
        for(const mode of order){
          try{const row=await observe(path,width,mode,n+1,{...observed.entry,deferUrls:observed.deferUrls,responsive:allowed});report.rows.push(row);console.log(path,width,mode,n+1,row.lcp,row.held,row.heroRequests);}
          catch(e){report.failures.push({path,width,n,mode,error:e.message.slice(0,320)});}
        }
      }
      await writeFile(out+'/evidence.json',JSON.stringify(report));
    }
  }
  assert.equal(await revision(),sha);report.complete=true;
}finally{await writeFile(out+'/evidence.json',JSON.stringify(report,null,2));await browser.close();}
assert.deepEqual(report.failures,[]);
