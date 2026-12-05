import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin = process.env.TEST_ORIGIN ?? 'https://thefeya.com';
const expected = process.env.EXPECTED_RELEASE;
assert.match(expected, /^[0-9a-f]{40}$/);
const profile = process.argv[2] ?? 'mobile';
const group = process.argv[3] ?? 'core';
const mobile = profile === 'mobile';
const baseWidth = Number(process.argv[4]) || (mobile ? 390 : 1440);
const out = 'runtime-results/performance-' + baseWidth;
const local = new URL(origin).hostname === '127.0.0.1';
await mkdir(out, {recursive:true});

const focus=['cyberpunk-outfits','carnival-costumes','rave-tops','festival-outfits','showgirl-costumes'];
const other={
  'collections-a':['shoulder-armor','costume-masks','festival-skirts','bodysuits','burning-man-outfits','costume-headpieces','performance-costumes'],
  'collections-b':['edc-outfits','mens-chest-harnesses','mens-rave-outfits','rave-outfits','go-go-dancer-outfits','cosplay-costumes'],
};
assert.ok(group==='core'||Object.hasOwn(other,group));
const selection=(group==='core'?focus:other[group]).map(slug=>'/collections/'+slug);
const controls=new Set(focus.slice(3).map(slug=>'/collections/'+slug));
const report = {profile, group, baseWidth, origin, selection, expected:local ? process.env.ABOUT_HEAD : expected,
  started:new Date().toISOString(), rows:[], failures:[]};
const browser = await chromium.launch({channel:'chrome',headless:true});
report.browser = browser.version();

async function publicRevision() {
  const res = await fetch('https://thefeya.com/api/production-revision', {cache:'no-store',signal:AbortSignal.timeout(15000)});
  assert.equal(res.status,200);
  return (await res.json()).sha;
}

function installObservers() {
  if(top!==self) return;
  const metric = window.feyaVitals = {lcp:0,cls:0,element:null};
  let first = 0, last = 0, value = 0;
  new PerformanceObserver(list=>{
    for (const e of list.getEntries()) {
      if(e.hadRecentInput) continue;
      if(!last || e.startTime-last>=1000 || e.startTime-first>=5000) {first=e.startTime;value=0;}
      last=e.startTime;value+=e.value;
      if(value>metric.cls) {
        metric.cls=value;
        metric.shiftTargets=(e.sources??[]).map(s=>s.node?.tagName+':'+String(s.node?.className??'').slice(0,85)).slice(0,4);
      }
    }
  }).observe({type:'layout-shift',buffered:true});
  new PerformanceObserver(list=>{
    for (const e of list.getEntries()) {
      const el=e.element;
      metric.lcp=Math.round(e.startTime);
      metric.element={tag:el?.tagName,alt:el?.getAttribute('alt')?.slice(0,110),
        label:el?.id || String(el?.className??'').slice(0,100), size:e.size,
        loading:el?.getAttribute('loading'),priority:el?.getAttribute('fetchpriority'),
        source:e.url||el?.currentSrc||null};
    }
  }).observe({type:'largest-contentful-paint',buffered:true});
}

function short(url) {
  if(!url) return null;
  try{
    const u=new URL(url), image=u.pathname==='/_next/image'?u.searchParams.get('url'):null;
    if(image) return image.split('?')[0]+' [w='+u.searchParams.get('w')+']';
    return u.host+u.pathname;
  }catch{return String(url).slice(0,200);}
}

async function visit(path,round) {
  const size={width:baseWidth,height:baseWidth===360?800:mobile?844:900};
  const ctx=await browser.newContext({viewport:size,deviceScaleFactor:mobile?2:1,isMobile:mobile,
    hasTouch:mobile,locale:'en-US',serviceWorkers:'block'});
  try {
    const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page);
    const responses=new Map(), failures=[],errors=[];
    page.on('pageerror',e=>errors.push(String(e.message).slice(0,220)));
    cdp.on('Network.responseReceived',e=>{
      responses.set(e.requestId,{url:e.response.url,kind:e.type,status:e.response.status,bytes:0});
      if(e.response.status>=400) failures.push({status:e.response.status,url:short(e.response.url),kind:e.type});
    });
    cdp.on('Network.loadingFinished',e=>{const r=responses.get(e.requestId);if(r)r.bytes=e.encodedDataLength;});
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    if(mobile) {
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,
        downloadThroughput:1600000/8,uploadThroughput:750000/8});
    }
    await page.addInitScript(installObservers);
    const res=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:65000});
    if(!res) throw Error('Navigation has no document response');
    let completed=true;
    try {await page.waitForLoadState('load',{timeout:30000});}catch {completed=false;}
    await page.waitForTimeout(mobile?1350:1000);
    const snap=await page.evaluate(()=>{
      const n=performance.getEntriesByType('navigation')[0];
      const m=window.feyaVitals,src=m.element?.source;
      const resource=src?performance.getEntriesByName(src).find(r=>r.entryType==='resource'):null;
      const cards=[...document.querySelectorAll('a[data-testid^="product-card-"]')];
      const first=cards[0]; const price=first?.querySelector('[data-testid^="card-price-"]');
      const eligible=[...document.querySelectorAll('img')].filter(el=>{const b=el.getBoundingClientRect();return b.width>20&&b.height>20&&b.bottom>0&&b.top<innerHeight&&b.right>0&&b.left<innerWidth;});
      const visible = eligible.filter(el=>{for(let node=el;node;node=node.parentElement){const css=getComputedStyle(node);if(css.display==='none'||css.visibility==='hidden'||Number(css.opacity)<0.05)return false;}return true;});
      const times=visible.map(el=>performance.getEntriesByName(el.currentSrc).filter(e=>e.entryType==='resource').at(-1)?.responseEnd??0);
      const mainImage=[...document.images].find(el=>el.currentSrc===src),rect=mainImage?.getBoundingClientRect();
      return {...m,visibleDone:Math.round(Math.max(0,...times)),paintedPhotos:visible.length,portraitRequests:src?performance.getEntriesByName(src).filter(e=>e.entryType==='resource').length:0,rect:rect?[rect.x,rect.y,rect.width,rect.height].map(v=>Math.round(v*10)/10):null,ttfb:Math.round(n.responseStart),fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime??0),
        title:document.title,h1:document.querySelector('h1')?.textContent?.trim().slice(0,160)??null,
        canonical:document.querySelector('link[rel="canonical"]')?.href,robots:document.querySelector('meta[name="robots"]')?.content,
        ready:n.loadEventEnd>0,domMs:Math.round(n.domContentLoadedEventEnd),loadMs:Math.round(n.loadEventEnd),
        capturedAt:Math.round(performance.now()),cards:cards.length,firstPrice:price?.textContent?.trim()??null,
        visibleImages:eligible.length,brokenVisibleImages:eligible.filter(i=>i.complete&&!i.naturalWidth).map(i=>i.currentSrc).slice(0,7),
        lcpResource:resource?{start:Math.round(resource.startTime),end:Math.round(resource.responseEnd),initiator:resource.initiatorType}:null};
    });
    const detail=[...responses.values()],url=snap.element?.source;
    const entry=url?detail.find(r=>r.url===url):null;
    if(snap.element)snap.element.source=short(url);
    const bytes={};for(const r of detail)bytes[r.kind]=(bytes[r.kind]??0)+r.bytes;
    const headers=await res.allHeaders();
    return {path,round,...snap,completed,status:res.status(),finalPath:new URL(page.url()).pathname,
      cache:headers['x-vercel-cache']??null,pop:headers['x-vercel-id']?.split('::')[0],lcpBytes:entry?.bytes??null,
      bytes,transferred:Object.values(bytes).reduce((sum,b)=>sum+b,0),requests:detail.length,
      largest:detail.filter(r=>r.bytes>0).sort((a,b)=>b.bytes-a.bytes).slice(0,6).map(r=>[r.kind,short(r.url),r.bytes]),
      errors,failures};
  }finally{await ctx.close();}
}

try {
  if(!local) {report.startSha=await publicRevision();assert.equal(report.startSha,expected);}
  for(let round=1;round<=(group==='core'?5:3);round++) {
    const shift=(round-1)%selection.length;
    const paths=[...selection.slice(shift),...selection.slice(0,shift)];
    for(const path of paths) {
      try{
        if(round>3&&controls.has(path))continue;
        const row=await visit(path,round);report.rows.push(row);
        assert.equal(row.status,200);assert.equal(row.finalPath,path);assert.ok(row.completed&&row.lcp>0);assert.deepEqual(row.errors,[]);assert.deepEqual(row.failures,[]);assert.deepEqual(row.brokenVisibleImages,[]);
        console.log('FRAME',baseWidth,round,path,row.visibleDone,row.paintedPhotos,row.portraitRequests,row.lcpResource?.start,row.lcpResource?.end,row.fcp);
        console.log('METRIC',baseWidth,round,path,row.lcp,row.cls.toFixed(5),row.ttfb,row.lcpBytes,row.transferred,row.element?.source);
      }catch(e){const error=String(e.message).slice(0,300);report.failures.push({round,path,error});console.log('FAILED',profile,round,path,error);}
    }
    await writeFile(out+'/evidence.json',JSON.stringify(report));
    if(!local)assert.equal(await publicRevision(),expected);
  }
  if(!local)report.endSha=await publicRevision();
  report.complete=true;
}finally{
  await writeFile(out+'/evidence.json',JSON.stringify(report,null,2));await browser.close();
}
assert.equal(report.failures.length,0);
