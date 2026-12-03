import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import sharp from 'sharp';
import {chromium} from 'playwright';
import {catalogFromHtml} from './shop-public-fixture.mjs';
const origin='https://thefeya.com',live=origin,origins={public:origin};
const phase=process.argv[2], out='runtime-results/shop-guide-public';await mkdir(out,{recursive:true});
const beforeSha='d97e77935e7a10f6542552ff31262633baf336e0',head='382068872f176f81f526f98660132b0d69da85b0';
const revision=async()=>{const res=await fetch(origin+'/api/production-revision',{cache:'no-store',signal:AbortSignal.timeout(16000)});assert.equal(res.status,200);const v=await res.json();assert.equal(v.production,true);return v.sha};
if(phase==='wait'){
  const deadline=Date.now()+36*60*1000;let merged;
  while(Date.now()<deadline){if(!merged){const r=await fetch('https://api.github.com/repos/THEFEYA/feya-commerce/pulls/331',{headers:{authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(15000)});if(r.ok){const p=await r.json();assert.equal(p.head.sha,head);assert.ok(p.state==='open'||p.merged,'Experiment closed without release');if(p.merged)merged=p.merge_commit_sha;}}if(merged&&await revision()===merged){await writeFile(out+'/deployed.txt',merged);break;}await delay(12000);}
  assert.equal(await readFile(out+'/deployed.txt','utf8'),merged);process.exit(0);
}
assert.ok(['before','after'].includes(phase));const expected=phase==='before'?beforeSha:await readFile(out+'/deployed.txt','utf8');assert.equal(await revision(),expected);
const result={phase,expected,samples:[],time:new Date().toISOString()};const browser=await chromium.launch({channel:'chrome',headless:true});result.chrome=browser.version();
const selector='a[data-testid^="product-card-"]',cards=selector;const afterHintCount=2;const hints='link[rel="preload"][as="image"][media="(max-width: 639px)"]';const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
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
}
async function shopJourney(page) {
  const links = () => page.locator(cards).evaluateAll(rows => rows.map(a => [a.getAttribute('href'),a.innerText.replace(/\s+/g,' ').trim(),a.querySelector('img')?.getAttribute('srcset')]));
  await page.goto(origin+'/shop',{waitUntil:'load'});
  await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
  const consent=page.locator('aside[aria-label="Analytics privacy choice"]');
  await consent.getByRole('button',{name:'Decline',exact:true}).click();
  await consent.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>localStorage.getItem('feya_analytics_consent_v1')),'denied');
  const original=await links();
  assert.equal(original.length,20);
  assert.equal(await page.locator('[data-testid="site-header"]').count(),1);
  assert.equal(await page.locator(hints).count(),afterHintCount);
  if (afterHintCount===2) {
    for(let i=0;i<2;i++) {
      const img=page.locator(cards).nth(i).locator('img').first(), link=page.locator(hints).nth(i);
      assert.equal(await link.getAttribute('imagesrcset'),await img.getAttribute('srcset'));
      assert.equal(await link.getAttribute('imagesizes'),await img.getAttribute('sizes'));
    }
  }
  const gold=page.getByRole('button',{name:'Filter color: Gold',exact:true});
  if (!await gold.isVisible()) await page.getByRole('button',{name:/^Color$/i}).first().click();
  await gold.click();
  await page.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();
  const filtered=await links();
  await page.getByText('Show 20 more',{exact:true}).click();
  await page.getByText('Showing 40 of 64 pieces',{exact:true}).waitFor();
  const expanded=await links();
  assert.equal(expanded.length,40);
  await page.getByRole('button',{name:'Clear all',exact:true}).click();
  await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
  assert.deepEqual(await links(),original);
  const res=await page.goto(origin+'/shop?color=Gold',{waitUntil:'load'});
  assert.equal(res.status(),200);
  await page.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();
  assert.equal(await page.locator(hints).count(),0);
  assert.deepEqual(await links(),filtered);
  await page.goBack({waitUntil:'load'});
  await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
  assert.deepEqual(await links(),original);
  return {initial:hash(original),gold20:hash(filtered),gold40:hash(expanded),first:original[0][0]};
}
async function buyJourney(page) {
  const href='/shop/apocalyptic-warrior-men-s-costume-burning-man-gold-armor-outfit-rave-festival-fashion-steampunk-leather-shoulders-futuristic-dune-wear-4348580005';
  const navStart=performance.now();
  const res=await page.goto(origin+href,{waitUntil:'domcontentloaded'});
  result.buyerNavMs=Math.round(performance.now()-navStart);
  assert.equal(res.status(),200);
  await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
  const config=page.locator('button[aria-controls="product-configuration-options"]');
  if(await config.count()) {
    await config.click();
    await page.locator('#product-configuration-options button').first().click();
  }
  await page.locator('button.size-pill').filter({hasText:/^M$/}).first().click();
  await page.locator('button.size-pill-active').filter({hasText:/^M$/}).first().waitFor();
  await page.getByRole('button',{name:/Add to bag/i}).first().click();
  await page.waitForFunction(path=>JSON.parse(localStorage.getItem('feya_visual_cart_v1')||'[]').some(i=>i.slug===path.slice(6)&&i.configuration_id),href,{timeout:15000});
  const item=await page.evaluate(()=>JSON.parse(localStorage.getItem('feya_visual_cart_v1')).at(-1));
  assert.equal((await page.goto(origin+'/cart',{waitUntil:'load'})).status(),200);
  const review=page.getByTestId('owner-cart-review');
  await review.getByRole('button',{name:'Increase quantity of '+item.title,exact:true}).waitFor();
  await review.getByText(item.title,{exact:true}).first().waitFor();
  const bag=await review.innerText();
  const line={id:item.id,slug:item.slug,configuration_id:item.configuration_id,size:item.size,color:item.color,color_code:item.color_code??null,
    paired_selection:item.paired_selection??null,wearer:null,made_to_measure:item.custom_measurements_selected===true,quantity:1,client_unit_minor:Math.round(item.price*100)};
  const q=await page.evaluate(async body=>{
    const r=await fetch('/api/checkout/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    return {status:r.status,data:await r.json()};
  },{lines:[line],method:'standard',country:'DE',gift_card:false,gift_box:false});
  assert.equal(q.status,200,'server quote '+q.data?.code);
  const unit=q.data.lines[0].unit_minor, total=q.data.amounts.total_minor;
  assert.equal(unit,line.client_unit_minor);
  assert.ok(total>=unit);
  return {slug:item.slug,configuration:item.configuration_id,unitMinor:unit,totalMinor:total,currency:q.data.currency??q.data.amounts.currency??null,showsPayPal:bag.includes('Pay securely with PayPal')};
}
try{
  const html=await fetch(origin+'/shop').then(r=>{assert.equal(r.status,200);return r.text()});const {products,firstPage}=catalogFromHtml(html);assert.equal(products.length,207);result.catalog={items:products.length,fingerprint:hash(products),first20:hash(firstPage)};
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(16000);result.shop=await shopJourney(page);
  const guide=page.locator('section[aria-labelledby="shop-collection-guide-title"]');await guide.locator('summary').click();const content=await guide.evaluate(el=>({heads:[...el.querySelectorAll('h2,h3')].map(h=>h.textContent.trim()),links:[...el.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.textContent.trim()]),text:el.innerText.replace(/\s+/g,' ').trim()}));assert.equal(content.heads.length,5);assert.ok(content.links.length>=10);result.guide={digest:hash(content),links:content.links.length};
  const crawler=await page.request.get(origin+'/shop',{headers:{'user-agent':'Googlebot'}});assert.equal(crawler.status(),200);const doc=await crawler.text();assert.ok(content.heads.every(h=>doc.includes(h)));result.quote=await buyJourney(page);delete result.quote.showsPayPal;await page.close();
  for(let n=1;n<=6;n++)for(const w of (n%2?[390,360,375]:[375,360,390])){if(w===375&&n>4)continue;result.samples.push(await visit('public',w,n));}
  const med=a=>{const s=a.filter(Number.isFinite).sort((a,b)=>a-b);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2:null};result.metrics={};
  for(const w of [360,375,390]){const group=result.samples.filter(s=>s.width===w);const entry={n:group.length,lcp:med(group.map(s=>s.lcp)),ttfb:med(group.map(s=>s.ttfb)),imagesByHref:group[0].cards.map(c=>c.href)};
    for(const k of ['recognizableFrame','firstMatchingFrame','matchingFrame','resourceReady','inDom','inViewport','imageAt90Opacity']){const values=group.map(s=>s.cards.map(c=>c[k]??c.milestones[k]??null)).filter(p=>p.every(Number.isFinite)).map(p=>Math.max(...p));entry[k]=med(values);entry[k+'Observations']=values.length;}
    result.metrics[w]=entry;}
  if(phase==='after'){const b=JSON.parse(await readFile(out+'/before.json','utf8'));for(const k of ['catalog','guide','shop','quote'])assert.deepEqual(result[k],b[k]);for(const w of [360,375,390])assert.deepEqual(result.metrics[w].imagesByHref,b.metrics[w].imagesByHref);}
  assert.equal(await revision(),expected);result.passed=true;console.log('PUBLIC_SHOP_GUIDE',phase,JSON.stringify(result.metrics));
}finally{await writeFile(out+'/'+phase+'.json',JSON.stringify(result,null,2));await browser.close()}
