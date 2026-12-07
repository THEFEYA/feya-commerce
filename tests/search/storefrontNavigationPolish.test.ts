import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = (path:string) => readFileSync(path,'utf8');
test('percentage is a full product detail annotation, never a miniature or cart annotation',()=>{
  const price = read('components/SalePrice.tsx');
  assert.match(price, /variant === 'pdp' && percent > 0/);
  assert.match(price, /<del className=/);
});
test('catalog copy disclosure is a text action, distinct from the single global page jump',()=>{
  const text = read('components/OwnerShopSeoText.tsx');
  assert.match(text, />Read more</);
  assert.match(text, />Show less</);
  assert.doesNotMatch(text, /ChevronDown|rounded-full/);
  assert.match(read('app/layout.tsx'), /<CatalogScrollControl \/>/);
  assert.doesNotMatch(read('components/ShopClient.tsx'), /CatalogScrollControl/);
  assert.match(read('components/CatalogScrollControl.tsx'), /BATCH_SIZE = 20/);
  assert.match(read('components/CatalogScrollControl.tsx'), /Go to bottom/);
});
test('mobile and desktop remove redundant performance collection link without altering navigation taxonomy',()=>{
  const header = read('components/Header.tsx');
  assert.equal(header.split("'Stage & Performance'").length,3);
  assert.match(header, /group.code !== 'performance_roles' \|\| child.href !== group.href/);
  assert.match(header, /group.code !== 'performance_roles' \|\| item.href !== group.href/);
});
