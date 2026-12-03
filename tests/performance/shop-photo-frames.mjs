import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import https from 'node:https';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {brotliCompressSync,gunzipSync} from 'node:zlib';
import sharp from 'sharp';
import {chromium} from 'playwright';

const live='https://thefeya.com';
const out='runtime-results/shop-photo-frames';
const selector='a[data-testid^="product-card-"]';
const original=gunzipSync(await readFile('tests/performance/paint-before-328.html.gz')).toString('utf8');
assert.ok(original.includes('data-dpl-id="dpl_89iMSEuLdrChifofYcaLUFXzrco6"')&&original.trimEnd().endsWith('</html>'));
const rev=async()=>fetch(live+'/api/production-revision',{cache:'no-store'}).then(r=>r.json()).then(v=>v.sha);
const release=await rev();assert.ok(['687c36190e93d4cf2099ee473d359b9649bb56bc','91ca4b6a0e3535c00a26420f98511da4c678b03a'].includes(release),'Expected exact public Shop source');
const current=await fetch(live+'/shop').then(r=>{assert.equal(r.status,200);return r.text()});
assert.equal(await rev(),release);assert.ok(current.trimEnd().endsWith('</html>')&&current.includes('(max-width: 639px)'));
const headers=html=>(html.match(/data-testid="site-header"/g)||[]).length;
assert.equal(headers(original),2);assert.equal(headers(current),1);
const report={release,method:'Pinned release HTML, changing lazy to eager only on the first two primary images for one variant. Five alternated pairs per screen after warm-up; same document and assets. Relaxed and settled frame matching, opacity and layout milestones, plus four real public visits.',samples:[]};
const servers=[];
async function serve(body){
  const encoded=brotliCompressSync(Buffer.from(body));
  const server=createServer((req,res)=>{
    const path=new URL(req.url,'http://127.0.0.1');
    if(req.method!=='GET'){res.writeHead(405);res.end();return;}
    if(path.pathname==='/shop'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-encoding':'br','content-length':encoded.length,'cache-control':'no-store'});res.end(encoded);return;}
    if(!/^\/(?:_next\/|images?\/|fonts\/)/.test(path.pathname)&&!(/\.(?:woff2?|ttf|webp|svg|jpe?g|png|ico|avif)$/i.test(path.pathname))){res.writeHead(404);res.end();return;}
    const h={};for(const k of ['accept','accept-encoding','range','user-agent'])if(req.headers[k])h[k]=req.headers[k];
    const up=https.get(live+path.pathname+path.search,{headers:h},v=>{const out={};for(const k of ['content-type','content-encoding','content-length','cache-control','content-range','accept-ranges','vary','location'])if(v.headers[k])out[k]=v.headers[k];res.writeHead(v.statusCode,out);v.pipe(res);});
    up.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()});res.on('close',()=>up.destroy());
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));servers.push(server);return 'http://127.0.0.1:'+server.address().port;
}
let marked=0;
const eager=current.replace(/(<a\b[^>]*data-testid="product-card-[^"]+"[^>]*>[\s\S]*?<img\b[^>]*?)loading="lazy"([^>]*>)/g,(entire,prefix,suffix)=>{
  if(marked>=2)return entire;marked++;return prefix+'loading="eager"'+suffix;
});
assert.equal(marked,2);assert.equal(current.length+2,eager.length);
const origins={after:await serve(current),eager:await serve(eager),public:live};
const browser=await chromium.launch({channel:'chrome',headless:true});report.chrome=browser.version();
async function visit(variant,width,round){
  const height=width===360?800:844;
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();const cdp=await ctx.newCDPSession(page);const events=[],errors=[],badAssets=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes('/_next/static/'))badAssets.push(r.status())});
    cdp.on('Tracing.dataCollected',({value})=>{for(const e of value)if(['Screenshot','thefeya_shop_frame_anchor','PaintImage'].includes(e.name))events.push(e)});
    await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
    await page.addInitScript(()=>{if(top===self){performance.mark('thefeya_shop_frame_anchor');window.shopLcp=0;window.photoMilestones=[{},{}];
      const poll=()=>{
        const cards=document.querySelectorAll('a[data-testid^="product-card-"]');const t=Math.round(performance.now());
        for(let i=0;i<Math.min(2,cards.length);i++){
          const a=cards[i],img=a.querySelector('img'),m=window.photoMilestones[i];if(!img)continue;
          m.inDom??=t;if(img.complete&&img.naturalWidth>0)m.imageLoaded??=t;
          const r=a.getBoundingClientRect();if(r.width>0&&r.height>0&&r.top<innerHeight){
            m.inViewport??=t;let opacity=1;for(let n=a;n;n=n.parentElement)opacity*=Number(getComputedStyle(n).opacity);
            if(img.complete&&img.naturalWidth&&opacity>=0.25)m.imageAt25Opacity??=t;
            if(img.complete&&img.naturalWidth&&opacity>=0.90)m.imageAt90Opacity??=t;
          }
        }
        if(!window.photoMilestones.every(x=>x.imageAt90Opacity)&&t<11000)setTimeout(poll,50);
      };poll();new PerformanceObserver(list=>{for(const e of list.getEntries())window.shopLcp=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true})}});
    await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,loading,disabled-by-default-devtools.screenshot',transferMode:'ReportEvents'});
    assert.equal((await page.goto(origins[variant]+'/shop',{waitUntil:'load',timeout:85000})).status(),200);
    await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1400);
    const data=await page.evaluate(selector=>{
      const nav=performance.getEntriesByType('navigation')[0];const cards=[...document.querySelectorAll(selector)].slice(0,2).map(a=>{
        const img=a.querySelector('img');const r=img.getBoundingClientRect();const coords=[];
        for(let y=Math.max(2,r.top+8);y<Math.min(innerHeight-2,r.bottom-6);y+=12)for(let x=Math.max(2,r.left+7);x<Math.min(innerWidth-2,r.right-6);x+=13){if(document.elementFromPoint(x,y)?.closest(selector)===a)coords.push([Math.round(x),Math.round(y)])}
        return {href:a.getAttribute('href'),loading:img.loading,src:img.currentSrc,coords,loaded:img.complete&&img.naturalWidth>0,end:Math.round(performance.getEntriesByType('resource').find(e=>e.name===img.currentSrc)?.responseEnd??0)};
      });
      return {cards,milestones:window.photoMilestones,lcp:window.shopLcp,anchor:performance.getEntriesByName('thefeya_shop_frame_anchor')[0].startTime,ttfb:Math.round(nav.responseStart),wire:nav.encodedBodySize};
    },selector);
    const reference=await page.screenshot({type:'png'});const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));await cdp.send('Tracing.end');await done;
    assert.deepEqual(errors,[]);assert.deepEqual(badAssets,[]);assert.ok(data.cards.every(v=>v.loaded&&v.end>0));assert.equal(data.cards.length,2);
    const anchor=events.find(e=>e.name==='thefeya_shop_frame_anchor');assert.ok(anchor,'Trace and navigation clocks linked');const offset=anchor.ts/1000-data.anchor;
    const frames=events.filter(e=>e.name==='Screenshot'&&e.args?.snapshot).sort((a,b)=>a.ts-b.ts);assert.ok(frames.length>1,'Chrome filmstrip present');
    const rgb=buf=>sharp(buf).removeAlpha().resize(width,height,{fit:'fill'}).raw().toBuffer();const final=await rgb(reference);
    const shots=[];for(const f of frames){const ms=Math.round(f.ts/1000-offset);if(ms<0)continue;const bytes=Buffer.from(f.args.snapshot,'base64');const meta=await sharp(bytes).metadata();if(Math.abs(meta.width/meta.height-width/height)>0.035)continue;shots.push({ms,data:await rgb(bytes)})}
    const cards=data.cards.map((c,index)=>{
      if(variant==='eager')assert.equal(c.loading,'eager','Real SSR experiment survived hydration');else assert.equal(c.loading,'lazy');
      const points=c.coords.map(([x,y])=>(y*width+x)*3);
      function match(buffer,relaxed=false){let total=0,near=0;for(const p of points){const difference=(Math.abs(final[p]-buffer[p])+Math.abs(final[p+1]-buffer[p+1])+Math.abs(final[p+2]-buffer[p+2]))/3;total+=difference;if(difference<=(relaxed?55:24))near++}return points.length>=10&&total/points.length<=(relaxed?35:13)&&near/points.length>=(relaxed?0.72:0.84)}
      let first=null;for(let i=shots.length-1;i>=0;i--){if(!match(shots[i].data))break;first=shots[i].ms}
      const paint=events.filter(e=>e.name==='PaintImage'&&e.args?.data?.url===c.src).map(e=>Math.round(e.ts/1000-offset)).filter(ms=>ms>0);
      return {href:c.href,visiblePoints:points.length,resourceReady:c.end,matchingFrame:first,firstMatchingFrame:shots.find(s=>match(s.data))?.ms??null,recognizableFrame:shots.find(s=>match(s.data,true))?.ms??null,milestones:data.milestones[index],firstPaintEvent:paint.length?Math.min(...paint):null};
    });
    const sample={variant,width,round,lcp:data.lcp,ttfb:data.ttfb,wire:data.wire,frames:shots.length,cards};console.log('SHOP_FILM',JSON.stringify(sample));return sample;
  }finally{await ctx.close()}
}
try{
  for(const variant of ['after','eager'])await visit(variant,390,0);
  for(let n=0;n<5;n++)for(const width of (n%2?[390,360]:[360,390]))for(const variant of (n%2?['eager','after']:['after','eager']))report.samples.push(await visit(variant,width,n+1));
  for(let n=1;n<=2;n++)for(const w of [360,390])report.samples.push(await visit('public',w,n));
  const expected=JSON.stringify(report.samples[0].cards.map(c=>c.href));assert.ok(report.samples.every(row=>JSON.stringify(row.cards.map(c=>c.href))===expected));report.complete=true;
}finally{
  await mkdir(out,{recursive:true});await writeFile(out+'/evidence.json',JSON.stringify(report,null,2));await browser.close();for(const s of servers){s.closeAllConnections();s.close()}
}
