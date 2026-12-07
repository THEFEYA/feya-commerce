import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');
test('mobile menu has one link per parent, preserves desktop link behavior, and resets only intentional non-anchor navigation',()=>{
  const header=read('components/Header.tsx');
  const mobile=header.slice(header.indexOf('id="mobile-site-navigation"'));
  assert.doesNotMatch(mobile,/mobileOverview|View all|All products/);
  assert.match(header,/onMobileNavigate && !item\.href\.includes\('#'\) \? false : undefined/);
  assert.match(header,/onClick=\{onNavigate\}/);
  assert.match(header,/if \(!href\.includes\('#'\)\) window\.scrollTo\(\{top:0,behavior:'instant'\}\)/);
  assert.doesNotMatch(read('components/NavigationBranch.module.css'),/\.mobileDisclosure\s*\{[^}]*border-inline-start/);
});
test('mobile-only catalog spacing and three rows of color filters leave desktop grid intact',()=>{
  const css=read('app/v13Public.css');
  assert.match(css,/\[data-storefront-hub-intro\]/);
  assert.match(css,/dialog\[aria-label="Catalog filters"\] \[data-color-filter-grid\]\s*\{\s*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css,/button:nth-child\(9\):nth-last-child\(2\)/);
  assert.match(read('components/ShopClient.tsx'),/data-color-filter-grid className="grid grid-cols-2/);
  assert.match(read('components/OwnerV13EventsHub.tsx'),/data-storefront-hub-intro/);
  assert.match(read('components/OwnerV13StyleHub.tsx'),/data-storefront-hub-intro/);
  assert.match(read('components/CollectionsDirectory.module.css'),/\.directory:not\(\.homePieces\) \{ --header-space: 4\.25rem/);
  assert.match(read('components/ContactCompact.module.css'),/\.social > div \{ flex-wrap:nowrap; gap:5px; \}/);
});
