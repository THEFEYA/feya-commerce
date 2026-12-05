import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {chromium} from 'playwright';
const origin='https://thefeya.com', origins={public:origin}, expected='ae344ef95aae3b2f0ccd42b72d8a53d95f179774';
const selector='a[data-testid^="product-card-"]',out='runtime-results/approved-buyer';
const result={expected,frames:[],interactions:[],failures:[]};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
result.chrome=browser.version();
const revision=async()=>fetch(origin+'/api/production-revision',{cache:'no-store'}).then(r=>r.json()).then(j=>j.sha);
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
          const price=a.querySelector('[data-testid^="card-price-"]');if(price&&price.textContent.trim()){const r=price.getBoundingClientRect();if(r.width&&r.height&&r.top>=0&&r.bottom<=innerHeight)m.priceInViewport??=t;}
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
    const reference=await page.screenshot({type:'png'});if(round===1)await writeFile(out+'/shop-'+width+'.png',reference);const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));await cdp.send('Tracing.end');await done;
    assert.deepEqual(errors,[]);assert.deepEqual(badAssets,[]);assert.ok(data.cards.every(v=>v.loaded&&v.end>0));assert.equal(data.cards.length,2);
    const anchor=events.find(e=>e.name==='thefeya_shop_frame_anchor');assert.ok(anchor,'Trace and navigation clocks linked');const offset=anchor.ts/1000-data.anchor;
    const frames=events.filter(e=>e.name==='Screenshot'&&e.args?.snapshot).sort((a,b)=>a.ts-b.ts);assert.ok(frames.length>1,'Chrome filmstrip present');
    const rgb=buf=>sharp(buf).removeAlpha().resize(width,height,{fit:'fill'}).raw().toBuffer();const final=await rgb(reference);
    const shots=[];for(const f of frames){const ms=Math.round(f.ts/1000-offset);if(ms<0)continue;const bytes=Buffer.from(f.args.snapshot,'base64');const meta=await sharp(bytes).metadata();if(Math.abs(meta.width/meta.height-width/height)>0.035)continue;shots.push({ms,data:await rgb(bytes)})}
    const cards=data.cards.map((c,index)=>{
      
      const points=c.coords.map(([x,y])=>(y*width+x)*3);
      function match(buffer,relaxed=false){let total=0,near=0;for(const p of points){const difference=(Math.abs(final[p]-buffer[p])+Math.abs(final[p+1]-buffer[p+1])+Math.abs(final[p+2]-buffer[p+2]))/3;total+=difference;if(difference<=(relaxed?55:24))near++}return points.length>=10&&total/points.length<=(relaxed?35:13)&&near/points.length>=(relaxed?0.72:0.84)}
      let first=null;for(let i=shots.length-1;i>=0;i--){if(!match(shots[i].data))break;first=shots[i].ms}
      const paint=events.filter(e=>e.name==='PaintImage'&&e.args?.data?.url===c.src).map(e=>Math.round(e.ts/1000-offset)).filter(ms=>ms>0);
      return {href:c.href,visiblePoints:points.length,resourceReady:c.end,matchingFrame:first,firstMatchingFrame:shots.find(s=>match(s.data))?.ms??null,recognizableFrame:shots.find(s=>match(s.data,true))?.ms??null,milestones:data.milestones[index],firstPaintEvent:paint.length?Math.min(...paint):null};
    });
    const sample={variant,width,round,lcp:data.lcp,ttfb:data.ttfb,wire:data.wire,frames:shots.length,cards};console.log('SHOP_FILM',JSON.stringify(sample));return sample;
  }finally{await ctx.close()}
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

async function interact(width,round) {
  const mobile=width<640;
  const ctx=await browser.newContext({viewport:{width,height:mobile?844:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,locale:'en-US',serviceWorkers:'block'});
  try {
    const p=await ctx.newPage(), c=await ctx.newCDPSession(p),errors=[];
    p.setDefaultTimeout(13000);p.on('pageerror',e=>errors.push(e.message));
    await c.send('Network.enable');await c.send('Network.setCacheDisabled',{cacheDisabled:true});
    if(mobile){await c.send('Emulation.setCPUThrottlingRate',{rate:4});await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});}
    await p.addInitScript(()=>{window.buyerEvents={};window.buyerMarkers=[];new PerformanceObserver(list=>{
      for(const e of list.getEntries()){if(!e.interactionId)continue;const prev=window.buyerEvents[e.interactionId];
        if(prev&&prev.ms>=e.duration)continue;const marker=window.buyerMarkers.filter(m=>m.at<=e.startTime).at(-1);
        window.buyerEvents[e.interactionId]={label:marker?.label??'other',ms:e.duration,input:Math.round(e.processingStart-e.startTime),handler:Math.round(e.processingEnd-e.processingStart),paint:Math.max(0,Math.round(e.startTime+e.duration-e.processingEnd)),target:e.target?.closest?.('button,a')?.getAttribute('aria-label')??null};
      }
    }).observe({type:'event',buffered:true,durationThreshold:16});});
    const mark=async(label,locator)=>{await p.evaluate(n=>window.buyerMarkers.push({at:performance.now(),label:n}),label);await locator.click();};
    const nav=await p.goto(origin+'/shop',{waitUntil:'load',timeout:85000});assert.equal(nav.status(),200);
    await p.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();await p.waitForTimeout(500);
    const consent=p.locator('aside[aria-label="Analytics privacy choice"]');if(await consent.isVisible())await mark('privacy',consent.getByRole('button',{name:'Decline',exact:true}));
    const scope=mobile?p.getByRole('dialog',{name:'Catalog filters'}):p.getByTestId('filter-sidebar');
    if(mobile)await mark('open-filters',p.getByRole('button',{name:'Filters',exact:true}));
    const gold=scope.getByRole('button',{name:'Filter color: Gold',exact:true});
    if(!await gold.isVisible())await mark('expand-color',scope.getByRole('button',{name:'Color',exact:true}).first());
    await mark('choose-gold',gold);
    if(mobile)await mark('view-filtered',scope.getByRole('button',{name:'View 64 pieces',exact:true}));
    await p.getByText('Showing 20 of 64 pieces',{exact:true}).waitFor();
    await mark('show-20-more',p.getByText('Show 20 more',{exact:true}));await p.getByText('Showing 40 of 64 pieces',{exact:true}).waitFor();
    await mark('clear-filters',p.getByRole('button',{name:'Clear all',exact:true}).first());
    await p.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();await p.waitForTimeout(450);
    const events=await p.evaluate(()=>Object.values(window.buyerEvents));assert.deepEqual(errors,[]);
    const details={width,round,events,shop:'207 / Gold 20 and 40 of 64 / reset 207'};
    if(mobile&&round===1){const quote=await buyJourney(p);details.quote=quote;}
    return details;
  }finally{await ctx.close();}
}
async function run(){
  assert.equal(await revision(),expected);
  for(let n=1;n<=4;n++){
    for(const w of (n%2?[390,360,375]:[375,360,390])){
      try{result.frames.push(await visit('public',w,n));}catch(e){result.failures.push({kind:'frames',w,n,message:e.message.slice(0,500)});}
    }
  }
  for(let n=1;n<=3;n++)for(const w of [390,1440,360]){
    try{result.interactions.push(await interact(w,n));}catch(e){result.failures.push({kind:'interaction',w,n,message:e.message.slice(0,500)});}
  }
  result.endSha=await revision();assert.equal(result.endSha,expected);
}
try{await run();}
finally{await writeFile(out+'/evidence.json',JSON.stringify(result,null,2));await browser.close();}
assert.deepEqual(result.failures,[]);
