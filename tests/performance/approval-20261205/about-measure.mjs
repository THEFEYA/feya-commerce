import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin = process.env.TEST_ORIGIN ?? 'https://thefeya.com';
const expected = 'ae344ef95aae3b2f0ccd42b72d8a53d95f179774';
const profile = process.argv[2] ?? 'mobile';
const group = process.argv[3] ?? 'core';
const mobile = profile === 'mobile';
const baseWidth = mobile ? 390 : 1440;
const out = 'runtime-results/performance-' + profile + '-' + group;
const about = group === 'about';
const aboutOrigins = (process.env.ABOUT_ORIGINS ?? origin).split(',');
const local = new URL(origin).hostname === '127.0.0.1';
await mkdir(out, {recursive:true});

const destinations = [
  'shoulder-armor', 'festival-outfits', 'costume-masks', 'festival-skirts',
  'bodysuits', 'burning-man-outfits', 'costume-headpieces', 'performance-costumes',
  'carnival-costumes', 'cyberpunk-outfits', 'edc-outfits', 'mens-chest-harnesses',
  'mens-rave-outfits', 'showgirl-costumes', 'rave-outfits', 'rave-tops',
  'go-go-dancer-outfits', 'cosplay-costumes'
];
const products = [
  'apocalyptic-warrior-men-s-costume-burning-man-gold-armor-outfit-rave-festival-fashion-steampunk-leather-shoulders-futuristic-dune-wear-4348580005',
  'festival-couple-costume-set-futuristic-rave-outfits-for-men-women-burning-man-wear-4488185754',
  'white-rave-outfit-festival-leather-shoulders-rave-open-skirt-cyber-punk-wear-burning-man-clothing-for-women-latex-armor-accessories-4343466307'
];
const supporting = ['/about','/cart','/events-performance','/style','/care','/shipping','/returns','/contact','/size-guide'];
const selection = group === 'collections-a' ? destinations.slice(0,9).map(s=>'/collections/'+s)
  : group === 'collections-b' ? destinations.slice(9).map(s=>'/collections/'+s)
  : group === 'about' ? ['/about']
  : ['/', '/shop', '/collections', ...products.map(s=>'/shop/'+s), ...supporting];
const report = {profile, group, origin, selection, expected:about ? process.env.ABOUT_HEAD : expected,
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

async function visit(path,round,address=origin) {
  const size={width:baseWidth,height:mobile?844:900};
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
    const res=await page.goto(address+path,{waitUntil:'domcontentloaded',timeout:65000});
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
      return {...m,ttfb:Math.round(n.responseStart),fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime??0),
        title:document.title,h1:document.querySelector('h1')?.textContent?.trim().slice(0,160)??null,
        canonical:document.querySelector('link[rel="canonical"]')?.href,robots:document.querySelector('meta[name="robots"]')?.content,
        ready:n.loadEventEnd>0,domMs:Math.round(n.domContentLoadedEventEnd),loadMs:Math.round(n.loadEventEnd),
        capturedAt:Math.round(performance.now()),cards:cards.length,firstPrice:price?.textContent?.trim()??null,
        visibleImages:eligible.length,brokenVisibleImages:eligible.filter(i=>i.complete&&!i.naturalWidth).map(i=>i.currentSrc).slice(0,7),
        lcpResource:resource?{start:Math.round(resource.startTime),end:Math.round(resource.responseEnd),initiator:resource.initiatorType}:null};
    });
    if(about) assert.ok(await page.locator('img[src*="about-three-models-approved-v1"]').count(), 'Expected approved three-model About hero');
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
  if(!about) {report.startSha=await publicRevision();assert.equal(report.startSha,expected);}
  for(let round=1;round<=3;round++) {
    const shift=Math.floor(selection.length/3)*(round-1);
    const paths=[...selection.slice(shift),...selection.slice(0,shift)];
    for(const path of paths) for(const address of (round%2 ? aboutOrigins : [...aboutOrigins].reverse())) {
      try{
        const row=await visit(path,round,address);row.variant=address;report.rows.push(row);
        console.log(profile,group,round,path,row.status,row.lcp,row.cls.toFixed(3),row.transferred);
      }catch(e){const error=String(e.message).slice(0,300);report.failures.push({round,path,error});console.log('FAILED',profile,round,path,error);}
    }
    await writeFile(out+'/evidence.json',JSON.stringify(report));
    if(!about)assert.equal(await publicRevision(),expected);
  }
  if(!about)report.endSha=await publicRevision();
  report.complete=true;
}finally{
  await writeFile(out+'/evidence.json',JSON.stringify(report,null,2));await browser.close();
}
assert.equal(report.failures.length,0);
