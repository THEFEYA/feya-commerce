import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DIRECTORY_SECTIONS, HOME_COSTUME_PIECES } from '../../config/collectionDirectoryEdits.ts';
import { buildHomeEditorialCatalog, homeEditorialProductIds, HOME_EDITORIAL_LINKS } from '../../lib/homeEditorialCatalog.ts';
import type { StorefrontProduct } from '../../lib/types.ts';

const sample = (id: string, extra: Partial<StorefrontProduct> = {}) => ({
  canonical_product_id: id, product_slug: `look-${id}`, card_title: 'Stage look',
  primary_image_url: `https://i.etsystatic.com/${id}.jpg`, min_price: 123.45,
  currency: 'EUR', ...extra,
} as StorefrontProduct);

test('homepage selects distinct, priced listings from the current corpus for four occasions and the men’s edit', () => {
  const ids = homeEditorialProductIds();
  const products = ids.map(id => sample(id));
  const { events, men } = buildHomeEditorialCatalog(products);
  assert.deepEqual(events.map(e => [e.group,e.label]), [['Performance','Showgirl'],['Performance','Pole Dancer'],['Events','Carnival'],['Events','Halloween']]);
  assert.deepEqual(events.map(event => event.pieces.map(piece => piece.id)), [
    ['7bc4e89c-155d-45b8-982f-46253b7ed18d', '6a4c1f02-8f02-4aca-b70d-8d9ac66b9b40'],
    ['17de9c7b-53d0-4a7d-90d0-3e79f26e3489', 'b28d72d8-330b-400f-b595-124edc3f78f3'],
    ['d0625355-308f-4edd-9c28-e358491c12a3', '5cd806f8-8aaa-4b6e-ae6a-4acc716677a2'],
    ['2a39f8ec-b5c3-403c-8f1a-7e10bb0ab829', '32b1e29b-d709-4e00-a95c-6ad0b4c92704'],
  ]);
  for (const event of events) {
    assert.equal(event.pieces.length, 2);
    assert.equal(new Set(event.pieces.map(p => p.id)).size, 2);
    assert.ok(event.pieces.every(p => p.href === `/shop/look-${p.id}` && p.sale === 123.45));
  }
  assert.equal(men.length, 4);
  const withoutFirst = buildHomeEditorialCatalog(products.map(p => p.canonical_product_id === men[0].id ? { ...p, needs_price_review: true } : p));
  assert.equal(withoutFirst.men.length, 4);
  assert.ok(withoutFirst.men.every(p => p.id !== men[0].id));
  const empty = buildHomeEditorialCatalog([]);
  assert.deepEqual(empty.men, []);
  assert.ok(empty.events.every(e => e.href && e.pieces.length === 0));
  assert.equal(new URL(HOME_EDITORIAL_LINKS.couples, 'https://thefeya.com').searchParams.get('audience'), 'Couples');
});

test('live homepage renders the approved collection arc, occasions, paired looks and four-card armor band in order', () => {
  const page = readFileSync('app/page.tsx','utf8');
  assert.match(page, /<CoutureTop\s*\/>[\s\S]*?<PublicHomeEditorial products=\{homeProducts\}\s*\/>[\s\S]*?<CoutureTrust\s*\/>[\s\S]*?<PublicHomeCatalogRail products=\{homeProducts\}\s*\/>/);
  assert.match(page, /if \(review\.status === 'review'\)[\s\S]*?<ClosedReviewHome byId=\{byId\}/);
  const editorial = readFileSync('components/home-editorial/HomeEditorial.tsx','utf8');
  assert.match(editorial, /<OccasionSelector[\s\S]*?<FeatureTiles\s*\/>[\s\S]*?Men’s Futuristic Armor[\s\S]*?<HomeCostumePieces/);
  assert.match(editorial, /couples-playa-05\.webp/);
  const occasions = readFileSync('components/home-editorial/OccasionSelector.tsx','utf8');
  assert.match(occasions, /events-showgirl\.webp/);
  assert.match(occasions, /aria-pressed=\{/);
  for (const path of ['couples-playa-05','events-showgirl','events-pole','events-carnival','events-halloween','gold-dragon','mirror-bunny','silver-armor']) {
    const file = readFileSync(`public/assets/home-editorial/${path}.webp`);
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  }
});

test('the five home costume edits reuse the directory selections and the cached home catalog', () => {
  const directory = DIRECTORY_SECTIONS.find(section => section.id === 'pieces')!;
  const edits = HOME_COSTUME_PIECES.collections;
  assert.equal(HOME_COSTUME_PIECES.feature, 'shoulder-armor');
  assert.deepEqual(edits.map(edit => edit.slug), ['shoulder-armor', 'festival-skirts', 'rave-tops', 'bodysuits', 'mens-chest-harnesses']);
  const products = homeEditorialProductIds().map(id => sample(id));
  const {productIndex} = buildHomeEditorialCatalog(products);
  for (const edit of edits) {
    const original = directory.collections.find(collection => collection.slug === edit.slug)!;
    if (edit.slug === 'shoulder-armor') {
      assert.deepEqual(edit.productIds, [
        '043406cd-0a96-45c5-8796-57c5cc4b276e', 'f746beae-43c9-4f4f-8307-301d136eda58',
        '818a1991-46e2-4628-ac61-6db77314c9af', '0395cb11-424f-407f-a849-7ee3b617ab57',
      ]);
      assert.deepEqual({...edit, productIds: original.productIds}, original);
      assert.notDeepEqual(edit.productIds, original.productIds);
    } else {
      assert.equal(edit, original);
    }
    assert.ok(edit.productIds.every(id => productIndex.has(id)));
  }
  const id = edits[0].productIds[0];
  assert.equal(buildHomeEditorialCatalog([sample(id, {primary_image_url: null})]).productIndex.has(id), false);
});
