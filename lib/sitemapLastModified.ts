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
  /** #336 published the directory of 18 collections and 65 curated selections. */
  collectionDirectory: '2026-12-04',
  /** #348 changed the Our Story heading and editorial content. */
  about: '2026-12-05',
  /** #364 published free domestic Nova Poshta delivery and the shipping country calendar. */
  shipping: '2026-12-06',
  /** #356–358 published the new home sections and navigation. */
  home: '2026-12-06',
  /** #359 changed the displayed prices on the 207 PDPs and their collection cards. */
  cataloguePrices: '2026-12-06',
} as const;

/** The documented last content release for a sitemap path, or undefined when none is documented. */
export function sitemapLastModified(path: string): string | undefined {
  if (path.startsWith('/shop/') || path.startsWith('/collections/')) return SITEMAP_RELEASE_DATES.cataloguePrices;
  if (path === '/') return SITEMAP_RELEASE_DATES.home;
  if (path === '/collections') return SITEMAP_RELEASE_DATES.collectionDirectory;
  if (path === '/about') return SITEMAP_RELEASE_DATES.about;
  if (path === '/shipping') return SITEMAP_RELEASE_DATES.shipping;
  if (/^\/(care|contact|returns|size-guide)$/.test(path)) return SITEMAP_RELEASE_DATES.storefrontBaseline;
  return undefined;
}
