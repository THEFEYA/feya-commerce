import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogPageHref, defaultShopFilters} from '../../lib/shopCatalogNavigation.ts';

const shop = readFileSync('components/ShopClient.tsx', 'utf8');
const pagination = readFileSync('components/ShopPagination.tsx', 'utf8');
const loadMore = shop.slice(shop.indexOf(') : canLoadMore ? ('), shop.indexOf('</main>', shop.indexOf(') : canLoadMore ? (')));

test('the first catalog page exposes a next-page link with the current filter and route', () => {
  assert.ok(loadMore.includes('href={catalogPageHref(Math.floor(visibleCount / PAGE_SIZE) + 1, filters, catalogPath)}'));
  const filters = {...defaultShopFilters(), persona: ['Warrior']};
  for (const path of ['/shop', '/collections/shoulder-armor']) {
    const url = new URL(catalogPageHref(2, filters, path), 'https://thefeya.com');
    assert.equal(url.pathname, path);
    assert.equal(url.searchParams.get('page'), '2');
    assert.equal(url.searchParams.get('persona'), 'Warrior');
  }
});

test('ordinary activation reveals more cards and modified clicks follow the link', () => {
  assert.match(loadMore, /if \(event\.button !== 0 \|\| event\.metaKey \|\| event\.ctrlKey \|\| event\.shiftKey \|\| event\.altKey\) return;\s*event\.preventDefault\(\);\s*setVisibleCount/);
  assert.match(loadMore, /Show 20 more\s*<\/a>/);
  assert.ok(pagination.includes('href={catalogPageHref(page + 1, filters, basePath)}>Show 20 more</a>'));
});

test('embedded discovery grids reveal more in place', () => {
  assert.match(loadMore, /embedded && !syncCollectionUrl \? \(\s*<button onClick=\{\(\) => setVisibleCount/);
  assert.match(loadMore, /Show 20 more\s*<\/button>/);
});
