import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { breadcrumbCollection, selectRelatedProducts } from '../../lib/storefrontRelatedProducts.ts';
import { SITEMAP_RELEASE_DATES, sitemapLastModified } from '../../lib/sitemapLastModified.ts';

const card = (id: string) => ({ canonical_product_id: id, product_slug: 'slug-' + id, card_title: 'Card ' + id }) as never;
const catalog = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(card);
const collections = [
  { slug: 'festival-outfits', title: 'Festival Outfits', productIds: ['a', 'b', 'c', 'd', 'e', 'f'] },
  { slug: 'mens-chest-harnesses', title: "Men's Chest Harnesses", productIds: ['a', 'g'] },
];

test('related products favour the most specific shared collection and never include the product itself', () => {
  const related = selectRelatedProducts('a', collections, catalog) as Array<{ canonical_product_id: string }>;
  assert.equal(related.length, 6);
  assert.equal(related[0].canonical_product_id, 'g');
  assert.ok(!related.some(item => item.canonical_product_id === 'a'));
  assert.deepEqual(related.slice(1).map(item => item.canonical_product_id), ['b', 'c', 'd', 'e', 'f']);
});

test('related products prefer the same audience before collection specificity', () => {
  const withAudience = (id: string, audience: string[]) => ({ canonical_product_id: id, product_slug: 'slug-' + id, card_title: 'Card ' + id, facets: { audience } }) as never;
  const cards = [withAudience('m1', ['Men']), withAudience('w1', ['Women']), withAudience('w2', ['Women']), withAudience('m2', ['Men'])];
  const groups = [{ slug: 'small', title: 'Small', productIds: ['m1', 'w1'] }, { slug: 'large', title: 'Large', productIds: ['m1', 'w1', 'w2', 'm2'] }];
  const related = selectRelatedProducts('m1', groups, cards) as Array<{ canonical_product_id: string }>;
  assert.deepEqual(related.map(item => item.canonical_product_id), ['m2']);
});

test('related products only come from approved storefront cards and fail empty, not wide', () => {
  assert.deepEqual(selectRelatedProducts('a', [{ slug: 'x', title: 'X', productIds: ['a', 'zz'] }], catalog), []);
  assert.deepEqual(selectRelatedProducts('a', [], catalog), []);
  assert.deepEqual(selectRelatedProducts('', collections, catalog), []);
  assert.deepEqual(selectRelatedProducts('a', collections, []), []);
});

test('breadcrumb parent is the most specific collection containing the product', () => {
  assert.deepEqual(breadcrumbCollection('a', collections), { slug: 'mens-chest-harnesses', title: "Men's Chest Harnesses" });
  assert.deepEqual(breadcrumbCollection('b', collections), { slug: 'festival-outfits', title: 'Festival Outfits' });
  assert.equal(breadcrumbCollection('zz', collections), null);
});

test('PDP breadcrumb uses the governed collection and keeps the Shop fallback', () => {
  const pdp = readFileSync('app/shop/[slug]/page.tsx', 'utf8');
  assert.match(pdp, /absoluteSiteUrl\(`\/collections\/\$\{parent\.slug\}`\)/);
  assert.match(pdp, /name: 'Shop', item: 'https:\/\/thefeya\.com\/shop'/);
  assert.match(pdp, /productBreadcrumbJsonLd\(product, slug, approvedCopy, breadcrumbCollection \?\? null\)/);
  const presentation = readFileSync('lib/storefrontProductPresentationServer.ts', 'utf8');
  assert.match(presentation, /selectRelatedProducts\(id,members,await readCachedApprovedStorefrontCatalogV1\(\)\)/);
  assert.match(presentation, /feya_pdp_related_products_unavailable_v1/);
});

test('sitemap lastmod is a documented release date per page type, never an operational timestamp', () => {
  for (const date of Object.values(SITEMAP_RELEASE_DATES)) assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(sitemapLastModified('/shop/gold-shoulders-4348580005'), '2026-12-06');
  assert.equal(sitemapLastModified('/collections/rave-outfits'), '2026-12-06');
  assert.equal(sitemapLastModified('/'), '2026-12-07');
  assert.equal(sitemapLastModified('/collections'), '2026-12-06');
  assert.equal(sitemapLastModified('/about'), '2026-12-07');
  assert.equal(sitemapLastModified('/collections/go-go-dancer-outfits'), '2026-12-07');
  assert.equal(sitemapLastModified('/collections/cosplay-costumes'), '2026-12-07');
  assert.equal(sitemapLastModified('/shipping'), '2026-12-07');
  assert.equal(sitemapLastModified('/size-guide'), '2026-12-07');
  assert.equal(sitemapLastModified('/contact'), '2026-12-07');
  assert.equal(sitemapLastModified('/care'), '2026-11-23');
  assert.equal(sitemapLastModified('/returns'), '2026-11-23');
  assert.equal(sitemapLastModified('/guides/unknown'), undefined);
  assert.equal(sitemapLastModified('/guides/what-to-wear-to-burning-man'), '2026-12-07');
  const sitemap = readFileSync('app/sitemap.ts', 'utf8');
  assert.match(sitemap, /sitemapLastModified\(item\.path\)/);
  assert.doesNotMatch(sitemap, /updated_at/);
});

test('only meaningful matches fill the eight recommendation slots', () => {
  const item = (id: string, subtypes: string[], styles: string[], personas: string[] = []) => ({
    canonical_product_id: id, facets: {audience: ['Women'], events: ['Festival'], subtypes, styles, personas},
  }) as never;
  const source = item('source', ['Shoulder', 'Tops & Bras'], ['Glam'], ['Warrior']);
  const close = item('warrior', ['Shoulder'], ['Glam'], ['Warrior']);
  const candidates = Array.from({length: 10}, (_, i) => item(String(i), ['Tops & Bras'], ['Glam']));
  const broad = item('different', ['Mask'], ['Goth']);
  const group = {slug:'festival', title:'Festival', productIds:['source','different', ...Array.from({length:50}, (_,i) => String(i))]};
  const ids = selectRelatedProducts('source', [group], [source,broad,...candidates,close]).map(card => card.canonical_product_id);
  assert.equal(ids.length, 8);
  assert.equal(ids[0], 'warrior');
  assert.ok(!ids.includes('different'));
});

test('paired outfits and sparsely tagged accessories can match on several concrete attributes', () => {
  const design = (id: string, audience: string, subtypes: string[], events: string[], styles: string[] = []) => ({
    canonical_product_id: id, photo_color_filter_values: ['Black'], facets: {audience: [audience], subtypes, events, styles},
  }) as never;
  const cards = [
    design('chest', 'Men', ['Harness'], ['Pride']), design('studded', 'Men', ['Harness'], ['Pride']),
    design('unrelated', 'Men', ['Mask'], ['Pride']),
    design('garters', 'Women', ['Harness', 'Garter'], []), design('straps', 'Women', ['Harness', 'Garter'], []),
    design('pair', 'Couples', [], [], ['Sci-Fi', 'Futuristic']), design('duo', 'Couples', [], [], ['Futuristic', 'Sci-Fi']),
    design('generic', 'Couples', [], [], ['Glam']),
  ];
  const matches = (id: string) => selectRelatedProducts(id, [], cards).map(product => product.canonical_product_id);
  assert.deepEqual(matches('chest'), ['studded']);
  assert.deepEqual(matches('garters'), ['straps']);
  assert.deepEqual(matches('pair'), ['duo']);
  assert.deepEqual(matches('generic'), []);
});
