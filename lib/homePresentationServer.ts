import 'server-only';

import {cacheLife,cacheTag} from 'next/cache';
import {homeEditorialProductIds} from '@/lib/homeEditorialCatalog';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {
  STOREFRONT_CACHE_TAGS,
  storefrontCacheTagForProduct,
} from '@/lib/storefrontCacheInvalidation';
import type {StorefrontProduct} from '@/lib/types';

/**
 * Only the curated live products used by the public homepage.
 * The request/auth review layer remains outside this shared cache.
 */
export async function readCachedHomePresentationProducts():Promise<StorefrontProduct[]>{
  'use cache';

  const ids=homeEditorialProductIds();
  cacheLife('max');
  cacheTag(
    STOREFRONT_CACHE_TAGS.site,
    STOREFRONT_CACHE_TAGS.home,
    STOREFRONT_CACHE_TAGS.catalog,
    ...ids.map((id)=>storefrontCacheTagForProduct(id)),
  );

  // Share one approved 207-product SQL result with Shop and discovery hubs.
  // Keep Home-specific selection and existing product-tag invalidation.
  const products=await readCachedApprovedStorefrontCatalogV1();
  const byId=new Map(products.map((product)=>[product.canonical_product_id,product]));

  // Missing or unpublished products are omitted. The editorial selections include alternates.
  return ids
    .map((id)=>byId.get(id))
    .filter((product):product is StorefrontProduct=>Boolean(product));
}
