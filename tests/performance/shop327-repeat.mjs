import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gunzipSync,brotliCompressSync} from 'node:zlib';
import {createServer} from 'node:http';
import https from 'node:https';
import {chromium} from 'playwright';

const live='https://thefeya.com';
const versions={
  original:{sha:'a753ca1b6189d75d39b3a0bde4bd88092866928b',dpl:'dpl_Fzs3XcMwoujUcdC8VST9PmMKqf87',url:'https://feya-commerce-pzwvvyazv-alexs-projects-5419f9ec.vercel.app'},
  released:{sha:'d90b3a3513d74ca32797940dd3deee41dfe16f76',dpl:'dpl_GLLABPb3VKsAvM4brDeQaAWn4m5S',url:'https://feya-commerce-8v4qv3oyf-alexs-projects-5419f9ec.vercel.app'}
};
async function revision(origin) {
  try {
    const r=await fetch(origin+'/api/production-revision',{signal:AbortSignal.timeout(10000),cache:'no-store'});
    if (r.ok && r.headers.get('content-type')?.includes('json')) return (await r.json()).sha;
    return 'HTTP '+r.status;
  } catch(e) { return e.name; }
}
const checks=await Promise.all([revision(versions.original.url),revision(versions.released.url),revision(live)]);
assert.equal(checks[2],versions.released.sha);
const direct=checks[0]===versions.original.sha && checks[1]===versions.released.sha;
const report={checks,mode:direct?'immutable-production':'replay-production-documents',rounds:[],public:[]};
console.log('TRANSPORT',report.mode,checks);
const replayOrigins={}, servers=[];
if (!direct) {
  for (const [label,v] of Object.entries(versions)) {
    const body=gunzipSync(await readFile('tests/performance/327-qa/'+label+'.html.gz')).toString('utf8');
    assert.ok(body.startsWith('<!DOCTYPE html>') && body.includes('data-dpl-id="'+v.dpl+'"')&&body.includes('</html>'));
    const encoded=brotliCompressSync(Buffer.from(body));
    const server=createServer((req,res)=>{
      if(req.url==='/shop') {
        res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-encoding':'br','content-length':encoded.length,'cache-control':'no-store'});
        res.end(encoded);
        return;
      }
      const path=new URL(req.url,'http://127.0.0.1');
      if(req.method!=='GET'||(!path.pathname.startsWith('/_next/')&&!path.pathname.startsWith('/fonts/')&&!path.pathname.startsWith('/images/')&&!path.pathname.match(/\.(woff2?|ttf|avif|gif|png|jpe?g|webp|svg|ico)$/i))) {
        res.writeHead(404);res.end();return;
      }
      const headers={};
      for(const key of ['accept','accept-encoding','range','user-agent'])if(req.headers[key])headers[key]=req.headers[key];
      const up=https.get(live+path.pathname+path.search,{headers},r=>{
        const out={};
        for(const key of ['content-type','content-encoding','content-length','cache-control','content-range','accept-ranges','vary','location'])if(r.headers[key])out[key]=r.headers[key];
        res.writeHead(r.statusCode,out); r.pipe(res);
      });
      up.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});
      res.on('close',()=>up.destroy());
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    servers.push(server);
    replayOrigins[label]='http://127.0.0.1:'+server.address().port;
  }
}
const browser=await chromium.launch({channel:'chrome',headless:true});
report.browser=browser.version();
const card='a[data-testid^="product-card-"]';
async function measure(label,isLive=false) {
  const v=versions[label], origin=isLive?live:(direct?v.url:replayOrigins[label]);
  const ctx=await browser.newContext({viewport:{width:360,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',serviceWorkers:'block'});
  try {
    const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page);
    const errors=[],failed=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400 && r.url().includes('/_next/static/')) failed.push([r.status(),new URL(r.url()).pathname]);});
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
    await page.addInitScript(()=>{
      window.observedLcp=null;
      new PerformanceObserver(list=>{for(const e of list.getEntries())window.observedLcp={ms:Math.round(e.startTime),kind:e.element?.tagName,text:e.element?.tagName==='P'?e.element.textContent.trim().slice(0,100):null};}).observe({type:'largest-contentful-paint',buffered:true});
    });
    const res=await page.goto(origin+'/shop',{waitUntil:'load',timeout:85000});
    assert.equal(res.status(),200);
    await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(1500);
    const measured=await page.evaluate(selector=>{
      const nav=performance.getEntriesByType('navigation')[0];
      const data=performance.getEntriesByType('resource');
      const firstRow=[...document.querySelectorAll(selector)].slice(0,2).map(a=>{
        const src=a.querySelector('img')?.currentSrc;
        return data.filter(r=>r.name===src).map(r=>Math.round(r.startTime));
      });
      return {imagesReady:[...document.querySelectorAll(selector)].slice(0,2).every(a=>a.querySelector('img')?.naturalWidth>0),lcp:window.observedLcp,firstRow,ttfb:Math.round(nav.responseStart),dpl:document.documentElement.dataset.dplId,fonts:document.fonts.status,hints:document.querySelectorAll('link[as="image"][media="(max-width: 639px)"]').length};
    },card);
    const wire=await res.text();
    const wireId=/^<!DOCTYPE html><html[^>]+data-dpl-id="([^"]+)"/i.exec(wire)?.[1];
    assert.equal(wireId,v.dpl,'Navigation response deployment');
    measured.wireId=wireId;
    assert.equal(measured.hints,label==='original'?0:2);
    assert.ok(measured.lcp?.ms>0);
    assert.ok(measured.imagesReady);
    assert.deepEqual(errors,[]);
    assert.deepEqual(failed,[],'Static asset responses');
    const headers=await res.allHeaders();
    return {label,...measured,cdn:headers['x-vercel-cache']??null,pop:headers['x-vercel-id']?.split('::')[0]??null};
  } finally { await ctx.close(); }
}
function median(values) {
  const v=values.slice().sort((a,b)=>a-b);
  return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;
}
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(live+'/shop',{waitUntil:'load'});
  const first=page.locator(card).first();
  const href=await first.getAttribute('href');
  const title=await first.getByRole('heading').innerText();
  await first.click();
  await page.waitForURL(live+href);
  await page.getByRole('heading',{name:title,exact:true,level:1}).waitFor();
  await page.getByRole('button',{name:/Add to bag/i}).first().waitFor();
  report.clicked={href,title};
  await page.close();
  await measure('original');
  await measure('released');
  for(let i=0;i<8;i++){
    const pair={};
    for(const key of (i%2===0?['original','released']:['released','original']))pair[key]=await measure(key);
    report.rounds.push(pair);
    console.log('PAIR',i+1,pair.original.lcp.ms,pair.released.lcp.ms,pair.original.ttfb,pair.released.ttfb,pair.original.lcp.kind,pair.released.lcp.kind);
    if(i%2===1)report.public.push(await measure('released',true));
  }
  const b=report.rounds.map(p=>p.original.lcp.ms), a=report.rounds.map(p=>p.released.lcp.ms);
  report.summary={original:b,released:a,originalMedian:median(b),releasedMedian:median(a),pairMedian:median(a.map((x,i)=>x-b[i])),slowerPairs:a.filter((x,i)=>x>b[i]).length,public:report.public.map(p=>p.lcp.ms),publicMedian:median(report.public.map(p=>p.lcp.ms))};
  console.log('RETAKE327',JSON.stringify({mode:report.mode,summary:report.summary,clicked:report.clicked}));
} finally {
  await mkdir('runtime-results/release327-repeat',{recursive:true});
  await writeFile('runtime-results/release327-repeat/result.json',JSON.stringify(report,null,2));
  await browser.close();
  for(const server of servers){server.closeAllConnections();server.close();}
}
