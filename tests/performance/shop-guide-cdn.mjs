import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,open} from 'node:fs/promises';
import http from 'node:http';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {serialize} from 'node:v8';
import {brotliCompressSync,constants as zconst} from 'node:zlib';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {catalogFromHtml} from './shop-public-fixture.mjs';

const source='https://thefeya.com';
const liveSha='d97e77935e7a10f6542552ff31262633baf336e0';
const inputs=[{label:'control',sha:liveSha},{label:'guide',sha:'382068872f176f81f526f98660132b0d69da85b0'}];
const root=process.cwd(), out=resolve('runtime-results/shop-guide');
const images=new Map(),servers=[],children=[],documents=new Map();let chosenQuality;
const report={scope:'One runner, pre-rendered complete Shop documents served like the production CDN, same public catalog and shared image bytes; identical encoding chosen from control transfer size only.',inputs,rows:[],documents:[],screens:{},behavior:{},status:'running'};
const hash=b=>createHash('sha256').update(b).digest('hex');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const route='/shop',card='a[data-testid^="product-card-"]';
const mobileImageHint='link[rel="preload"][as="image"][media="(max-width: 639px)"]';
const safeEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(SUPABASE_|NEXT_PUBLIC_|FEYA_|OPENAI_|GOOGLE_|VERCEL_|GITHUB_TOKEN)/.test(k))));
const env={...safeEnv,NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',VERCEL:'1',VERCEL_ENV:'production',VERCEL_PROJECT_ID:'prj_ePIymo4sUG33wrRjHBxWrSlaxPID',VERCEL_GIT_COMMIT_REF:'main',FEYA_SEARCH_INDEXING_ENABLED:'false',FEYA_ANALYTICS_ENABLED:'true',FEYA_ANALYTICS_PRIVACY_READY:'true',FEYA_PRIVACY_CONTROLLER_CONFIRMED:'true',FEYA_PRIVACY_CONTROLLER_NAME:'Isolated QA',FEYA_PRIVACY_CONTROLLER_CONTACT_EMAIL:'qa@example.invalid',FEYA_GA4_MEASUREMENT_ID:'G-QAFIXTURE'};

async function assertRevision(){
  const res=await fetch(source+'/api/production-revision',{redirect:'error',signal:AbortSignal.timeout(15000)});
  assert.equal(res.status,200);assert.equal((await res.json()).sha,liveSha);
}
async function realImage(path,accept){
  const url=new URL(path,source), asset=url.searchParams.get('url');
  assert.equal(url.origin,source);assert.equal(url.pathname,'/_next/image');
  assert.ok(asset?.startsWith('https://i.etsystatic.com/')||/^\/(?!\/)/.test(asset||''),'Unexpected image authority');
  const key=url.pathname+url.search+'|'+accept;
  if(!images.has(key)){
    assert.ok(images.size<128,'Shared image sample exceeded bound');
    images.set(key,(async()=>{
      const res=await fetch(url,{headers:{accept},redirect:'error',signal:AbortSignal.timeout(28000)});
      const type=res.headers.get('content-type')||'';
      assert.equal(res.status,200);assert.ok(type.startsWith('image/'),type);
      return {type,body:Buffer.from(await res.arrayBuffer())};
    })());
  }
  return images.get(key);
}
async function startProxy(port,target){
  const proxy=http.createServer(async(req,res)=>{
    try{
      if(req.url==='/shop'&&documents.has(port)){const body=documents.get(port);res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-encoding':'br','content-length':body.length,'cache-control':'no-store'});res.end(body);return;}
      if(req.url.startsWith('/_next/image?')){
        const {body,type}=await realImage(req.url,req.headers.accept||'image/avif,image/webp,image/*');
        res.writeHead(200,{'Content-Type':type,'Content-Length':body.length,'Cache-Control':'public,max-age=604800'});
        res.end(body);return;
      }
      const upstream=http.request({hostname:'127.0.0.1',port:target,path:req.url,method:req.method,headers:req.headers},incoming=>{
        res.writeHead(incoming.statusCode,incoming.headers);incoming.pipe(res);
      });
      upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.pipe(upstream);
    }catch(error){if(!res.headersSent)res.writeHead(502);res.end('Fixture resource unavailable');console.error(String(error.message).slice(0,200));}
  });
  await new Promise(resolve=>proxy.listen(port,'127.0.0.1',resolve));servers.push(proxy);
}
async function build(input,i,products){
  const folder=join(process.env.RUNNER_TEMP,'shop-stream-'+input.label);
  execFileSync('git',['worktree','add','--quiet','--detach',folder,input.sha]);
  // Both production-mode builds use the locked dependencies from the same
  // checkout. Hard links keep the two physical dependency sets small.
  execFileSync('cp',['-al',join(root,'node_modules'),join(folder,'node_modules')]);
  const reader=join(folder,'lib/storefrontCatalogCacheServer.ts');
  const original=await readFile(reader,'utf8');
  const from="import { readApprovedStorefrontCardProductsV1 } from '@/lib/storefrontCardReadModelServer';";
  const call='return readApprovedStorefrontCardProductsV1();';
  assert.equal(original.split(from).length,2);assert.equal(original.split(call).length,2);
  await writeFile(join(folder,'shop-loopback-data.bin'),serialize(products));
  await writeFile(reader,original.replace(from,"import {readFile} from 'node:fs/promises';\nimport {deserialize} from 'node:v8';")
    .replace(call,"return deserialize(await readFile(process.cwd()+'/shop-loopback-data.bin')) as StorefrontProduct[];"));
  const next=join(folder,'node_modules/next/dist/bin/next');
  execFileSync(process.execPath,[next,'build'],{cwd:folder,env,stdio:'inherit',timeout:330000});
  const backend=3351+i,port=3371+i,log=await open(join(out,input.label+'-server.log'),'w');
  const child=spawn(process.execPath,[next,'start','--hostname','127.0.0.1','--port',String(backend)],{cwd:folder,env,stdio:['ignore',log.fd,log.fd]});
  children.push(child);await log.close();await startProxy(port,backend);
  input.origin='http://127.0.0.1:'+port;
  let html='';
  for(let n=0;n<80;n++){
    try{const res=await fetch(input.origin+route,{signal:AbortSignal.timeout(10000)});if(res.ok){html=await res.text();break;}}catch{}
    await wait(250);
  }
  const doc={label:input.label,bytes:Buffer.byteLength(html),headers:(html.match(/data-testid="site-header"/g)||[]).length,firstCardByte:Buffer.byteLength(html.split('data-testid="product-card-')[0]),cards:(html.match(/<a\b[^>]*data-testid="product-card-/g)||[]).length};
  assert.equal(doc.cards,20,'Source must render the real catalog');assert.ok(html.includes('class="owner-visual-v2-root"'));
  const cardOffset=html.indexOf('data-testid="product-card-');
  const boundary=[...html.slice(0,cardOffset).matchAll(/<div hidden id="S:([^"]+)"/g)].at(-1)?.[1];
  doc.gridRevealByte=boundary?Buffer.byteLength(html.slice(0,html.indexOf('$RC("B:'+boundary+'","S:'+boundary+'")'))):null;
  doc.guideByte=Buffer.byteLength(html.slice(0,html.indexOf('id="shop-collection-guide-title"')));
  // Production first serves its completed document from the CDN. Calibrate only
  // on the control's observed document size. Both releases use the same encoding.
  const compress=q=>brotliCompressSync(Buffer.from(html),{params:{[zconst.BROTLI_PARAM_QUALITY]:q}});
  if(chosenQuality===undefined){const choices=[1,2,3,4,5,6].map(q=>[q,compress(q).length]);chosenQuality=choices.sort((a,b)=>Math.abs(a[1]-82150)-Math.abs(b[1]-82150))[0][0];}
  const body=compress(chosenQuality);doc.encodedBytes=body.length;doc.brotliQuality=chosenQuality;documents.set(port,body);
  report.documents.push(doc);
}


const selector=card;let browser;const origins={};
async function visit(variant,width,round){
  const height=width===360?800:width===375?812:844;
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
      assert.equal(c.loading,'lazy');
      const points=c.coords.map(([x,y])=>(y*width+x)*3);
      function match(buffer,relaxed=false){let total=0,near=0;for(const p of points){const difference=(Math.abs(final[p]-buffer[p])+Math.abs(final[p+1]-buffer[p+1])+Math.abs(final[p+2]-buffer[p+2]))/3;total+=difference;if(difference<=(relaxed?55:24))near++}return points.length>=10&&total/points.length<=(relaxed?35:13)&&near/points.length>=(relaxed?0.72:0.84)}
      let first=null;for(let i=shots.length-1;i>=0;i--){if(!match(shots[i].data))break;first=shots[i].ms}
      const paint=events.filter(e=>e.name==='PaintImage'&&e.args?.data?.url===c.src).map(e=>Math.round(e.ts/1000-offset)).filter(ms=>ms>0);
      return {href:c.href,visiblePoints:points.length,resourceReady:c.end,matchingFrame:first,firstMatchingFrame:shots.find(s=>match(s.data))?.ms??null,recognizableFrame:shots.find(s=>match(s.data,true))?.ms??null,milestones:data.milestones[index],firstPaintEvent:paint.length?Math.min(...paint):null};
    });
    const sample={variant,width,round,lcp:data.lcp,ttfb:data.ttfb,wire:data.wire,frames:shots.length,cards};console.log('SHOP_FILM',JSON.stringify(sample));return sample;
  }finally{await ctx.close()}
}async function verifyGuide(input){
  const context=await browser.newContext({viewport:{width:1440,height:900},locale:'en-US'});try{
    const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(input.origin+'/shop',{waitUntil:'load'});await p.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
    const guide=p.locator('section[aria-labelledby="shop-collection-guide-title"]');const summary=guide.locator('summary');await summary.waitFor();
    assert.equal(await guide.locator('details').getAttribute('open'),null);await summary.click();
    const content=await guide.evaluate(el=>({text:el.innerText.replace(/\s+/g,' ').trim(),links:[...el.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.textContent.trim()]),heads:[...el.querySelectorAll('h2,h3')].map(n=>n.textContent.trim())}));
    assert.ok(content.links.length>=10&&content.heads.length===5);await summary.click();assert.equal(await guide.locator('details').getAttribute('open'),null);
    const crawler=await p.request.get(input.origin+'/shop',{headers:{'user-agent':'Googlebot'}});assert.equal(crawler.status(),200);
    const ssr=await p.evaluate(html=>{const d=new DOMParser().parseFromString(html,'text/html');return {heads:[...d.querySelectorAll('h2,h3')].map(e=>e.textContent.trim()),hrefs:[...d.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))}},await crawler.text());
    assert.ok(content.heads.every(h=>ssr.heads.includes(h)));assert.ok(content.links.every(([h])=>ssr.hrefs.includes(h)));
    const first=await p.locator(card).evaluateAll(es=>es.map(a=>[a.getAttribute('href'),a.innerText.replace(/\s+/g,' ').trim()]));assert.equal(first.length,20);
    await p.goto(input.origin+'/shop?color=Gold',{waitUntil:'load'});await p.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();assert.equal(await guide.count(),0);
    const filtered=await p.locator(card).evaluateAll(es=>es.map(a=>a.getAttribute('href')));assert.equal(filtered.length,20);await p.getByText('Show 20 more',{exact:true}).click();await p.getByText('Showing 40 of 64 pieces',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);return {guide:hash(JSON.stringify(content)),headings:content.heads,guideLinks:content.links.length,first:hash(JSON.stringify(first)),filtered:hash(JSON.stringify(filtered))};
  }finally{await context.close()}
}
try{
  await mkdir(out,{recursive:true});await assertRevision();const response=await fetch(source+'/shop');assert.equal(response.status,200);const {products,firstPage}=catalogFromHtml(await response.text());assert.equal(products.length,207);report.fixture={count:products.length,firstPage:hash(JSON.stringify(firstPage))};
  for(const [i,input] of inputs.entries()){await build(input,i,products);origins[input.label]=input.origin;}
  browser=await chromium.launch({channel:'chrome',headless:true});report.chrome=browser.version();
  for(const input of inputs)report.behavior[input.label]=await verifyGuide(input);assert.deepEqual(report.behavior.control,report.behavior.guide);
  for(const w of [360,390,375]){for(const v of ['control','guide'])await visit(v,w,0);const count=w===375?3:6;
    for(let i=1;i<=count;i++)for(const v of (i%2?['guide','control']:['control','guide']))report.rows.push(await visit(v,w,i));}
  report.status='complete';
}catch(e){console.error(String(e.stack));report.error=String(e.stack).slice(0,1500);report.status='failed';process.exitCode=1;}
finally{await mkdir(out,{recursive:true});await writeFile(join(out,'evidence.json'),JSON.stringify(report,null,2));await browser?.close();for(const p of children)p.kill('SIGTERM');for(const s of servers){s.closeAllConnections();s.close()}}
