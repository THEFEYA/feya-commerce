import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';

const origin='https://thefeya.com';
const out='runtime-results/pdp-production';
const phase=process.argv[2];
const slugs=[
  'apocalyptic-warrior-men-s-costume-burning-man-gold-armor-outfit-rave-festival-fashion-steampunk-leather-shoulders-futuristic-dune-wear-4348580005',
  'festival-couple-costume-set-golden-leather-outfits-for-men-women-futuristic-costume-burning-man-wear-metallic-armor-rave-outfits-1765624488',
  'gorgeus-costume-set-golden-arms-shoulders-corset-top-leather-costume-for-stage-show-women-s-perofmance-clothing-fashion-party-wear-4450924664',
];
async function revision(){
  const res=await fetch(origin+'/api/production-revision',{cache:'no-store',signal:AbortSignal.timeout(15000)});
  assert.equal(res.status,200);const v=await res.json();assert.equal(v.production,true);return v.sha;
}
await mkdir(out,{recursive:true});
if(phase==='wait'){
  const deadline=Date.now()+32*60*1000;let merged;
  while(Date.now()<deadline){
    if(!merged){
      const p=await fetch('https://api.github.com/repos/THEFEYA/feya-commerce/pulls/323',{headers:{authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(15000)});
      if(p.ok){const v=await p.json();assert.equal(v.head.sha,process.env.EXPECTED_PR_SHA,'Expected reviewed source');if(v.merged)merged=v.merge_commit_sha;}
    }
    if(merged&&await revision()===merged){await writeFile(out+'/deployed.txt',merged+'\n');break;}
    await delay(12000);
  }
  assert.equal((await readFile(out+'/deployed.txt','utf8')).trim(),merged);process.exit(0);
}
assert.ok(['before','after'].includes(phase));
const expected=phase==='before'?process.env.EXPECTED_BASE_SHA:(process.env.EXPECTED_FINAL_SHA??(await readFile(out+'/deployed.txt','utf8')).trim());
const after=phase==='after', results={phase,expected,samples:[],startedAt:new Date().toISOString()};
async function observeVisit(ctx,page,width){
  const cdp=await ctx.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  if(width<640){await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});}
  await page.addInitScript(()=>{
    window.visit={lcp:0};new PerformanceObserver(list=>{for(const entry of list.getEntries())window.visit.lcp=Math.round(entry.startTime);}).observe({type:'largest-contentful-paint',buffered:true});
  });
}
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(await revision(),expected);
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  for(const [which,slug] of slugs.entries())for(const width of [390,1440]){
    const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},deviceScaleFactor:width===390?2:1,isMobile:width===390,hasTouch:width===390,serviceWorkers:'block'});
    try{
      const page=await ctx.newPage();page.setDefaultTimeout(14000);await observeVisit(ctx,page,width);
      await page.addInitScript(()=>localStorage.setItem('feya_analytics_consent_v1','denied'));
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const url=origin+'/shop/'+slug;
      const res=await page.goto(url,{waitUntil:'load',timeout:65000});assert.equal(res.status(),200);
      const product=page.getByTestId('product-page');await product.waitFor();
      const panel=product.locator('#description > div:nth-child(2)'),shipping=panel.locator('#shipping');
      await shipping.waitFor({state:'attached'});await product.locator('button.size-pill,button[role="combobox"][aria-label$=" outfit size"]').first().waitFor({state:'attached'});
      await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1200);
      const envelope=await page.evaluate(()=>{
        const product=document.querySelector('[data-testid="product-page"]');
        const offers=[...document.querySelectorAll('script[type="application/ld+json"]')].map(e=>JSON.parse(e.textContent));
        const textFields=[...product.querySelectorAll('#description > div:nth-child(2) [id]')].map(e=>[e.id,e.textContent.replace(/\s+/g,' ').trim()]);
        return {title:document.title,h1:product.querySelector('h1')?.textContent?.trim(),canonical:document.querySelector('link[rel="canonical"]')?.href,description:document.querySelector('meta[name="description"]')?.content,offers,textFields,media:[...product.querySelectorAll('img')].map(i=>[i.getAttribute('srcset')??i.getAttribute('src'),i.alt]),sizes:[...product.querySelectorAll('button.size-pill')].map(s=>s.textContent.trim())};
      });
      const initialLcp=await page.evaluate(()=>window.visit.lcp);
      if(which===1){
        for(const who of ['Women','Men']){
          const box=product.getByRole('combobox',{name:who+' outfit size',exact:true});await box.click();
          const list=product.getByRole('listbox',{name:who+' outfit sizes',exact:true});await list.waitFor();
          const options=await list.getByRole('option').allTextContents();assert.ok(options.length>=2);envelope.sizes.push([who,...options.map(t=>t.trim())]);
          await box.press('Escape');await list.waitFor({state:'hidden'});
        }
      }
      assert.equal(envelope.canonical,url);assert.ok(envelope.h1&&envelope.offers.length&&envelope.sizes.length&&envelope.media.length);assert.ok(envelope.textFields.some(([id,t])=>id==='shipping'&&t.length>0));
      const button=panel.getByRole('button',{name:'Additional information',includeHidden:true});const sample={which,width,content:digest(envelope),title:envelope.h1,lcpMs:initialLcp,media:envelope.media.length,sizes:envelope.sizes.length,errors};results.samples.push(sample);
      if(after){
        await button.waitFor({state:'attached'});assert.equal(await button.count(),1);
        if(width===390){
          await button.waitFor({state:'visible'});assert.equal(await button.getAttribute('aria-expanded'),'false');assert.equal(await shipping.isVisible(),false);
          await button.focus();await page.keyboard.press('Enter');await shipping.waitFor();assert.equal(await button.getAttribute('aria-expanded'),'true');
          await page.keyboard.press('Space');await shipping.waitFor({state:'hidden'});
          await page.evaluate(()=>{location.hash='shipping'});await shipping.waitFor();
          await page.reload({waitUntil:'load'});await panel.locator('button.owner-mobile-pdp-info-trigger[aria-expanded="true"]').waitFor();await shipping.waitFor();assert.equal(await button.getAttribute('aria-expanded'),'true');
        }else{assert.equal(await button.isVisible(),false);assert.equal(await shipping.isVisible(),true);}
      }
      sample.controls=await button.count();sample.shippingVisible=await shipping.isVisible();
      console.log('PDP_PRODUCTION_SAMPLE',phase,which,width,sample.title,sample.controls,errors.length);
    }finally{await ctx.close();}
  }
  results.shop=[];
  for(const width of [390,360,360,390]){
    const ctx=await browser.newContext({viewport:{width,height:width===390?844:800},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
    try{
      const page=await ctx.newPage();await observeVisit(ctx,page,width);const r=await page.goto(origin+'/shop',{waitUntil:'load',timeout:65000});assert.equal(r.status(),200);
      await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1200);
      const row=await page.evaluate(()=>({lcp:window.visit.lcp,ttfb:Math.round(performance.getEntriesByType('navigation')[0].responseStart),docBytes:performance.getEntriesByType('navigation')[0].encodedBodySize,first20:[...document.querySelectorAll('a[data-testid^="product-card-"]')].map(a=>a.getAttribute('href'))}));
      assert.equal(row.first20.length,20);assert.ok(row.lcp>0);results.shop.push({width,lcp:row.lcp,ttfb:row.ttfb,docBytes:row.docBytes,first20:digest(row.first20)});
    }finally{await ctx.close();}
  }
  assert.equal(await revision(),expected);
  if(after){
    const before=JSON.parse(await readFile(out+'/before.json','utf8'));
    assert.deepEqual(results.shop.map(s=>s.first20),before.shop.map(s=>s.first20),'Shop first page still matches');
    assert.deepEqual(results.samples.map(s=>s.content),before.samples.map(s=>s.content),'Same public product facts, offers, media, sizes and content');
    assert.ok(results.samples.every(s=>s.errors.length===0),'No page error in the live product journeys');
  }
  results.ok=true;
}finally{
  await writeFile(out+'/'+phase+'.json',JSON.stringify(results,null,2));await browser.close();
}
