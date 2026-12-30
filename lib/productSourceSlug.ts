import {PRODUCT_SOURCE_SLUGS} from '../config/productSourceSlugs.ts';
import {shortProductName} from './productPublicPath.ts';

const sourceByPublic = new Map(PRODUCT_SOURCE_SLUGS.map(slug => [shortProductName(slug) ?? slug, slug]));

/** Resolves a short public name to the internal product_slug, also after a rollback. Unknown slugs are unchanged. */
export function sourceProductSlug(slug: string): string {
  return sourceByPublic.get(slug) ?? slug;
}

export function sourceSitePath(path: string): string {
  return path.startsWith('/shop/') ? '/shop/' + sourceProductSlug(path.slice('/shop/'.length)) : path;
}
