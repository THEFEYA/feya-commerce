import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRODUCT_PUBLIC_SLUG_NAMES} from '../../config/productPublicSlugNames.ts';
import {PRODUCT_SOURCE_SLUGS} from '../../config/productSourceSlugs.ts';
import {PRODUCT_SLUG_REDIRECTS} from '../../config/productSlugRedirects.ts';
import {LEGACY_REDIRECTS} from '../../config/legacyRedirects.ts';
import {publicProductSlug, publicSitePath} from '../../lib/productPublicPath.ts';
import {sourceProductSlug, sourceSitePath} from '../../lib/productSourceSlug.ts';

const manifest = JSON.parse(readFileSync('tests/runtime/fixtures/search-v27-production-crawl.json', 'utf8'));

test('all 207 released PDPs have one unique, short, frozen public address', () => {
  const released = manifest.indexCandidates.filter((path: string) => path.startsWith('/shop/')).map((path: string) => path.slice(6)).sort();
  assert.equal(released.length, 207);
  assert.deepEqual([...PRODUCT_SOURCE_SLUGS].sort(), released);
  assert.equal(Object.keys(PRODUCT_PUBLIC_SLUG_NAMES).length, 207);
  assert.equal(new Set(PRODUCT_SOURCE_SLUGS.map(publicProductSlug)).size, 207);
  assert.equal(new Set(Object.values(PRODUCT_PUBLIC_SLUG_NAMES)).size, 207, 'names must differ without the ID too');
  for (const slug of PRODUCT_SOURCE_SLUGS) {
    const address = publicProductSlug(slug);
    assert.match(address, /^[a-z0-9]+(?:-[a-z0-9]+)*-\d{10}$/);
    assert.equal(address.slice(-11), slug.slice(-11));
    assert.ok(address.length <= 50, address);
    assert.doesNotMatch(address, /bdsm|fetish|kinky|sexy|stripper|slave|latex|maleficent|coachella/);
  }
});

test('public and internal product identity round-trip; other paths pass through', () => {
  for (const slug of PRODUCT_SOURCE_SLUGS) {
    const address = publicProductSlug(slug);
    assert.equal(sourceProductSlug(address), slug);
    assert.equal(sourceProductSlug(slug), slug);
    assert.equal(publicProductSlug(address), address, 'idempotent');
    assert.equal(sourceSitePath(publicSitePath('/shop/' + slug)), '/shop/' + slug);
  }
  for (const path of ['/', '/shop', '/collections/rave-outfits', '/shop/unknown-piece', '/shop/other-9999999999']) {
    assert.equal(publicSitePath(path), path);
    assert.equal(sourceSitePath(path), path);
  }
});

test('every former address redirects permanently in exactly one hop', () => {
  assert.equal(PRODUCT_SLUG_REDIRECTS.length, 207);
  const sources = new Set([...LEGACY_REDIRECTS, ...PRODUCT_SLUG_REDIRECTS].map(r => r.source));
  for (const r of [...LEGACY_REDIRECTS, ...PRODUCT_SLUG_REDIRECTS]) assert.ok(!sources.has(r.destination), 'chain: ' + r.source);
  assert.ok(PRODUCT_SLUG_REDIRECTS.every(r => r.permanent));
  assert.ok(readFileSync('next.config.ts', 'utf8').includes('...PRODUCT_SLUG_REDIRECTS,'));
});

test('the PDP reads by internal identity and publishes only the public address', () => {
  const page = readFileSync('app/shop/[slug]/page.tsx', 'utf8');
  assert.equal(page.split('sourceProductSlug((await params).slug)').length, 3);
  assert.equal(page.split('canonical:publicPath').length, 4);
  assert.doesNotMatch(page, /canonical:path/);
  // The 207 internal slugs stay out of every client bundle.
  for (const file of ['ProductCard', 'Header', 'CartClient', 'CartOwnerLiveReviewClient', 'SavedPiecesClient'])
    assert.doesNotMatch(readFileSync('components/' + file + '.tsx', 'utf8'), /productSourceSlug/);
});
