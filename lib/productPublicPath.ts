import {PRODUCT_PUBLIC_SLUG_NAMES} from '../config/productPublicSlugNames.ts';

/**
 * product_slug stays the internal identity (approved-copy hashes, checkout, Search Release).
 * Everything a visitor or crawler sees goes through these functions. Idempotent; a slug
 * without a public name (not one of the 207 PDPs) is returned unchanged.
 */
export function publicProductSlug(slug: string): string {
  const id = /-(\d{10})$/.exec(slug)?.[1];
  const name = id && Object.hasOwn(PRODUCT_PUBLIC_SLUG_NAMES, id) ? PRODUCT_PUBLIC_SLUG_NAMES[id] : null;
  return name ? name + '-' + id : slug;
}

export function publicProductPath(slug: string): string {
  return '/shop/' + publicProductSlug(slug);
}

/** Maps a governed path (Search Release, sitemap) to its public address; other paths are unchanged. */
export function publicSitePath(path: string): string {
  return path.startsWith('/shop/') ? publicProductPath(path.slice('/shop/'.length)) : path;
}
