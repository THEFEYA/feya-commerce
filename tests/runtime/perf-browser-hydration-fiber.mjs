// Diagnostic only. One exact-build public navigation, no commerce or consent.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin='https://thefeya.com',sha='a753ca1b6189d75d39b3a0bde4bd88092866928b',deployment='dpl_Fzs3XcMwoujUcdC8VST9PmMKqf87';
const path='/shop/gold-futuristic-armor-set-choker-collar-shoulder-armor-and-arm-bracers-performance-outfit-4511817111';
const chunk='/_next/static/immutable/chunks/0idm_o00lk0gu.js';
const report={contract:'feya_react_hydration_fiber_diagnostic_v1',sha,deployment,path,breakpoints:[],pageErrors:[],startedAt:new Date().toISOString()};
let browser;
await mkdir('runtime-results',{recursive:true});
try{
 assert.equal(process.env.GITHUB_REF,'refs/heads/perf/browser-public-baseline-20261203');
 const rev=async()=>{const r=await fetch(origin+'/api/production-revision',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});assert.equal(r.status,200);const j=await r.json();assert.equal(j.sha,sha);assert.equal(j.production,true);};
 await rev();
 const js=await fetch(origin+chunk,{redirect:'error',signal:AbortSignal.timeout(15000)});assert.equal(js.status,200);
 const source=await js.text();const marker='function rJ(e){var t=Error(u(418';
 const offset=source.indexOf(marker);assert.ok(offset>=0&&source.indexOf(marker,offset+1)<0);
 const prefix=source.slice(0,offset+'function rJ(e){'.length);
 const lineNumber=prefix.split('\n').length-1,columnNumber=prefix.split('\n').at(-1).length;
 browser=await chromium.launch({headless:true,...(process.env.FEYA_TEST_BROWSER_CHANNEL==='chrome'?{channel:'chrome'}:{})});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage(),cdp=await context.newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.setBlockedURLs',{urls:['*://*/api/checkout*','*://*/api/payments/*','*://*/api/commerce/quote*','*://*/api/partner/seller-online*','*://*.paypal.com/*','*://*.paypalobjects.com/*','*://*.google-analytics.com/*','*://*.googletagmanager.com/*']});
 await cdp.send('Debugger.enable');
 const bp=await cdp.send('Debugger.setBreakpointByUrl',{urlRegex:'^https://thefeya\\.com'+chunk.replaceAll('.','\\.')+'(?:\\?.*)?$',lineNumber,columnNumber});
 report.breakpoint={lineNumber,columnNumber};
 function cutError(s){return String(s||'').replace(/[A-Za-z0-9_-]{80,}/g,'[long-value]').slice(0,500);}
 cdp.on('Debugger.paused',async event=>{
  try{
   if(event.hitBreakpoints?.includes(bp.breakpointId)&&report.breakpoints.length<4){
    const frame=event.callFrames[0];
    const v=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,returnByValue:true,silent:true,expression:`(()=>{
      const cut=s=>typeof s==='string'?s.slice(0,180):null;
      const desc=n=>n?{nodeType:n.nodeType,tag:n.nodeName,id:cut(n.id),cls:cut(n.getAttribute?.('class')),testid:cut(n.getAttribute?.('data-testid')),comment:n.nodeType===8?cut(n.nodeValue):null,text:n.nodeType===3?cut(n.nodeValue):null}:null;
      const fiber=f=>f?{tag:f.tag,type:typeof f.type==='string'?f.type:(f.type?.displayName||f.type?.name||null),key:cut(f.key),expectedClass:cut(f.memoizedProps?.className),expectedTestid:cut(f.memoizedProps?.['data-testid']),state:desc(f.stateNode?.nodeType?f.stateNode:null)}:null;
      const chain=[];for(let f=e;f&&chain.length<14;f=f.return)chain.push(fiber(f));
      const siblings=[];for(let n=rq;n&&siblings.length<5;n=n.nextSibling)siblings.push(desc(n));
      return{fiber:chain,remainingNode:desc(rq),remainingParent:desc(rq?.parentNode),remainingSiblings:siblings,hydrationParent:fiber(rW)};
    })()`});
    if(v.exceptionDetails)report.breakpoints.push({evaluation:'failed',description:cutError(v.exceptionDetails.text)});
    else report.breakpoints.push(v.result.value);
    console.log('FEYA_HYDRATION_BREAKPOINT '+JSON.stringify(report.breakpoints.at(-1)));
   }
  }catch(e){report.breakpoints.push({error:cutError(e.message)});}
  finally{await cdp.send('Debugger.resume').catch(()=>{});}
 });
 page.on('pageerror',e=>report.pageErrors.push(cutError(e.message)));
 const nav=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:45000});assert.equal(nav?.status(),200);
 const html=await nav.text();assert.equal(html.match(/<html\b[^>]*\bdata-dpl-id=["']([^"']+)["']/i)?.[1],deployment);
 await page.locator('[data-testid="product-page"]').waitFor({timeout:45000});await new Promise(r=>setTimeout(r,3500));
 report.cards=await page.locator('a[data-testid^="product-card-"]').count();assert.equal(report.cards,4);
 await rev();
 report.status='complete';
 console.log('FEYA_HYDRATION_SUMMARY '+JSON.stringify({breakpoints:report.breakpoints.length,errors:report.pageErrors,cards:report.cards}));
}catch(e){report.status='fail';report.error=String(e?.message||e).slice(0,500);process.exitCode=1;console.error(report.error);}
finally{await browser?.close();report.finishedAt=new Date().toISOString();await writeFile('runtime-results/browser-hydration-fiber.json',JSON.stringify(report,null,2)+'\n');}
