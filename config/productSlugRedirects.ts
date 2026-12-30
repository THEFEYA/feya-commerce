import {PRODUCT_SOURCE_SLUGS} from './productSourceSlugs.ts';
import {publicProductPath} from '../lib/productPublicPath.ts';

/** One permanent hop from each former PDP address; query strings (variant, UTM) are kept by Next. */
export const PRODUCT_SLUG_REDIRECTS = PRODUCT_SOURCE_SLUGS
  .map(slug => ({source: '/shop/' + slug, destination: publicProductPath(slug), permanent: true as const}))
  .filter(({source, destination}) => source !== destination);
