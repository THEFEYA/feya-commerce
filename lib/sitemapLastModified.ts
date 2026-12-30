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
  /** #336 directory, #359 updated the product prices also displayed in the directory. */
  collectionDirectory: '2026-12-06',
  /** #348 editorial content; #387 added verified Organization structured data. */
  about: '2026-12-07',
  /** #386 and editorial collection release: canonical and structured data. */
  editorialCollections: '2026-12-07',
  /** 8 Dec: Couples landing (#398) and its home/directory links (#399). */
  couples: '2026-12-08',
  /** #364 shipping calendar and 7 Dec destination and currency information (#378, #380–383). */
  shipping: '2026-12-07',
  /** #356–358 home sections and the 7 Dec approved navigation/home refinements (78c016268b86). */
  home: '2026-12-07',
  /** 7 Dec public contact redesign (c4b07ff3321a) and size-guide release (#379). */
  contact: '2026-12-07',
  sizeGuide: '2026-12-07',
  /** #359 changed the displayed prices on the 207 PDPs and their collection cards. */
  cataloguePrices: '2026-12-06',
  /** 30 Dec: short public PDP addresses; collections and home link to them. */
  productAddresses: '2026-12-30',
  /** 7 Dec: release-gated robots and the direct Burning Man collection link (Search Release v24). */
  burningManGuide: '2026-12-07',
} as const;

/** The documented last content release for a sitemap path, or undefined when none is documented. */
export function sitemapLastModified(path: string): string | undefined {
  if (path === '/collections/matching-couple-outfits') return SITEMAP_RELEASE_DATES.couples;
  if (path === '/collections/go-go-dancer-outfits' || path === '/collections/cosplay-costumes') return SITEMAP_RELEASE_DATES.editorialCollections;
  if (path.startsWith('/shop/')) return SITEMAP_RELEASE_DATES.productAddresses;
  if (path.startsWith('/collections/')) return SITEMAP_RELEASE_DATES.cataloguePrices;
  if (path === '/') return SITEMAP_RELEASE_DATES.home;
  if (path === '/collections') return SITEMAP_RELEASE_DATES.collectionDirectory;
  if (path === '/about') return SITEMAP_RELEASE_DATES.about;
  if (path === '/shipping') return SITEMAP_RELEASE_DATES.shipping;
  if (path === '/contact') return SITEMAP_RELEASE_DATES.contact;
  if (path === '/size-guide') return SITEMAP_RELEASE_DATES.sizeGuide;
  if (/^\/(care|returns)$/.test(path)) return SITEMAP_RELEASE_DATES.storefrontBaseline;
  if (path === '/guides/what-to-wear-to-burning-man') return SITEMAP_RELEASE_DATES.burningManGuide;
  return undefined;
}
