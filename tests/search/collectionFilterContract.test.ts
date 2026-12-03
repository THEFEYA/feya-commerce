import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

test('governed collection pages reuse the exact canonical Shop filter component', () => {
  const source = readFileSync('app/collections/[slug]/page.tsx','utf8');
  const helper = readFileSync('lib/searchLandingPageServer.ts','utf8');
  assert.match(source,/import \{ShopClient\} from '@\/components\/ShopClient'/);
  assert.match(source,/readCachedSearchLandingRelease/);
  assert.match(helper,/attachStorefrontFacets\(release\.products\)/);
  assert.match(source,/<ShopClient key=\{canonicalPath\} products=\{facetedProducts\} embedded catalogPath=\{path\}/);
  assert.match(source,/navigation=\{strictNavigation\} initialNavigation=\{initialNavigation\}/);
});

test('embedded ShopClient preserves membership scope and only filters the supplied products', () => {
  const source = readFileSync('components/ShopClient.tsx','utf8');
  assert.match(source,/embedded = false/);
  assert.match(source,/filterShopProducts\(products, deferredFilters\)/);
  // Festival Skirts mirrors its saved look in its own collection URL.
  assert.match(source,/if \(navigation \|\| \(embedded\s*&&\s*catalogPath\s*!==\s*FESTIVAL_SKIRTS_PATH\) \|\| typeof window==='undefined'\) return;/);
  assert.match(source,/catalogPath===FESTIVAL_SKIRTS_PATH\s*\?\s*catalogPageHref\(1,\s*filters,\s*catalogPath\)\s*:\s*shopPageHref\(1,\s*filters\)/);
  assert.doesNotMatch(source,/fetch\(|supabase/i);
});
