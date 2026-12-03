import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,open} from 'node:fs/promises';
import http from 'node:http';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {serialize} from 'node:v8';
import {chromium} from 'playwright';
import {catalogFromHtml} from './shop-public-fixture.mjs';

const source='https://thefeya.com';
const liveSha='72a1cbb142f630f2291af4bbdfd6241e43facef2';
const inputs=[
  {label:'control',sha:liveSha},
  {label:'font',sha:'900729b196a201bef4a6296d7641b596024851fb'},
  {label:'row',sha:'44106f5985e68bdffec8d8f1f73b6d4fda970388'},
];
const root=process.cwd(), out=resolve('runtime-results/shop-stream');
const images=new Map(),servers=[],children=[];
const report={scope:'One runner, exact Shop builds, captured public catalog, shared image bytes, cold browser contexts, warm servers',inputs,rows:[],documents:[],screens:{},behavior:{},status:'running'};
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
  report.documents.push(doc);
}

async function newPage(browser,profile,throttle){
  const mobile=profile.startsWith('mobile');
  const viewports={mobile:{width:390,height:844},mobile360:{width:360,height:800},mobile375:{width:375,height:812},mobile360tall:{width:360,height:844},mobile390short:{width:390,height:800},desktop:{width:1440,height:900}};
  const context=await browser.newContext({viewport:viewports[profile],deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,locale:'en-US',serviceWorkers:'block'});
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cdp.send('Network.setBlockedURLs',{urls:['*://*.google-analytics.com/*','*://*.googletagmanager.com/*','*://*.paypal.com/*','*://*.paypalobjects.com/*']});
  if(throttle&&mobile){
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
  }
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.__shopLab={lcp:null,shifts:[],elements:{}};
    const tag=()=>{
      const rows=document.querySelectorAll('a[data-testid^="product-card-"]');
      for(let i=0;i<Math.min(2,rows.length);i++){
        const img=rows[i].querySelector('img');
        if(img&&!img.hasAttribute('elementtiming'))img.setAttribute('elementtiming','card-'+i);
      }
      const p=document.querySelector('aside[aria-label="Analytics privacy choice"] p');
      if(p&&!p.hasAttribute('elementtiming'))p.setAttribute('elementtiming','consent');
    };
    new MutationObserver(tag).observe(document,{subtree:true,childList:true});
    if(PerformanceObserver.supportedEntryTypes.includes('element'))new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(e.identifier)window.__shopLab.elements[e.identifier]={
        ms:e.renderTime||e.startTime, rect:[e.intersectionRect.width,e.intersectionRect.height]
      };
    }).observe({type:'element',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries()){
      const image=e.url?performance.getEntriesByName(e.url,'resource').at(-1):null;
      window.__shopLab.lcp={ms:e.startTime,element:e.element?.tagName||null,consent:Boolean(e.element?.closest('aside[aria-label="Analytics privacy choice"]')),card:e.element?.closest('a[data-testid]')?.getAttribute('data-testid')||null,imgStart:image?.startTime??null,imgEnd:image?.responseEnd??null};
    }}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__shopLab.shifts.push([e.startTime,e.value]);}).observe({type:'layout-shift',buffered:true});
  });
  return {context,page,errors};
}
async function ready(page,origin){
  const doc=await page.goto(origin+route,{waitUntil:'load',timeout:60000});
  assert.equal(doc.status(),200);
  await page.locator(card).first().waitFor();await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('[data-testid="site-header"]').count(),1);
}
async function measure(browser,input,profile,round,stock){
  const {page,context,errors}=await newPage(browser,profile,true);
  try{
    await ready(page,input.origin);await page.waitForTimeout(1200);
    const observed=await page.evaluate(()=>{
      const b=window.__shopLab,n=performance.getEntriesByType('navigation')[0];let cls=0,start=0,last=0,sum=0;
      for(const [t,value] of b.shifts){if(!sum||t-last>=1000||t-start>=5000){start=t;sum=0;}sum+=value;last=t;cls=Math.max(cls,sum);}
      const firstRow=[...document.querySelectorAll('a[data-testid^="product-card-"] img')].slice(0,2);
      const imageRequests=firstRow.map(img=>performance.getEntriesByName(img.currentSrc,'resource').map(e=>({initiator:e.initiatorType,startMs:e.startTime,endMs:e.responseEnd,bytes:e.transferSize})));
      const remoteFonts=performance.getEntriesByType('resource').filter(r=>r.name.startsWith('https://fonts.googleapis.com/')).map(r=>({name:r.name,ms:r.startTime,end:r.responseEnd}));
      const styles=[...document.fonts].filter(f=>f.status==='loaded').map(f=>[f.family,f.weight]);
      const consent=document.querySelector('aside[aria-label="Analytics privacy choice"] p');
      const nodes=firstRow.map(img=>[img.complete,img.naturalWidth,img.currentSrc.split('?')[0],Math.round(img.getBoundingClientRect().top)]);
      return {elements:b.elements,remoteFonts,styles,nodes,consent:consent?.textContent?.includes('Analytics stay off'),lcp:b.lcp,imageRequests,ttfb:n.responseStart,documentEnd:n.responseEnd,transfer:n.encodedBodySize,cls,visible:document.visibilityState==='visible',cards:[...document.querySelectorAll('a[data-testid^="product-card-"]')].map(a=>a.getAttribute('data-testid').slice('product-card-'.length))};
    });
    assert.deepEqual(errors,[]);assert.ok(observed.consent&&observed.visible&&observed.lcp?.ms);assert.equal(observed.remoteFonts.length,1);assert.ok(observed.styles.some(f=>f[0].includes('Manrope')),'Manrope loaded');assert.deepEqual(observed.cards,stock);
    if(profile.startsWith('mobile'))assert.deepEqual(observed.imageRequests.map(requests=>requests.length),[1,1],'One request per first-row photo');
    delete observed.cards;
    const row={label:input.label,profile,round,...observed};
    console.log('SHOP_STREAM_SAMPLE '+JSON.stringify(row));report.rows.push(row);
  }finally{await context.close();}
}
const links=page=>page.locator(card).evaluateAll(a=>a.map(x=>[x.getAttribute('href'),x.innerText.replace(/\s+/g,' ').trim()]));
async function verify(browser,input,profile){
  const {page,context,errors}=await newPage(browser,profile,false);
  try{
    await page.emulateMedia({reducedMotion:'reduce'});await ready(page,input.origin);await page.waitForTimeout(1300);
    const hint=page.locator(mobileImageHint);
    assert.equal(await hint.count(),input.label==='row'?2:0,'Scope both mobile image preloads to the candidate');
    if(input.label==='row'){
      for(let index=0;index<2;index++){
        const img=page.locator(card).nth(index).locator('img').first();
        const link=hint.nth(index);
        assert.equal(await link.getAttribute('imagesrcset'),await img.getAttribute('srcset'));
        assert.equal(await link.getAttribute('imagesizes'),await img.getAttribute('sizes'));
        assert.equal(await link.evaluate(link=>matchMedia(link.media).matches),profile.startsWith('mobile'));
      }
    }
    await page.evaluate(async()=>{await Promise.all([...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.top<innerHeight&&r.bottom>0;}).map(i=>i.decode().catch(()=>{})));});
    const original=await links(page),box=await page.locator('[data-testid="site-header"]').boundingBox();
    const img=await page.screenshot({path:join(out,input.label+'-'+profile+'.png'),animations:'disabled',caret:'hide'});
    report.screens[input.label+'-'+profile]={hash:hash(img),box};
    const consentBox=page.getByRole('complementary',{name:'Analytics privacy choice'});
    await consentBox.getByRole('button',{name:'Decline',exact:true}).click();
    await consentBox.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('feya_analytics_consent_v1')),'denied');
    if(profile.startsWith('mobile')){
      const open=page.getByRole('button',{name:'Menu',exact:true});await open.click();
      assert.equal(await page.getByRole('button',{name:'Close menu'}).getAttribute('aria-expanded'),'true');
      await page.getByRole('button',{name:'Close menu'}).click();await open.waitFor();
    }else{
      const gold=page.getByRole('button',{name:'Filter color: Gold',exact:true});
      if(!await gold.isVisible()){await page.getByRole('button',{name:/^Color$/i}).first().click();}
      const begin=performance.now();await gold.click();await page.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();
      const clickToResultMs=performance.now()-begin,filtered=await links(page);
      await page.getByText('Show 20 more',{exact:true}).click();
      await page.getByText('Showing 40 of 64 pieces',{exact:true}).waitFor();
      const expanded=await links(page);
      await page.getByRole('button',{name:'Clear all',exact:true}).click();
      await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
      assert.deepEqual(await links(page),original);
      const direct=await page.goto(input.origin+'/shop?color=Gold',{waitUntil:'load'});
      assert.equal(direct.status(),200);await page.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();
      assert.equal(await page.locator(mobileImageHint).count(),0,'Filtered documents must not preload the unfiltered first card');
      assert.deepEqual(await links(page),filtered);
      await page.goBack({waitUntil:'load'});await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
      const afterBack=await links(page);assert.deepEqual(afterBack,original);
      report.behavior[input.label]={initial:hash(JSON.stringify(original)),filtered:hash(JSON.stringify(filtered)),expanded:hash(JSON.stringify(expanded)),clickToResultMs};
    }
    await page.reload({waitUntil:'load'});await page.locator(card).first().waitFor();
    await page.waitForFunction(()=>localStorage.getItem('feya_analytics_consent_v1')==='denied'&&!document.querySelector('aside[aria-label="Analytics privacy choice"]'));
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
}
const roundCounts={mobile360:6,mobile:6,mobile375:3,mobile360tall:2,mobile390short:2,desktop:2};
let browser;
try{
  assert.equal(process.env.GITHUB_REF,'refs/heads/qa/shop-font-discovery');
  assert.ok(!process.env.SUPABASE_ACCESS_TOKEN&&!process.env.SUPABASE_SERVICE_ROLE_KEY);
  await mkdir(out,{recursive:true});await assertRevision();
  const res=await fetch(source+route,{redirect:'error',signal:AbortSignal.timeout(20000)});assert.equal(res.status,200);
  const html=await res.text();assert.ok(html.includes('dpl_89iMSEuLdrChifofYcaLUFXzrco6'));
  const {products,firstPage}=catalogFromHtml(html);await assertRevision();
  report.fixture={products:products.length,firstPage:hash(JSON.stringify(firstPage)),publicSha:liveSha};
  for(const [i,input] of inputs.entries())await build(input,i,products);
  browser=await chromium.launch({channel:'chrome',headless:true});report.chrome=browser.version();
  for(const profile of Object.keys(roundCounts)){
    if(['mobile','mobile360','desktop'].includes(profile))for(const input of inputs)await verify(browser,input,profile);
    // Exclude the first network fill and initial process work from paired samples.
    for(const input of inputs)await measure(browser,input,profile,0,firstPage);
    const rounds=roundCounts[profile];
    for(let n=1;n<=rounds;n++){
      const before=images.size;
      const rotation=n%inputs.length;const order=[...inputs.slice(rotation),...inputs.slice(0,rotation)];for(const input of (n%2?order:order.reverse()))await measure(browser,input,profile,n,firstPage);
      assert.equal(images.size,before,'Unexpected upstream image read during measured pairs');
    }
  }
  for(const field of ['initial','filtered','expanded'])for(const item of inputs)assert.equal(report.behavior.control[field],report.behavior[item.label][field]);
  const req=createRequire(import.meta.url);
  const {PNG}=req(join(dirname(req.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
  for(const profile of ['mobile','mobile360','desktop']){
    const decode=async label=>PNG.sync.read(await readFile(join(out,label+'-'+profile+'.png')));
    const control=await decode('control');
    for(const input of inputs.slice(1)){
      const sample=await decode(input.label);assert.equal(sample.width,control.width);assert.equal(sample.height,control.height);
      let different=0;
      for(let i=0;i<control.data.length;i+=4)if(control.data.readUInt32LE(i)!==sample.data.readUInt32LE(i))different++;
      report.screens[input.label+'-'+profile].differentPixels=different;
    }
  }
  const median=a=>{const v=[...a].sort((a,b)=>a-b),mid=Math.floor(v.length/2);return v.length%2?v[mid]:(v[mid-1]+v[mid])/2;};
  report.medians={};
  for(const profile of Object.keys(roundCounts)){
    const group=report.rows.filter(x=>x.profile===profile&&x.round>0);
    report.medians[profile]={};
    for(const input of inputs){const rows=group.filter(r=>r.label===input.label);const imgs=rows.filter(r=>r.lcp.imgStart!==null);report.medians[profile][input.label]={n:rows.length,lcp_ms:median(rows.map(r=>r.lcp.ms)),consent_ms:median(rows.map(r=>r.elements.consent?.ms??r.lcp.ms)),first_row_request_end_ms:median(rows.map(r=>Math.max(...r.imageRequests.flat().map(e=>e.endMs)))),first_image_paint_ms:rows.every(r=>r.elements['card-0'])?median(rows.map(r=>r.elements['card-0'].ms)):null,first_two_paint_ms:rows.every(r=>r.elements['card-0']&&r.elements['card-1'])?median(rows.map(r=>Math.max(r.elements['card-0'].ms,r.elements['card-1'].ms))):null,font_css_ms:median(rows.map(r=>r.remoteFonts[0].ms)),image_start_ms:imgs.length?median(imgs.map(r=>r.lcp.imgStart)):null,ttfb_ms:median(rows.map(r=>r.ttfb)),cls:median(rows.map(r=>r.cls))};}
    const base=group.filter(x=>x.label==='control'),newer=group.filter(x=>x.label==='row');
    report.medians[profile].paired_delta_ms=median(base.map(x=>newer.find(y=>y.round===x.round).lcp.ms-x.lcp.ms));
  }
  report.status='complete';
}catch(error){report.status='failed';report.error=String(error?.stack||error).slice(0,2200);console.error(report.error);process.exitCode=1;}
finally{
  await browser?.close();
  for(const proxy of servers){proxy.closeAllConnections();proxy.close();}
  for(const child of children)child.kill('SIGTERM');
  await mkdir(out,{recursive:true});await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log('SHOP_STREAM_RESULT '+JSON.stringify({...report,rows:undefined}));
}
