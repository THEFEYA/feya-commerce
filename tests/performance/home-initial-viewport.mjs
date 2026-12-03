import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';

const origin='https://thefeya.com';const beforeSha='91ca4b6a0e3535c00a26420f98511da4c678b03a';const head='01e303d4e627a80e0a599528e63aac003f3f2fde';
const out='runtime-results/home-viewport';const phase=process.argv[2];await mkdir(out,{recursive:true});
const revision=async()=>{const r=await fetch(origin+'/api/production-revision',{cache:'no-store',signal:AbortSignal.timeout(15000)});assert.equal(r.status,200);const v=await r.json();assert.equal(v.production,true);return v.sha};
if(phase==='wait'){
  const deadline=Date.now()+32*60*1000;let merged;
  while(Date.now()<deadline){
    if(!merged){const q=await fetch('https://api.github.com/repos/THEFEYA/feya-commerce/pulls/330',{headers:{authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(15000)});if(q.ok){const p=await q.json();assert.equal(p.head.sha,head);if(p.merged)merged=p.merge_commit_sha;}}
    if(merged&&await revision()===merged){await writeFile(out+'/deployed.txt',merged);break}await delay(12000);
  }
  assert.equal(await readFile(out+'/deployed.txt','utf8'),merged);process.exit(0);
}
assert.ok(['before','after'].includes(phase));const expected=phase==='before'?beforeSha:await readFile(out+'/deployed.txt','utf8');assert.equal(await revision(),expected);
const report={phase,expected,samples:[],time:new Date().toISOString()};const browser=await chromium.launch({channel:'chrome',headless:true});report.chrome=browser.version();
const median=a=>{const s=a.slice().sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2};
async function visit(width,mode,round){
  const mobile=width<640;const ctx=await browser.newContext({viewport:{width,height:width===1440?900:width===390?844:800},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,locale:'en-US',serviceWorkers:'block'});
  try{
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});if(mobile){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});}
    await page.addInitScript(mode=>{
      window.homeSample={cls:0,lcp:0,original:0,full:0,changed:0,shifts:[]};const m=window.homeSample;
      const seen=new WeakSet();function inspect(){const el=document.querySelector('main.visual-commerce-shell > [aria-busy="true"]');if(!el||seen.has(el))return;seen.add(el);
        if(el.classList.contains('min-h-[80vh]')){m.original++;if(mode==='try-full'){el.classList.replace('min-h-[80vh]','min-h-screen');m.changed++;}}
        if(el.classList.contains('min-h-screen'))m.full++;
      }
      new MutationObserver(inspect).observe(document,{childList:true,subtree:true});inspect();
      let start=0,last=0,value=0;new PerformanceObserver(list=>{for(const e of list.getEntries()){
        if(e.hadRecentInput)continue;if(!last||e.startTime-last>=1000||e.startTime-start>=5000){start=e.startTime;value=0;}last=e.startTime;value+=e.value;m.cls=Math.max(m.cls,value);
        if(e.value>0.005)m.shifts.push({time:Math.round(e.startTime),value:e.value,footer:e.sources?.some(s=>s.node?.closest?.('footer'))});
      }}).observe({type:'layout-shift',buffered:true});
      new PerformanceObserver(list=>{for(const e of list.getEntries()){m.lcp=Math.round(e.startTime);m.lcpTag=e.element?.tagName}}).observe({type:'largest-contentful-paint',buffered:true});
    },mode);
    const res=await page.goto(origin+'/',{waitUntil:'load',timeout:70000});assert.equal(res.status(),200);await page.locator('main section[aria-label="Hero"] h1').waitFor();await page.locator('main > footer').waitFor({state:'attached'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1300);
    const data=await page.evaluate(()=>{const h=document.querySelector('main section[aria-label="Hero"]');const footer=document.querySelector('main > footer');const tr=performance.getEntriesByType('navigation')[0];const links=el=>[...el.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.textContent.replace(/\s+/g,' ').trim()]);return {...window.homeSample,ttfb:Math.round(tr.responseStart),doc:tr.encodedBodySize,footerTop:Math.round(footer.getBoundingClientRect().top),heroBottom:Math.round(h.getBoundingClientRect().bottom),body:{title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.href,meta:document.querySelector('meta[name="description"]')?.content,heads:[...document.querySelectorAll('main h1,main h2,main h3')].map(e=>e.textContent.trim()),heroLinks:links(h),footerLinks:links(footer),heroImage:[h.querySelector('img')?.getAttribute('srcset'),h.querySelector('img')?.alt],sections:[...document.querySelectorAll('main section')].map(e=>e.getAttribute('aria-label')),products:links(document.querySelector('main')).filter(([u])=>u.startsWith('/shop/'))}}});
    assert.deepEqual(errors,[]);assert.ok(data.lcp>0&&data.heroBottom<data.footerTop&&data.body.heroImage[0]&&data.body.footerLinks.length&&data.body.products.length);assert.equal(await page.locator('main > footer').count(),1);assert.equal(await page.locator('main > [aria-busy="true"]').count(),0);
    if(mode==='try-full')assert.ok(data.changed===1&&data.full===1,'Experimental one-class edit at the initial parser insertion');if(mode==='released')assert.equal(data.original,0);
    data.parity=createHash('sha256').update(JSON.stringify(data.body)).digest('hex');delete data.body;const h=await res.allHeaders();return {width,mode,round,...data,cache:h['x-vercel-cache'],pop:h['x-vercel-id']?.split('::')[0]};
  }finally{await ctx.close()}
}
try{
  for(let n=1;n<=6;n++)for(const w of (n%2?[1440,390,360]:[360,390,1440])){if(w===390&&n>4||w===360&&n>3)continue;const modes=phase==='after'?['released']:n%2?['control','try-full']:['try-full','control'];for(const mode of modes){const v=await visit(w,mode,n);report.samples.push(v);console.log('HOME_VIEWPORT',mode,w,n,v.cls,v.lcp,v.ttfb,v.parity)}}
  report.summary={};for(const sample of report.samples){const key=sample.mode+'-'+sample.width;if(report.summary[key])continue;const group=report.samples.filter(s=>s.width===sample.width&&s.mode===sample.mode);report.summary[key]={n:group.length,cls:median(group.map(s=>s.cls)),maxCls:Math.max(...group.map(s=>s.cls)),lcp:median(group.map(s=>s.lcp)),ttfb:median(group.map(s=>s.ttfb)),parity:[...new Set(group.map(s=>s.parity))],lcpSamples:group.map(s=>s.lcp),clsSamples:group.map(s=>s.cls),fullSamples:group.map(s=>s.full)};}
  if(phase==='before'){
    for(const w of [360,390,1440])assert.deepEqual(report.summary['control-'+w].parity,report.summary['try-full-'+w].parity,'Settled public home content '+w);
    assert.ok(report.summary['control-1440'].cls>0.1&&report.summary['try-full-1440'].maxCls<0.1,'Reproduce original desktop shift and fix in every trial');
  }else{
    const b=JSON.parse(await readFile(out+'/before.json','utf8'));for(const w of [360,390,1440]){assert.deepEqual(report.summary['released-'+w].parity,b.summary['control-'+w].parity);assert.ok(report.summary['released-'+w].maxCls<0.1);assert.ok(report.summary['released-'+w].fullSamples.some(v=>v>0));}
  }
  assert.equal(await revision(),expected);report.passed=true;
}finally{await writeFile(out+'/'+phase+'.json',JSON.stringify(report,null,2));await browser.close()}
