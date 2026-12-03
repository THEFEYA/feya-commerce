import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const origin='https://thefeya.com', expected=process.env.EXPECTED_RELEASE;
const revision=async()=>fetch(origin+'/api/production-revision',{cache:'no-store'}).then(r=>r.json()).then(v=>v.sha);
assert.match(expected,/^[a-f\d]{40}$/);assert.equal(await revision(),expected);
const routes={shop:'/shop',home:'/',collection:'/collections/shoulder-armor',pdp:'/shop/apocalyptic-warrior-men-s-costume-burning-man-gold-armor-outfit-rave-festival-fashion-steampunk-leather-shoulders-futuristic-dune-wear-4348580005'};
const report={expected,samples:[],started:new Date().toISOString()};const browser=await chromium.launch({channel:'chrome',headless:true});report.chrome=browser.version();
async function visit(key,width,journey){
  const mobile=width<640;const ctx=await browser.newContext({viewport:{width,height:width===360?800:width===390?844:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,locale:'en-US',serviceWorkers:'block'});
  try{
    const p=await ctx.newPage();p.setDefaultTimeout(15000);const cdp=await ctx.newCDPSession(p),errors=[];p.on('pageerror',e=>errors.push(e.message));await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});if(mobile){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});}
    await p.addInitScript(()=>{
      window.vitals={lcp:0,cls:0,events:{}};let first=0,last=0,value=0;new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;if(!last||e.startTime-last>=1000||e.startTime-first>=5000){first=e.startTime;value=0}last=e.startTime;value+=e.value;window.vitals.cls=Math.max(value,window.vitals.cls)}}).observe({type:'layout-shift',buffered:true});
      new PerformanceObserver(list=>{for(const e of list.getEntries()){window.vitals.lcp=Math.round(e.startTime);window.vitals.element=e.element?.tagName??null;window.vitals.consentLcp=Boolean(e.element?.closest('aside[aria-label="Analytics privacy choice"]'));}}).observe({type:'largest-contentful-paint',buffered:true});
      if(PerformanceObserver.supportedEntryTypes.includes('event'))new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)window.vitals.events[e.interactionId]=Math.max(e.duration,window.vitals.events[e.interactionId]??0)}).observe({type:'event',buffered:true,durationThreshold:16});
    });
    const r=await p.goto(origin+routes[key],{waitUntil:'load',timeout:70000});assert.equal(r.status(),200);await p.locator('h1').first().waitFor({state:'attached'});if(key==='shop')await p.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1300);
    const initial=await p.evaluate(()=>({...window.vitals,events:undefined,ttfb:Math.round(performance.getEntriesByType('navigation')[0].responseStart)}));assert.ok(initial.lcp>0);
    if(journey){
      const consent=p.locator('aside[aria-label="Analytics privacy choice"]');await consent.getByRole('button',{name:'Decline',exact:true}).click();await consent.waitFor({state:'hidden'});
      if(key==='shop'){
        const surface=mobile?p.locator('aside').filter({has:p.getByRole('button',{name:'Close filters',exact:true})}):p.getByTestId('filter-sidebar');if(mobile)await p.getByRole('button',{name:'Filters',exact:true}).click();
        const gold=surface.getByRole('button',{name:'Filter color: Gold',exact:true});if(!await gold.isVisible())await surface.getByRole('button',{name:/^Color$/i}).first().click();await gold.click();if(mobile)await surface.getByRole('button',{name:'View 64 pieces',exact:true}).click();
        await p.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();await p.getByText('Show 20 more',{exact:true}).click();await p.getByText('Showing 40 of 64 pieces',{exact:true}).waitFor();await p.getByRole('button',{name:'Clear all',exact:true}).first().click();await p.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
      }else if(key==='pdp'&&mobile){const button=p.getByRole('button',{name:'Additional information',exact:true});await button.click();await p.locator('#description #shipping').waitFor();await button.click();await p.locator('#description #shipping').waitFor({state:'hidden'});}
      await p.waitForTimeout(450);
    }
    const timings=await p.evaluate(()=>Object.values(window.vitals.events));assert.deepEqual(errors,[]);const h=await r.allHeaders();return {key,width,journey,...initial,eventCount:timings.length,maxObservedInteractionMs:timings.length?Math.max(...timings):null,cache:h['x-vercel-cache'],pop:h['x-vercel-id']?.split('::')[0]};
  }finally{await ctx.close()}
}
try{
  const cases=[['shop',360,true],['shop',390,true],['shop',1440,true],['home',1440,false],['home',390,false],['collection',390,false],['pdp',390,true]];
  for(let n=1;n<=3;n++)for(const [key,w,j] of (n%2?cases:[...cases].reverse())){const row=await visit(key,w,j);report.samples.push(row);console.log('STORE_FINAL',key,w,n,row.lcp,row.cls,row.maxObservedInteractionMs)}assert.equal(await revision(),expected);report.complete=true;
}finally{await mkdir('runtime-results/storefront-final',{recursive:true});await writeFile('runtime-results/storefront-final/evidence.json',JSON.stringify(report,null,2));await browser.close()}
