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
  // Clearing an EDC color or a saved look must update that collection's URL.
  assert.match(source,/catalogPath === FESTIVAL_SKIRTS_PATH \|\| \(catalogPath === CARNIVAL_PATH && carnivalPreview\)\s*\|\| catalogPath === COSTUME_MASKS_PATH \|\| catalogPath === '\/collections\/edc-outfits'/);
  assert.ok(source.includes("if (navigation || (embedded&&!syncCollectionUrl) || typeof window==='undefined') return;"));
  assert.ok(source.includes('syncCollectionUrl?catalogPageHref(1,filters,catalogPath):shopPageHref(1,filters)'));
  assert.doesNotMatch(source,/fetch\(|supabase/i);
});
