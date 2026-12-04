import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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
  assert.match(page, /<CoutureTop\s*\/>[\s\S]*?<PublicHomeEditorial\s*\/>[\s\S]*?<CoutureTrust\s*\/>/);
  assert.match(page, /if \(review\.status === 'review'\)[\s\S]*?<ClosedReviewHome byId=\{byId\}/);
  const editorial = readFileSync('components/home-editorial/HomeEditorial.tsx','utf8');
  assert.match(editorial, /<OccasionSelector[\s\S]*?<FeatureTiles\s*\/>[\s\S]*?Men’s Futuristic Armor/);
  assert.match(editorial, /couples-playa-05\.webp/);
  const occasions = readFileSync('components/home-editorial/OccasionSelector.tsx','utf8');
  assert.match(occasions, /events-wings\.webp/);
  assert.match(occasions, /aria-pressed=\{/);
  for (const path of ['couples-playa-05','events-wings','gold-dragon','mirror-bunny','silver-armor']) {
    const file = readFileSync(`public/assets/home-editorial/${path}.webp`);
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  }
});
