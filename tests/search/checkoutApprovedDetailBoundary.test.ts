import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('checkout prices use only the governed uncached PDP reader and operation-local memo',()=>{
  const checkout=readFileSync('lib/payments/checkoutService.ts','utf8');
  const detail=readFileSync('lib/storefrontProductDetailReadModelServer.ts','utf8');
  assert.match(checkout,/import \{readApprovedStorefrontProductDetailV1\} from/);
  assert.match(checkout,/cache\.set\(slug, await readApprovedStorefrontProductDetailV1\(slug\)\)/);
  assert.doesNotMatch(checkout,/readCachedStorefrontProductPresentation|readCachedApprovedStorefrontCatalog|readProductLandingLinks|readLandingCollectionMembers/);
  assert.match(checkout,/const cache = new Map<string, StorefrontProduct \| null>\(\)/);
  assert.match(checkout,/await priceCheckout\(request, request\.country, priceCartLineForQuote\)/);
  assert.match(checkout,/await priceCheckout\(request, request\.address\.country\)/);
  assert.match(checkout,/const catalog = await priceLines\(request\.lines, priceLine\)/);
  assert.doesNotMatch(detail,/'use cache'|unstable_cache/);
  assert.match(detail,/return applyStorefrontProductSale\(applyPublishedProductPrices\(corrected\)\)/);
});
