import {PRODUCT_PUBLIC_SLUG_NAMES, SHORT_PRODUCT_ADDRESSES} from '../config/productPublicSlugNames.ts';

/** The short public name of an internal product_slug, or null when it has none. */
export function shortProductName(slug: string): string | null {
  const key = /-(\d{10})$/.exec(slug)?.[1];
  return key && Object.hasOwn(PRODUCT_PUBLIC_SLUG_NAMES, key) ? PRODUCT_PUBLIC_SLUG_NAMES[key] : null;
}

/**
 * product_slug stays the internal identity (approved-copy hashes, checkout, Search Release).
 * Everything a visitor or crawler sees goes through these functions. Idempotent; a slug
 * without a public name (not one of the 207 PDPs) is returned unchanged.
 */
export function publicProductSlug(slug: string, short: boolean = SHORT_PRODUCT_ADDRESSES): string {
  return (short ? shortProductName(slug) : null) ?? slug;
}

export function publicProductPath(slug: string): string {
  return '/shop/' + publicProductSlug(slug);
}

/** Maps a governed path (Search Release, sitemap) to its public address; other paths are unchanged. */
export function publicSitePath(path: string): string {
  return path.startsWith('/shop/') ? publicProductPath(path.slice('/shop/'.length)) : path;
}
