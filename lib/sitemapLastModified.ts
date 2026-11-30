/**
 * Sitemap <lastmod> from documented releases only (owner decision, 30 November 2026).
 *
 * Google uses lastmod as a recrawl hint when it is consistently accurate. These dates are the
 * main-branch releases that changed what a crawler receives on each page type. They are never
 * operational row timestamps (`updated_at`), which change for reasons unrelated to page content
 * (see lib/searchSitemapPolicy.ts). When a later release changes crawled content, add its date here;
 * a missing bump only leaves an older date, it never inflates one.
 */
export const SITEMAP_RELEASE_DATES = {
  /** #258 restored crawler <head> metadata on every prerendered storefront page; #250 synchronized published offers. */
  storefrontBaseline: '2026-11-23',
  /** #270 added Men's Chest Harnesses to the collection directory. */
  collectionDirectory: '2026-11-29',
  /** #277 renamed 70 PDPs and replaced every collection card caption and home card name with the PDP name. */
  productNaming: '2026-11-30',
  /** Related products in the existing "Complete the look" block and collection breadcrumbs on every PDP. */
  pdpRelatedProducts: '2026-11-30',
} as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The documented last content release for a sitemap path, or undefined when none is documented. */
export function sitemapLastModified(path: string): string | undefined {
  if (path.startsWith('/shop/')) return latest(SITEMAP_RELEASE_DATES.productNaming, SITEMAP_RELEASE_DATES.pdpRelatedProducts);
  if (path === '/') return SITEMAP_RELEASE_DATES.productNaming;
  if (path === '/collections') return SITEMAP_RELEASE_DATES.collectionDirectory;
  if (path.startsWith('/collections/')) return SITEMAP_RELEASE_DATES.productNaming;
  if (/^\/(about|care|contact|returns|shipping|size-guide)$/.test(path)) return SITEMAP_RELEASE_DATES.storefrontBaseline;
  return undefined;
}

function latest(...dates: string[]): string {
  for (const date of dates) if (!DAY.test(date)) throw new Error('SITEMAP_RELEASE_DATE_INVALID');
  return [...dates].sort().at(-1)!;
}
