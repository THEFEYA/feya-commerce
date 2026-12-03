import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {catalogFromHtml} from './shop-public-fixture.mjs';

const origin = 'https://thefeya.com';
const folder = 'runtime-results/shop-font-public';
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
await mkdir(folder, {recursive:true});
const expected = phase === 'before' ? '72a1cbb142f630f2291af4bbdfd6241e43facef2'
  : (await readFile(folder + '/expected-after.txt', 'utf8')).trim();
const cards = 'a[data-testid^="product-card-"]';
const hints = 'link[rel="preload"][as="image"][media="(max-width: 639px)"]';
const result = {phase, expected, startedAt:new Date().toISOString(), samples:[]};
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function readRevision() {
  const res = await fetch(origin + '/api/production-revision', {cache:'no-store',signal:AbortSignal.timeout(20000)});
  assert.equal(res.status, 200);
  const rev = await res.json();
  assert.equal(rev.production, true);
  assert.equal(rev.sha, expected);
  return rev.sha;
}
function median(values) {
  const ordered = [...values].sort((a,b) => a-b);
  return Math.round((ordered[Math.floor((ordered.length-1)/2)] + ordered[Math.floor(ordered.length/2)])/2);
}
function sortedObject(x) {
  if (Array.isArray(x)) return x.map(sortedObject);
  if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.keys(x).sort().map(k => [k, sortedObject(x[k])]));
}
const browser = await chromium.launch({channel:'chrome',headless:true});
result.chrome = browser.version();
const pages={shop:'/shop',home:'/',collection:'/collections/shoulder-armor',pdp:'/shop/apocalyptic-warrior-men-s-costume-burning-man-gold-armor-outfit-rave-festival-fashion-steampunk-leather-shoulders-futuristic-dune-wear-4348580005'};
const afterHintCount=2;
async function sample(width,route='shop',savedChoice=false) {
  const context = await browser.newContext({viewport:{width,height:width===1440?900:width===390?844:width===375?812:800},deviceScaleFactor:width===1440?1:2,isMobile:width!==1440,hasTouch:width!==1440,locale:'en-US',serviceWorkers:'block'});
  try {
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    if(width!==1440)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    if(width!==1440)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if(savedChoice)await page.addInitScript(()=>localStorage.setItem('feya_analytics_consent_v1','denied'));
    await page.addInitScript(() => {
      window.shopVitals = {lcp:null, cls:0, paints:{}};
      const tag=()=>{
        const rows=document.querySelectorAll('a[data-testid^="product-card-"]');
        for(let i=0;i<Math.min(2,rows.length);i++){
          const img=rows[i].querySelector('img');
          if(img&&!img.hasAttribute('elementtiming'))img.setAttribute('elementtiming','card-'+i);
        }
        const para=document.querySelector('aside[aria-label="Analytics privacy choice"] p');
        if(para&&!para.hasAttribute('elementtiming'))para.setAttribute('elementtiming','consent');
      };
      new MutationObserver(tag).observe(document,{subtree:true,childList:true});
      if(PerformanceObserver.supportedEntryTypes.includes('element'))new PerformanceObserver(list=>{
        for(const e of list.getEntries())if(e.identifier)window.shopVitals.paints[e.identifier]=Math.round(e.renderTime||e.startTime);
      }).observe({type:'element',buffered:true});
      new PerformanceObserver(list => {
        for(const e of list.getEntries()) window.shopVitals.lcp = {ms:Math.round(e.startTime),tag:e.element?.tagName??null,consent:Boolean(e.element?.closest('aside[aria-label="Analytics privacy choice"]')),card:e.element?.closest('a')?.getAttribute('href')??null};
      }).observe({type:'largest-contentful-paint',buffered:true});
      let start = 0, last = 0, value = 0;
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (e.hadRecentInput) continue;
          if (!last || e.startTime-last>=1000 || e.startTime-start>=5000) { start=e.startTime; value=0; }
          last=e.startTime; value+=e.value;
          window.shopVitals.cls=Math.max(window.shopVitals.cls,value);
        }
      }).observe({type:'layout-shift',buffered:true});
    });
    const res = await page.goto(origin+pages[route],{waitUntil:'load',timeout:85000});
    assert.equal(res.status(),200);
    if(route==='shop')await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
    else await page.locator('h1').first().waitFor({state:'attached'});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const counters = await page.evaluate(selector => {
      const nav = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource');
      const firstRow = [...document.querySelectorAll(selector)].slice(0,2).map(link => {
        const img = link.querySelector('img');
        const matches = resources.filter(r=>r.name===img.currentSrc);
        return {start:matches[0]?Math.round(matches[0].startTime):null,end:matches[0]?Math.round(matches[0].responseEnd):null,count:matches.length};
      });
      const f=resources.filter(e=>e.name.startsWith('https://fonts.googleapis.com/')).map(e=>Math.round(e.startTime));
      const faces=[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight).sort();
      const commerceCards=[...document.querySelectorAll(selector)].slice(0,40).map(x=>[x.getAttribute('href'),x.querySelector('h3')?.textContent?.trim(),x.querySelector('img')?.getAttribute('alt')]);
      const envelope={title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.href??null,h1:document.querySelector('h1')?.textContent?.trim(),cards:commerceCards};
      return {...window.shopVitals,consentPresented:Boolean(document.querySelector('aside[aria-label="Analytics privacy choice"]')),ttfb:Math.round(nav.responseStart),firstRow,fontCss:f,faces,envelope};
    },cards);
    assert.ok(counters.lcp?.ms>0);
    const headers = await res.allHeaders();
    assert.equal(counters.consentPresented,!savedChoice);
    assert.ok(counters.faces.some(x=>x.includes('Manrope')),'Approved face was loaded');
    assert.equal(counters.fontCss.length,1,'One stylesheet for the original fonts');
    counters.contentDigest=hash(counters.envelope);delete counters.envelope;
    return {width,route,savedChoice,...counters,errors,cache:headers['x-vercel-cache']??null,pop:headers['x-vercel-id']?.split('::')[0]??null,age:headers.age??null};
  } finally { await context.close(); }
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
  assert.equal(await page.locator(hints).count(),phase==='before'?0:afterHintCount);
  if (phase==='after' && afterHintCount===2) {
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
try {
  await readRevision();
  const response=await fetch(origin+'/shop',{signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200);
  const fixture=catalogFromHtml(await response.text());
  result.publicCatalog={count:fixture.products.length,digest:hash(sortedObject(fixture.products)),first20:hash(fixture.firstPage)};
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'en-US',serviceWorkers:'block'});
  page.setDefaultTimeout(18000);
  page.setDefaultNavigationTimeout(60000);
  const errors=[];
  page.on('pageerror',e=> errors.push({route:new URL(page.url()).pathname,message:e.message}));
  result.shop=await shopJourney(page);
  result.quote=await buyJourney(page);
  result.browserErrors=errors;
  await page.close();
  for(const [width,route,savedChoice] of [
    ...[390,360,375,360,390,375,390,360,360,390,375,360,390,375,390,360].map(w=>[w,'shop',false]),
    [360,'shop',true],[390,'shop',true],
    ...Array.from({length:3},()=>[[390,'home',false],[1440,'home',false],[390,'pdp',false],[390,'collection',false]]).flat()
  ]){
    const entry=await sample(width,route,savedChoice);
    result.samples.push(entry);
    console.log('SHOP_FONT_SAMPLE',phase,width,route,savedChoice,entry.lcp.ms,entry.cache,entry.pop);
  }
  result.metrics={};
  const groups=new Map();
  for(const e of result.samples){
    const key=e.route+'-'+e.width+(e.savedChoice?'-returning':'');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(e);
  }
  function optional(values){const finite=values.filter(x=>typeof x==='number'&&Number.isFinite(x));return finite.length?median(finite):null;}
  for(const [key,rows] of groups){
    const lcp=rows.map(s=>s.lcp.ms);
    result.metrics[key]={n:rows.length,lcp:median(lcp),min:Math.min(...lcp),max:Math.max(...lcp),ttfb:median(rows.map(s=>s.ttfb)),maxCls:Math.max(...rows.map(s=>s.cls)),rowPaint:optional(rows.map(s=>s.paints['card-0']&&s.paints['card-1']?Math.max(s.paints['card-0'],s.paints['card-1']):null)),rowReady:optional(rows.map(s=>s.firstRow.length===2&&s.firstRow.every(x=>x.end)?Math.max(...s.firstRow.map(x=>x.end)):null)),consentPaint:optional(rows.map(s=>s.paints.consent)),fontCss:optional(rows.map(s=>s.fontCss[0])),content:[...new Set(rows.map(s=>s.contentDigest))].sort(),faces:[...new Set(rows.flatMap(s=>s.faces))].sort(),cache:[...new Set(rows.map(s=>s.cache+' '+s.pop))],samples:lcp};
  }
  await readRevision();
  if (phase==='after') {
    const before=JSON.parse(await readFile(folder+'/before.json','utf8'));
    for (const field of ['publicCatalog','shop','quote']) assert.deepEqual(result[field],before[field],'Release parity '+field);
    for(const [key,v] of Object.entries(result.metrics)){
      assert.deepEqual(v.content,before.metrics[key].content,'Document/merchandise parity '+key);
      assert.deepEqual(v.faces,before.metrics[key].faces,'Loaded font families and weights '+key);
    }
  }
  result.passed=true;
  console.log('SHOP_FONT_RESULT '+JSON.stringify({phase,sha:expected,chrome:result.chrome,metrics:Object.fromEntries(Object.entries(result.metrics).map(([k,v])=>[k,{n:v.n,lcp:v.lcp,rowPaint:v.rowPaint,rowReady:v.rowReady,consent:v.consentPaint,cls:v.maxCls}])),shop:result.shop,catalog:result.publicCatalog,quote:result.quote,browserErrors:errors}));
} finally {
  await writeFile(folder+'/'+phase+'.json',JSON.stringify(result,null,2));
  await browser.close();
}
