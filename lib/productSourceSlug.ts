import {PRODUCT_SOURCE_SLUGS} from '../config/productSourceSlugs.ts';
import {publicProductSlug} from './productPublicPath.ts';

const sourceByPublic = new Map(PRODUCT_SOURCE_SLUGS.map(slug => [publicProductSlug(slug), slug]));

/** Resolves a requested public slug to the internal product_slug. Unknown slugs are unchanged. */
export function sourceProductSlug(slug: string): string {
  return sourceByPublic.get(slug) ?? slug;
}

export function sourceSitePath(path: string): string {
  return path.startsWith('/shop/') ? '/shop/' + sourceProductSlug(path.slice('/shop/'.length)) : path;
}
