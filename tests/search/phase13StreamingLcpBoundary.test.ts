import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('home footer is revealed in the same streaming boundary as the body; review/cache boundaries remain unchanged',()=>{
  const home=readFileSync('app/page.tsx','utf8');
  assert.match(home,/<Suspense fallback=\{<HomeBodyFallback \/>\}>\s*<HomeBody \/>\s*<Footer \/>\s*<\/Suspense>/);
  assert.match(home,/await connection\(\)/);
  assert.match(home,/readCachedHomePresentationProducts/);
  assert.equal((home.match(/<Footer \/>/g)||[]).length,1);
});
test('only first two standalone Shop card primary images have priority; geometry, lazy hover and other card callers unchanged',()=>{
  const shop=readFileSync('components/ShopClient.tsx','utf8');
  const card=readFileSync('components/ProductCard.tsx','utf8');
  assert.match(shop,/priorityMedia=\{!embedded && catalogPath === '\/shop' && index < 2\}/);
  assert.equal((shop.match(/priorityMedia=/g)||[]).length,1);
  assert.match(card,/priorityMedia = false/);
  assert.match(card,/loading=\{priorityMedia \? 'eager' : 'lazy'\} fetchPriority=\{priorityMedia \? 'high' : undefined\}/);
  assert.match(card,/alt="" fill sizes=\{cardSizes\} loading="lazy"/);
  assert.match(card,/prefetch=\{false\}/);
});
