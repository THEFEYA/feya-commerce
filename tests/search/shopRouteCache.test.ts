import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';

test('Phase 7 keeps one persistent slim catalog while URL state stays request-scoped',()=>{
  const page=readFileSync('app/shop/page.tsx','utf8');
  const cache=readFileSync('lib/storefrontCatalogCacheServer.ts','utf8');
  assert.match(page,/export const instant = true/);
  assert.match(page,/readCachedApprovedStorefrontCatalogV1/);
  assert.doesNotMatch(page,/await connection\(\)|from 'next\/server'/);
  const paramsIndex=page.indexOf('const params = await searchParams');
  const productsIndex=page.indexOf('const { products, error, review } = await getProducts()');
  assert.ok(paramsIndex>=0&&productsIndex>paramsIndex);
  assert.match(cache,/'use cache'/);
  assert.match(cache,/cacheLife\('max'\)/);
  assert.match(cache,/STOREFRONT_CACHE_TAGS\.site/);
  assert.match(cache,/STOREFRONT_CACHE_TAGS\.catalog/);
});

test('Phase 7 direct-filter validation, normalization and review auth stay outside the shared cache',()=>{
  const page=readFileSync('app/shop/page.tsx','utf8');
  const cache=readFileSync('lib/storefrontCatalogCacheServer.ts','utf8');
  assert.match(page,/readClosedReviewPresentation/);
  assert.match(page,/if \(reviewGate\.status === 'blocked'\) notFound\(\)/);
  assert.match(page,/const navigation = parseShopNavigation\(params,\{ignoreUnknownParams:process\.env\.VERCEL_ENV === 'production'\}\)/);
  assert.match(page,/if \(!navigation\) notFound\(\)/);
  assert.match(page,/shopNavigationHasUtilityState/);
  assert.match(page,/filteredCount===0 && navigation\.filters\.color\.length===0\) notFound\(\)/);
  assert.match(page,/shopNavigationNeedsNormalization/);
  assert.match(page,/redirect\(shopHrefWithTracking\(normalizedHref,params\)\)/);
  assert.match(page,/initialNavigation=\{initialNavigation\}/);
  assert.doesNotMatch(cache,/readClosedReviewPresentation|closedReviewRequested|cookies\(|headers\(|getClaims|getUser/);
});

test('Shop keeps a single header outside the catalog streaming boundary',()=>{
  const page=readFileSync('app/shop/page.tsx','utf8');
  assert.equal((page.match(/<Header\s*\/>/g)||[]).length,1);
  assert.match(page,/<Suspense fallback=\{null\}><Header\s*\/><\/Suspense>\s*<Suspense fallback=\{null\}><ResolvedShopPage/);
});

test('only the default Shop hints the distinct photos of the first mobile row', () => {
  const page = readFileSync('app/shop/page.tsx', 'utf8');
  const card = readFileSync('components/ProductCard.tsx', 'utf8');
  assert.ok(page.includes("normalizedHref === '/shop' ? filteredProducts.slice(0, 2) : []"));
  assert.ok(page.includes('new Set(firstRow.map(product => product.primary_image_url).filter(Boolean))'));
  assert.ok(page.includes("getImageProps({ src, alt: ''"));
  assert.ok(page.includes('imageSrcSet={props.srcSet}'));
  assert.ok(page.includes('imageSizes={props.sizes}'));
  assert.ok(page.includes('media="(max-width: 639px)"'));
  assert.ok(page.includes('sizes: storefrontCardImageSizes'));
  assert.ok(card.includes("const cardSizes = oneColumn ? storefrontSingleCardImageSizes : storefrontCardImageSizes"));
  assert.match(card, /src=\{primary\}[^>]*sizes=\{cardSizes\}/);
});

test('the product grid can stream while its below-grid buyer guide is pending', () => {
  const route = readFileSync('app/shop/page.tsx', 'utf8');
  assert.match(route, /<Suspense fallback=\{null\}><OwnerShopSeoText\/><\/Suspense>/);
  assert.ok(route.indexOf('<ShopCatalogWireClient') < route.indexOf('<OwnerShopSeoText/>'));
});
