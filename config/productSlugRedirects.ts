import {SHORT_PRODUCT_ADDRESSES} from './productPublicSlugNames.ts';
import {PRODUCT_SOURCE_SLUGS} from './productSourceSlugs.ts';
import {publicProductSlug} from '../lib/productPublicPath.ts';

/** One permanent hop from each former PDP address; query strings (variant, UTM) are kept by Next. */
export function productSlugRedirects(short: boolean = SHORT_PRODUCT_ADDRESSES) {
  return PRODUCT_SOURCE_SLUGS
    .map(slug => ({source: '/shop/' + slug, destination: '/shop/' + publicProductSlug(slug, short), permanent: true as const}))
    .filter(({source, destination}) => source !== destination);
}

export const PRODUCT_SLUG_REDIRECTS = productSlugRedirects();
