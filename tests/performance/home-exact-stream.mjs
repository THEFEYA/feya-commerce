import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir,writeFile} from 'node:fs/promises';
import {brotliCompressSync} from 'node:zlib';
import {chromium} from 'playwright';

const live='https://thefeya.com',expected='91ca4b6a0e3535c00a26420f98511da4c678b03a';
const rev=async()=>fetch(live+'/api/production-revision',{cache:'no-store'}).then(r=>r.json()).then(v=>v.sha);
assert.equal(await rev(),expected);const origin=await fetch(live+'/').then(r=>{assert.equal(r.status,200);return r.text()});assert.equal(await rev(),expected);
assert.ok(origin.includes('dpl_y3W65QLCbcviZwLSzLz9ZFpEosEM')&&origin.trimEnd().endsWith('</html>'));
assert.ok(origin.includes('min-h-[80vh]" aria-busy="true"'));const current=origin.replaceAll('min-h-[80vh]','min-h-screen');assert.ok(!current.includes('min-h-[80vh]'));
const parts={control:brotliCompressSync(Buffer.from(origin)),viewport:brotliCompressSync(Buffer.from(current))};
const cache=new Map();let variant='control';
const server=createServer(async(req,res)=>{
  try{
    if(req.method!=='GET'){res.writeHead(405);res.end();return}const path=new URL(req.url,'http://127.0.0.1');
    if(path.pathname==='/'){const b=parts[variant];res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-encoding':'br','content-length':b.length,'cache-control':'no-store'});res.end(b);return}
    if(!/^\/(?:_next\/|images?\/|fonts\/)/.test(path.pathname)&&!(/\.(?:woff2?|ttf|webp|svg|jpe?g|png|ico|avif)$/i.test(path.pathname))){res.writeHead(404);res.end();return}
    const url=live+path.pathname+path.search,key=url+'|'+(req.headers.accept??'');
    if(!cache.has(key)){assert.ok(cache.size<250);cache.set(key,(async()=>{const r=await fetch(url,{headers:{accept:req.headers.accept??'*/*'},signal:AbortSignal.timeout(30000)});const bytes=Buffer.from(await r.arrayBuffer());const type=r.headers.get('content-type')??'';const zipped=/(?:javascript|text\/css|json|svg)/.test(type);return {status:r.status,type,body:zipped?brotliCompressSync(bytes):bytes,zipped}})());}
    const v=await cache.get(key);res.writeHead(v.status,{'content-type':v.type,'content-length':v.body.length,'cache-control':'public,max-age=604800',...(v.zipped?{'content-encoding':'br'}:{})});res.end(v.body);
  }catch(e){if(!res.headersSent)res.writeHead(502);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true}),out='runtime-results/home-exact';const report={expected,chrome:browser.version(),samples:[],mode:'Canonical production Home document, one class changed in both HTML representations before parsing. Identical local transport and shared asset bytes. Warm-up excluded.'};
async function measure(label,profile,round){
  variant=label;const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'en-US',serviceWorkers:'block'});
  try{
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Network.setBlockedURLs',{urls:['*://*.google-analytics.com/*','*://*.googletagmanager.com/*','*://*.paypal.com/*']});
    if(profile==='desktop-network')await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:12000000/8,uploadThroughput:5000000/8});
    await page.addInitScript(()=>{window.result={cls:0,lcp:0,hero:null};let start=0,last=0,val=0;new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.hadRecentInput)continue;if(!last||e.startTime-last>=1000||e.startTime-start>=5000){start=e.startTime;val=0}last=e.startTime;val+=e.value;window.result.cls=Math.max(val,window.result.cls)}}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries()){window.result.lcp=Math.round(e.startTime);window.result.hero=Boolean(e.element?.closest('section[aria-label="Hero"]'))}}).observe({type:'largest-contentful-paint',buffered:true});});
    assert.equal((await page.goto(base+'/',{waitUntil:'load'})).status(),200);await page.locator('section[aria-label="Hero"] h1').waitFor();await page.locator('main > footer').waitFor({state:'attached'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(650);
    const r=await page.evaluate(()=>{const h=document.querySelector('section[aria-label="Hero"]'),im=h.querySelector('img'),n=performance.getEntriesByType('navigation')[0],rs=performance.getEntriesByName(im.currentSrc,'resource')[0];return {...window.result,image:im.currentSrc,ready:im.complete&&im.naturalWidth>0,imageStart:Math.round(rs?.startTime||0),imageEnd:Math.round(rs?.responseEnd||0),ttfb:Math.round(n.responseStart),hrefs:[...document.querySelectorAll('main footer a[href],main section a[href]')].map(a=>a.getAttribute('href')),h1:h.querySelector('h1').textContent}});
    assert.deepEqual(errors,[]);assert.ok(r.lcp>0&&r.ready&&r.imageEnd&&r.hrefs.length);r.links=createHash('sha256').update(JSON.stringify(r.hrefs)).digest('hex');delete r.hrefs;return {label,profile,round,...r};
  }finally{await ctx.close()}
}
const med=a=>{const s=[...a].sort((a,b)=>a-b);return(s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2};
try{
  for(const profile of ['desktop','desktop-network']){
    for(const label of ['control','viewport'])await measure(label,profile,0);
    for(let n=1;n<=8;n++)for(const label of n%2?['viewport','control']:['control','viewport']){const r=await measure(label,profile,n);report.samples.push(r);console.log('HOME_EXACT',r.profile,r.round,r.label,r.lcp,r.cls,r.imageStart,r.imageEnd)}
  }
  report.summary={};for(const profile of ['desktop','desktop-network']){const a=report.samples.filter(x=>x.profile===profile&&x.label==='control'),b=report.samples.filter(x=>x.profile===profile&&x.label==='viewport');assert.ok(a.every((r,i)=>r.links===b[i].links&&r.h1===b[i].h1&&r.image===b[i].image));report.summary[profile]={n:a.length,lcpBefore:med(a.map(x=>x.lcp)),lcpAfter:med(b.map(x=>x.lcp)),pairedLcp:med(b.map((r,i)=>r.lcp-a[i].lcp)),pairsSlower:b.filter((r,i)=>r.lcp>a[i].lcp).length,clsBefore:med(a.map(x=>x.cls)),maxClsAfter:Math.max(...b.map(x=>x.cls)),imgStartBefore:med(a.map(x=>x.imageStart)),imgStartAfter:med(b.map(x=>x.imageStart)),imgEndBefore:med(a.map(x=>x.imageEnd)),imgEndAfter:med(b.map(x=>x.imageEnd)),hero:a.concat(b).filter(x=>x.hero).length};}
  report.passed=true;
}finally{await mkdir(out,{recursive:true});await writeFile(out+'/evidence.json',JSON.stringify(report,null,2));await browser.close();server.closeAllConnections();server.close()}
