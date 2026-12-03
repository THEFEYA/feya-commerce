import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';
import { readApprovedStorefrontCardProductsV1 } from '@/lib/storefrontCardReadModelServer';
import { STOREFRONT_CACHE_TAGS } from '@/lib/storefrontCacheInvalidation';
import type { StorefrontProduct } from '@/lib/types';

export async function readCachedApprovedStorefrontCatalogV1(): Promise<StorefrontProduct[]> {
  if (process.env.VERCEL_ENV === 'preview'
    && process.env.VERCEL_GIT_COMMIT_REF === 'perf/shop-v4-remote-cache-lab-20261203') {
    const start = performance.now();
    const products = await readDiagnosticRemoteCatalog();
    console.info('feya_shop_remote_cache_probe_v1', JSON.stringify({
      rows: products.length,
      elapsed_ms: Math.round(performance.now() - start),
    }));
    return products;
  }
  return readLocalCatalog();
}

async function readLocalCatalog(): Promise<StorefrontProduct[]> {
  'use cache';
  cacheLife('max');
  cacheTag(STOREFRONT_CACHE_TAGS.site, STOREFRONT_CACHE_TAGS.catalog);
  return readApprovedStorefrontCardProductsV1();
}

async function readDiagnosticRemoteCatalog(): Promise<StorefrontProduct[]> {
  'use cache: remote';
  cacheLife('max');
  cacheTag(STOREFRONT_CACHE_TAGS.site, STOREFRONT_CACHE_TAGS.catalog, 'feya-shop-remote-probe-20261203');
  return readApprovedStorefrontCardProductsV1();
}
