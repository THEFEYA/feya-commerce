// Short-lived diagnostic branch. Both origins and deployment IDs are fixed.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const candidates = [
  {label:'baseline', origin:'https://feya-commerce-f2n97wgq4-alexs-projects-5419f9ec.vercel.app', id:'dpl_4BtAkPkJMGWjQZq2RZ6KP6NiE73h'},
  {label:'candidate', origin:'https://feya-commerce-51wu2zdjk-alexs-projects-5419f9ec.vercel.app', id:'dpl_GiFSWyV67bZf46RJzkJytu3NZmYN'},
];
const blocked = ['*://*/api/*','*://*.paypal.com/*','*://*.paypalobjects.com/*','*://*.google-analytics.com/*','*://*.googletagmanager.com/*'];
const channel = process.env.FEYA_TEST_BROWSER_CHANNEL;
assert.ok(!channel || channel==='chrome');
const report={browser:'',access:[],pages:[]};
const browser = await chromium.launch({headless:true,...(channel?{channel}:{})});
report.browser=browser.version();
async function setup(mobile) {
  const context=await browser.newContext({serviceWorkers:'block',viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,locale:'en-US'});
  const page=await context.newPage(), cdp=await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setBlockedURLs',{urls:blocked});
  if(mobile){
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
  }
  return {context,page,cdp};
}
async function verify(nav,origin,path,id){
  assert.equal(nav?.status(),200);
  assert.equal(nav.url(),origin+path);
  assert.equal((await nav.text()).match(/<html\b[^>]*\bdata-dpl-id="([^"]+)"/i)?.[1],id);
}
async function measure(candidate,path,round){
  const mobile=path==='/shop', {context,page}=await setup(mobile);
  try{
    await context.addInitScript(()=>{
      window.lab={cls:0,lcp:null};let start=0,last=0,total=0;
      new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;if(!total||e.startTime-last>=1000||e.startTime-start>=5000){start=e.startTime;total=0;}last=e.startTime;total+=e.value;window.lab.cls=Math.max(window.lab.cls,total);}}).observe({type:'layout-shift',buffered:true});
      new PerformanceObserver(list=>{for(const e of list.getEntries()){const r=performance.getEntriesByName(e.url).at(-1);window.lab.lcp={ms:e.startTime,tag:e.element?.tagName,loading:e.element?.getAttribute('loading'),priority:e.element?.getAttribute('fetchpriority'),start:r?.startTime,end:r?.responseEnd};}}).observe({type:'largest-contentful-paint',buffered:true});
    });
    for(const mode of ['cold','warm']){
      const nav=mode==='cold'?await page.goto(candidate.origin+path,{waitUntil:'domcontentloaded',timeout:45000}):await page.reload({waitUntil:'domcontentloaded',timeout:45000});
      await verify(nav,candidate.origin,path,candidate.id);
      await page.locator('a[data-testid^="product-card-"]').first().waitFor({state:'attached'});
      await page.waitForTimeout(3500);
      const row=await page.evaluate(()=>({...window.lab,ttfb:performance.getEntriesByType('navigation')[0].responseStart,cards:document.querySelectorAll('a[data-testid^="product-card-"]').length}));
      assert.equal(row.cards,mobile?20:8); assert.ok(row.lcp?.ms>0);
      const result={candidate:candidate.label,path,round,mode,edge:nav.headers()['x-vercel-id']?.split('::')[0],cache:nav.headers()['x-vercel-cache']||null,...row};
      report.pages.push(result);console.log('PAGE_AB',JSON.stringify(result));
    }
  }finally{await context.close();}
}
try{
  for(const candidate of candidates){
    const response=await fetch(candidate.origin+'/shop',{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(12000)});
    report.access.push({label:candidate.label,status:response.status});
  }
  console.log('PREVIEW_ACCESS',JSON.stringify(report.access));
  if(report.access.every(x=>x.status===200)){
    for(let round=0;round<4;round++){
      for(const path of ['/','/shop']){
        for(const candidate of round%2?[...candidates].reverse():candidates){await measure(candidate,path,round);}
      }
    }
  }
}finally{
  await browser.close();await mkdir('runtime-results',{recursive:true});
  await writeFile('runtime-results/matched-preview-pages.json',JSON.stringify(report,null,2)+'\n');
}
