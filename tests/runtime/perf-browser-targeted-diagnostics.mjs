// Diagnostic branch only. No credentials, payments, consent, load tests or cache purge.
// Cold/warm refers to the browser HTTP cache, not the CDN/data cache.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='https://thefeya.com';
const expectedSha='a753ca1b6189d75d39b3a0bde4bd88092866928b';
const expectedDeployment='dpl_Fzs3XcMwoujUcdC8VST9PmMKqf87';
const routes=[
 {path:'/',minCards:8,kind:'home'},
 {path:'/shop',minCards:20,kind:'shop'},
 {path:'/shop/gold-futuristic-armor-set-choker-collar-shoulder-armor-and-arm-bracers-performance-outfit-4511817111',minCards:4,kind:'pdp'},
];
const profiles=[
 {name:'desktop',viewport:{width:1440,height:900},deviceScaleFactor:1,isMobile:false,hasTouch:false,cpu:1,network:null},
 {name:'mobile-emulated',viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,cpu:4,network:{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'}},
];
const report={contract:'feya_targeted_browser_diagnostics_v1',origin,expectedSha,expectedDeployment,startedAt:new Date().toISOString(),profiles,routes:routes.map(r=>r.kind),samples:[],limits:{maxDocumentNavigations:3,settleMsAfterContent:4000,perNavigationTimeoutMs:45000,concurrency:1},limitations:['Three targeted cold navigations, not a population or field CWV. Browser location is the GitHub-hosted runner; inspect edge header, not a buyer geography assertion.','Cold/warm browser cache only; CDN cache is observed separately and never purged. Mobile is emulation, no user interactions or INP claim.','Telemetry/payment endpoints blocked through CDP; no Playwright route interception (would disable HTTP cache). Third-party media/fonts otherwise allowed. No consent or personal data.','LCP and CLS sampled during a bounded observation window, not finalized user-session metrics.']};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function revision(){
 const r=await fetch(origin+'/api/production-revision',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{accept:'application/json'}});
 assert.equal(r.status,200);const j=await r.json();assert.equal(j.contract,'feya_production_revision_v1');assert.equal(j.production,true);assert.equal(j.sha,expectedSha,'Production revision changed; abort rather than mix builds');return j.sha;
}
await mkdir('runtime-results',{recursive:true});
let browser;
try{
 assert.equal(process.env.GITHUB_REF,'refs/heads/perf/browser-public-baseline-20261203');
 report.preflightSha=await revision();
 const channel=process.env.FEYA_TEST_BROWSER_CHANNEL;
 assert.ok(channel===undefined||channel==='chrome');
 browser=await chromium.launch({headless:true,...(channel?{channel}:{})});
 report.browser=browser.version();
 for(const profile of profiles){
  for(const route of routes){
   if(profile.name==='desktop'&&route.kind!=='home'||profile.name==='mobile-emulated'&&route.kind==='home')continue;
   const context=await browser.newContext({viewport:profile.viewport,deviceScaleFactor:profile.deviceScaleFactor,isMobile:profile.isMobile,hasTouch:profile.hasTouch,serviceWorkers:'block'});
   try{
    await context.addInitScript(()=>{
     const result={lcp:null,cls:0,longTasks:0,longTaskMs:0,shifts:[]};
     const rect=r=>r?{x:r.x,y:r.y,w:r.width,h:r.height}:null;
     const describe=n=>{if(!(n instanceof Element))return null;const p=n.closest('section,header,footer,main');
       return {tag:n.tagName,id:n.id||null,testid:n.getAttribute('data-testid'),className:typeof n.className==='string'?n.className.slice(0,150):null,
         section:p?.getAttribute('aria-label')||p?.tagName||null,parent:n.parentElement?.tagName||null};};
     const asset=u=>{try{const x=new URL(u,location.origin);return x.origin+x.pathname;}catch{return null;}};
     Object.defineProperty(window,'__feyaLabVitals',{value:result});
     let sessionStart=0,lastShift=0,sessionValue=0;
     try{new PerformanceObserver(list=>{for(const entry of list.getEntries()){result.lcp={ms:entry.startTime,tag:entry.element?.tagName||null,image:Boolean(entry.url),size:entry.size,element:describe(entry.element),
       imagePath:entry.url?asset(entry.url):null,loading:entry.element?.getAttribute('loading'),fetchPriority:entry.element?.getAttribute('fetchpriority'),
       resource:entry.url?performance.getEntriesByName(entry.url).map(x=>({start:x.startTime,request:x.requestStart,responseStart:x.responseStart,end:x.responseEnd,encoded:x.encodedBodySize})).at(-1)||null:null};}}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
     try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;if(sessionValue>0&&e.startTime-lastShift<1000&&e.startTime-sessionStart<5000)sessionValue+=e.value;else{sessionStart=e.startTime;sessionValue=e.value;}lastShift=e.startTime;result.cls=Math.max(result.cls,sessionValue);
       if(result.shifts.length<30)result.shifts.push({ms:e.startTime,value:e.value,sources:(e.sources||[]).map(s=>({node:describe(s.node),previous:rect(s.previousRect),current:rect(s.currentRect)}))});}}).observe({type:'layout-shift',buffered:true});}catch{}
     try{new PerformanceObserver(list=>{for(const e of list.getEntries()){result.longTasks++;result.longTaskMs+=e.duration;}}).observe({type:'longtask',buffered:true});}catch{}
    });
    const page=await context.newPage(),cdp=await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:false});
    await cdp.send('Network.setBlockedURLs',{urls:['*://*/api/checkout*','*://*/api/payments/*','*://*/api/commerce/quote*','*://*/api/partner/seller-online*','*://*.paypal.com/*','*://*.paypalobjects.com/*','*://*.google-analytics.com/*','*://*.googletagmanager.com/*']});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
    if(profile.network)await cdp.send('Network.emulateNetworkConditions',profile.network);
    let reqs=new Map(),errors=0,pageErrorDetails=[];
    cdp.on('Network.requestWillBeSent',e=>{reqs.set(e.requestId,{type:e.type||'Other',method:e.request.method,sameOrigin:e.request.url.startsWith(origin+'/'),rsc:new URL(e.request.url).searchParams.has('_rsc')||Object.keys(e.request.headers||{}).some(k=>k.toLowerCase()==='rsc'),path:new URL(e.request.url).pathname,initiator:e.initiator?.type||null,bytes:0});});
    cdp.on('Network.requestServedFromCache',e=>{const x=reqs.get(e.requestId);if(x)x.cache=true;});
    cdp.on('Network.responseReceived',e=>{const x=reqs.get(e.requestId);if(x){x.type=e.type||x.type;x.status=e.response.status;x.cache=Boolean(x.cache||e.response.fromDiskCache||e.response.fromPrefetchCache);}});
    cdp.on('Network.loadingFinished',e=>{const x=reqs.get(e.requestId);if(x){x.bytes=e.encodedDataLength||0;x.finished=true;}});
    cdp.on('Network.loadingFailed',e=>{const x=reqs.get(e.requestId);if(x){x.failed=true;x.blocked=Boolean(e.blockedReason);}});
    page.on('pageerror',error=>{
      errors++;
      const clean=s=>String(s||'').replace(/https?:\/\/[^\s)]+/g,u=>{try{const x=new URL(u);return x.origin+x.pathname;}catch{return '[url]';}}).replace(/[A-Za-z0-9_-]{80,}/g,'[long-value]').slice(0,1800);
      if(pageErrorDetails.length<8)pageErrorDetails.push({name:error.name,message:clean(error.message),stack:clean(String(error.stack||'').split('\n').slice(0,8).join('\n'))});
    });
    for(const mode of ['cold']){
     reqs=new Map();errors=0;pageErrorDetails=[];
     const nav=mode==='cold'?await page.goto(origin+route.path,{waitUntil:'domcontentloaded',timeout:45000}):await page.reload({waitUntil:'domcontentloaded',timeout:45000});
     assert.equal(nav?.status(),200);assert.equal(new URL(page.url()).origin,origin);assert.equal(new URL(page.url()).pathname,route.path);
     await page.waitForFunction(min=>document.querySelectorAll('a[data-testid^="product-card-"]').length>=min,route.minCards,{timeout:45000});
     await delay(4000);
     const browserMetrics=await page.evaluate(()=>{
      const n=performance.getEntriesByType('navigation')[0];
      const paints=Object.fromEntries(performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]));
      const resources=performance.getEntriesByType('resource');
      return {deployment:document.documentElement.getAttribute('data-dpl-id'),cards:document.querySelectorAll('a[data-testid^="product-card-"]').length,h1:Boolean(document.querySelector('h1')?.textContent?.trim()),invalid:/Product data is temporarily unavailable|Storefront catalog is temporarily unavailable|Product not found/.test(document.body.innerText),
        ttfbMs:n.responseStart-n.startTime,responseEndMs:n.responseEnd,domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd||null,
        documentEncodedBytes:n.encodedBodySize,documentDecodedBytes:n.decodedBodySize,documentTransferBytes:n.transferSize,fcpMs:paints['first-contentful-paint']??null,
        resourceEntries:resources.length,lcp:window.__feyaLabVitals?.lcp,cls:window.__feyaLabVitals?.cls,longTasks:window.__feyaLabVitals?.longTasks,longTaskMs:window.__feyaLabVitals?.longTaskMs,shifts:window.__feyaLabVitals?.shifts};
     });
     // React may remove the deployment attribute during hydration. Verify the
     // actual navigation response, not the subsequently mutated DOM.
     const rawHtml=await nav.text();
     const documentDeployment=rawHtml.match(/<html\b[^>]*\bdata-dpl-id=["']([^"']+)["']/i)?.[1]??null;
     const assetDeployments=[...new Set([...rawHtml.matchAll(/[?&](?:amp;)?dpl=(dpl_[A-Za-z0-9]+)/g)].map(m=>m[1]))];
     assert.ok(documentDeployment===expectedDeployment||(documentDeployment===null&&assetDeployments.length===1&&assetDeployments[0]===expectedDeployment),'Mixed or unexpected HTTP deployment identity');
     assert.ok(assetDeployments.every(id=>id===expectedDeployment),'Mixed deployment assets');
     browserMetrics.domDeployment=browserMetrics.deployment;
     browserMetrics.deployment=documentDeployment??assetDeployments[0];
     browserMetrics.deploymentProof=documentDeployment?'raw-html-attribute':'raw-html-asset-query';
     assert.equal(browserMetrics.invalid,false);assert.ok(browserMetrics.h1,'Missing route heading');
     const all=[...reqs.values()];const byType={};
     for(const x of all){const t=byType[x.type]??={requests:0,encodedNetworkBytes:0,cache:0,failed:0};t.requests++;t.encodedNetworkBytes+=x.bytes;if(x.cache)t.cache++;if(x.failed)t.failed++;}
     const unblockedWrites=all.filter(x=>!['GET','HEAD','OPTIONS'].includes(x.method)&&!x.blocked&&!x.failed);
     assert.equal(unblockedWrites.length,0,'Unexpected non-read browser request');
     const headers=nav.headers();
     const row={route:route.kind,profile:profile.name,browserCache:mode,cdnCache:headers['x-vercel-cache']||null,edge:headers['x-vercel-id']?.split('::')[0]||null,...browserMetrics,requests:all.length,encodedNetworkBytes:all.reduce((a,x)=>a+x.bytes,0),failed:all.filter(x=>x.failed&&!x.blocked).length,httpErrors:all.filter(x=>x.status>=400).length,blocked:all.filter(x=>x.blocked).length,servedFromBrowserCache:all.filter(x=>x.cache).length,byType,pageErrors:errors,pageErrorDetails,
       rscRequests:all.filter(x=>x.rsc).length,rscBytes:all.filter(x=>x.rsc).reduce((a,x)=>a+x.bytes,0),
       rscPaths:[...new Set(all.filter(x=>x.rsc&&x.sameOrigin).map(x=>x.path))].slice(0,30),
       otherFetchPaths:[...new Set(all.filter(x=>x.type==='Fetch'&&!x.rsc&&x.sameOrigin).map(x=>x.path))].slice(0,20)};
     report.samples.push(row);console.log('FEYA_BROWSER_DIAGNOSTIC '+JSON.stringify(row));await writeFile('runtime-results/browser-targeted-diagnostics.json',JSON.stringify(report,null,2)+'\n');
     await delay(1500);
    }
   }finally{await context.close();}
  }
 }
 report.postflightSha=await revision();assert.equal(report.samples.length,3);report.status='pass';
}catch(e){report.status='fail';report.error=String(e?.message||e).slice(0,500);process.exitCode=1;console.error(report.error);}
finally{await browser?.close();report.finishedAt=new Date().toISOString();await writeFile('runtime-results/browser-targeted-diagnostics.json',JSON.stringify(report,null,2)+'\n');}
