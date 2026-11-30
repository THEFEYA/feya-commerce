import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { REVIEWED_PRODUCT_NAMING_20261130 } from '../../lib/storefrontReviewedProductNamingCatalog.ts';
import {
  applyReviewedProductNamingCard,
  applyReviewedProductNamingCollectionCard,
  applyReviewedProductNamingCopy,
  reviewedProductNaming,
} from '../../lib/storefrontReviewedProductNaming.ts';
import { reviewedProductSearchTitle } from '../../lib/storefrontReviewedProductSearchTitle.ts';
import { danceCostumeReview } from '../../lib/storefrontReviewedDanceCostume.ts';

const entries = REVIEWED_PRODUCT_NAMING_20261130;
const changed = entries.filter(entry => entry.change);
const sample = changed.find(entry => entry.canonicalProductId.startsWith('b524764b'))!;
const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function copyFor(entry: typeof sample, overrides: Partial<{ title: string; h1: string; path: string }> = {}) {
  return {
    metadata: { title: overrides.title ?? entry.previousTitle, description: 'Approved description stays.', canonical_path: overrides.path ?? '/shop/' + entry.productSlug },
    draft: { h1: overrides.h1 ?? entry.previousH1, intro: 'Approved intro stays.', pdp_blocks: [{ block_key: 'about_this_piece', body: 'Approved block stays.' }] },
  } as never;
}

test('catalog covers the 206 bound products (the dance costume keeps its own review) and 70 owner-approved renames', () => {
  assert.equal(entries.length, 206);
  assert.equal(changed.length, 70);
  assert.equal(new Set(entries.map(entry => entry.canonicalProductId)).size, 206);
  assert.ok(!entries.some(entry => entry.canonicalProductId === danceCostumeReview.productId));
});

test('every PDP name and effective title tag is unique across the catalogue', () => {
  const h1s = [...entries.map(entry => norm(entry.h1)), norm(danceCostumeReview.title)];
  assert.equal(new Set(h1s).size, h1s.length);
  const titles = entries.map(entry => norm(reviewedProductSearchTitle(
    { canonicalProductId: entry.canonicalProductId, slug: entry.productSlug, contentHash: entry.contentHash }, entry.previousTitle)));
  assert.equal(new Set([...titles, norm(danceCostumeReview.title)]).size, titles.length + 1);
});

test('renamed titles stay within search-result length with the brand suffix', () => {
  for (const entry of changed) {
    assert.ok(entry.h1.length <= 60, entry.h1);
    assert.ok((entry.title + ' | TheFEYA').length <= 70, entry.title);
  }
});

test('PDP copy gets the new H1 and title only on the exact binding; description and blocks are untouched', () => {
  const result = applyReviewedProductNamingCopy(sample.canonicalProductId, sample.contentHash, copyFor(sample)) as any;
  assert.equal(result.draft.h1, sample.h1);
  assert.equal(result.metadata.title, sample.title);
  assert.equal(result.metadata.description, 'Approved description stays.');
  assert.deepEqual(result.draft.pdp_blocks, [{ block_key: 'about_this_piece', body: 'Approved block stays.' }]);

  const unchanged = copyFor(sample);
  assert.equal(applyReviewedProductNamingCopy(sample.canonicalProductId, 'f'.repeat(64), unchanged), unchanged);
  const moved = copyFor(sample, { path: '/shop/another-slug' });
  assert.equal(applyReviewedProductNamingCopy(sample.canonicalProductId, sample.contentHash, moved), moved);
  const edited = copyFor(sample, { h1: 'A newer approved H1' });
  assert.equal(applyReviewedProductNamingCopy(sample.canonicalProductId, sample.contentHash, edited), edited);
  const other = copyFor(sample);
  assert.equal(applyReviewedProductNamingCopy(danceCostumeReview.productId, sample.contentHash, other), other);
});

test('home and shop cards take the new name only from the bound approved snapshot', () => {
  const card = { canonical_product_id: sample.canonicalProductId, product_slug: sample.productSlug, card_title: sample.previousH1, h1: sample.previousH1, seo_title: sample.previousTitle };
  const named = applyReviewedProductNamingCard(card, sample.contentHash);
  assert.equal(named.card_title, sample.h1);
  assert.equal(named.h1, sample.h1);
  assert.equal(named.seo_title, sample.title);
  assert.equal(applyReviewedProductNamingCard(card, 'e'.repeat(64)), card);
  const drifted = { ...card, h1: 'Something else' };
  assert.equal(applyReviewedProductNamingCard(drifted, sample.contentHash), drifted);
});

test('collection cards show the PDP name instead of the marketplace listing title, never on another slug', () => {
  const card = { canonical_product_id: sample.canonicalProductId, product_slug: sample.productSlug, card_title: 'Gold Amazon Armor Set – Female Warrior Costume, Fantasy Festival Outfit', h1: 'Gold Amazon Armor Set – Female Warrior Costume, Fantasy Festival Outfit' };
  assert.equal(applyReviewedProductNamingCollectionCard(card).card_title, sample.collectionCaption);
  const moved = { ...card, product_slug: 'some-other-slug' };
  assert.equal(applyReviewedProductNamingCollectionCard(moved), moved);
  const performance = reviewedProductNaming('e46d7064-6d80-42db-b321-beb8bbdccc69');
  assert.equal(performance?.collectionCaption, 'Silver Go-Go Dancer Outfit with Harness Top and Skirt');
});

test('slim metadata fallback returns the reviewed title only for the exact previous title', () => {
  const product = { canonicalProductId: sample.canonicalProductId, slug: sample.productSlug, contentHash: sample.contentHash };
  assert.equal(reviewedProductSearchTitle(product, sample.previousTitle), sample.title);
  assert.equal(reviewedProductSearchTitle(product, 'Some other title'), 'Some other title');
  assert.equal(reviewedProductSearchTitle({ ...product, contentHash: 'd'.repeat(64) }, sample.previousTitle), sample.previousTitle);
});

test('the release changes names only: wiring touches no description, price, media or layout code', () => {
  const source = readFileSync(new URL('../../lib/storefrontReviewedProductNaming.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /pdp_blocks|_price|price_|media_gallery|primary_image/);
  const pinned = readFileSync(new URL('../../lib/seoPublishedPinnedPdpServer.ts', import.meta.url), 'utf8');
  assert.match(pinned, /applyReviewedProductNamingCopy\(source\.canonical_product_id, pin\.content_sha256, source\.copy\)/);
  // Collection grids keep their existing order: captions are renamed after the established sort.
  const landing = readFileSync(new URL('../../lib/searchLandingPageServer.ts', import.meta.url), 'utf8');
  assert.match(landing, /\.sort\(\(a,b\) => String\(a\.card_title[^\n]*\n[^\n]*\n\s*\.map\(\(row\) => applyReviewedProductNamingCollectionCard\(row\)\);/);
});
