import 'server-only';

import {cacheLife, cacheTag} from 'next/cache';
import {readApprovedStorefrontProductDetailV1} from '@/lib/storefrontProductDetailReadModelServer';
import {readLandingCollectionMembers, readProductCollectionLinks, readProductLandingLinks, type ProductLandingLink} from '@/lib/searchProductLandingLinks';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {breadcrumbCollection as pickBreadcrumbCollection, selectRelatedProducts} from '@/lib/storefrontRelatedProducts';
import {
  STOREFRONT_CACHE_TAGS,
  storefrontCacheTagForProduct,
} from '@/lib/storefrontCacheInvalidation';
import type {StorefrontProduct} from '@/lib/types';

export type CachedStorefrontProductPresentation = {
  product: StorefrontProduct | null;
  related: StorefrontProduct[];
  productCollections: ProductLandingLink[];
  /** Most specific governed collection: the BreadcrumbList parent. Null keeps the Shop fallback. */
  breadcrumbCollection: {slug:string;title:string} | null;
  error: null;
};

/**
 * Shared public PDP payload only. No cookies, headers, auth claims, review drafts,
 * owner-preview state or personalized cart data may enter this cache.
 */
export async function readCachedStorefrontProductPresentation(slug:string):Promise<CachedStorefrontProductPresentation>{
  'use cache';

  cacheLife('max');
  cacheTag(
    STOREFRONT_CACHE_TAGS.site,
    STOREFRONT_CACHE_TAGS.catalog,
    STOREFRONT_CACHE_TAGS.collections,
  );

  const product=await readApprovedStorefrontProductDetailV1(slug);
  if(!product)return{product:null,related:[],productCollections:[],breadcrumbCollection:null,error:null};

  cacheTag(storefrontCacheTagForProduct(String(product.canonical_product_id)));
  // Phase-D governed links drive "Complete the look" and the breadcrumb (unchanged); the display list
  // also names collections published later through the ACTIVE Search Release (capped, see helper).
  const landingLinks=await readProductLandingLinks(String(product.canonical_product_id));
  const productCollections=await readProductCollectionLinks(String(product.canonical_product_id),landingLinks);

  // Rank slim catalog cards using the existing shared collection and catalog reads.
  let related:StorefrontProduct[]=[];
  let breadcrumbCollection:{slug:string;title:string}|null=null;
  try{
    const members=await readLandingCollectionMembers(landingLinks);
    const id=String(product.canonical_product_id);
    related=selectRelatedProducts(id,members,await readCachedApprovedStorefrontCatalogV1());
    breadcrumbCollection=pickBreadcrumbCollection(id,members);
  }catch{
    console.warn('feya_pdp_related_products_unavailable_v1');
  }

  return{product,related,productCollections,breadcrumbCollection,error:null};
}
