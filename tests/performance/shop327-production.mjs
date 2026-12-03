import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {catalogFromHtml} from './shop-public-fixture.mjs';

const origin = 'https://thefeya.com';
const folder = 'runtime-results/release327';
const phase = process.argv[2];
assert.ok(['before', 'after'].includes(phase));
await mkdir(folder, {recursive:true});
const expected = phase === 'before' ? 'a753ca1b6189d75d39b3a0bde4bd88092866928b'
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
async function sample(width) {
  const context = await browser.newContext({viewport:{width,height:width===390?844:800},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',serviceWorkers:'block'});
  try {
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.shopVitals = {lcp:null, cls:0};
      new PerformanceObserver(list => {
        for(const e of list.getEntries()) window.shopVitals.lcp = {ms:Math.round(e.startTime),tag:e.element?.tagName??null,card:e.element?.closest('a')?.getAttribute('href')??null};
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
    const res = await page.goto(origin+'/shop',{waitUntil:'load',timeout:85000});
    assert.equal(res.status(),200);
    await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const counters = await page.evaluate(selector => {
      const nav = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource');
      const firstRow = [...document.querySelectorAll(selector)].slice(0,2).map(link => {
        const img = link.querySelector('img');
        const matches = resources.filter(r=>r.name===img.currentSrc);
        return {start:matches[0]?Math.round(matches[0].startTime):null,count:matches.length};
      });
      return {...window.shopVitals,ttfb:Math.round(nav.responseStart),firstRow};
    },cards);
    assert.ok(counters.lcp?.ms>0);
    const headers = await res.allHeaders();
    return {width,...counters,errors,cache:headers['x-vercel-cache']??null,pop:headers['x-vercel-id']?.split('::')[0]??null,age:headers.age??null};
  } finally { await context.close(); }
}
async function shopJourney(page) {
  const links = () => page.locator(cards).evaluateAll(rows => rows.map(a => [a.getAttribute('href'),a.innerText.replace(/\s+/g,' ').trim(),a.querySelector('img')?.getAttribute('srcset')]));
  await page.goto(origin+'/shop',{waitUntil:'load'});
  await page.getByText('Showing 20 of 207 pieces',{exact:true}).waitFor();
  const original=await links();
  assert.equal(original.length,20);
  assert.equal(await page.locator('[data-testid="site-header"]').count(),1);
  assert.equal(await page.locator(hints).count(),phase==='before'?0:2);
  if (phase==='after') {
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
  for(const width of [390,360,390,390,360,390,390,360,390,390,360,390]) {
    const entry=await sample(width);
    result.samples.push(entry);
    console.log('SHOP327_SAMPLE',phase,width,entry.lcp.ms,entry.cache,entry.pop);
  }
  result.metrics={};
  for(const width of [390,360]) {
    const rows=result.samples.filter(s=>s.width===width);
    const lcp=rows.map(s=>s.lcp.ms);
    result.metrics[width]={n:rows.length,lcp:median(lcp),min:Math.min(...lcp),max:Math.max(...lcp),ttfb:median(rows.map(s=>s.ttfb)),maxCls:Math.max(...rows.map(s=>s.cls)),cdn:rows.map(s=>[s.cache,s.pop]),samples:lcp};
  }
  await readRevision();
  if (phase==='after') {
    const before=JSON.parse(await readFile(folder+'/before.json','utf8'));
    for (const field of ['publicCatalog','shop','quote']) assert.deepEqual(result[field],before[field],'Release parity '+field);
  }
  result.passed=true;
  console.log('SHOP327_RESULT '+JSON.stringify({phase,sha:expected,chrome:result.chrome,metrics:result.metrics,shop:result.shop,catalog:result.publicCatalog,quote:result.quote,browserErrors:errors}));
} finally {
  await writeFile(folder+'/'+phase+'.json',JSON.stringify(result,null,2));
  await browser.close();
}
