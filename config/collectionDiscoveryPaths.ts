/** Shopper destinations for existing collections. Navigation is not SEO authority.
 * Go-Go is an approved visual discovery route, not a Search Release owner.
 * Keep broad Shop facets, release membership, canonical/robots and sitemap separate.
 */
export const COLLECTION_DISCOVERY_PATHS = {
  showgirl:'/collections/showgirl-costumes',
  goGo:'/collections/go-go-dancer-outfits',
  cyberpunk:'/collections/cyberpunk-outfits',
  mensRave:'/collections/mens-rave-outfits',
  raveTops:'/collections/rave-tops',
  edc:'/collections/edc-outfits',
  carnival:'/collections/carnival-costumes',
  festivalSkirts:'/collections/festival-skirts',
  cosplay:'/collections/cosplay-costumes',
} as const;

// The Cosplay landing is available in the shared review while the live shop uses the existing event filter.
export const collectionReviewEnabled = process.env.NEXT_PUBLIC_FEYA_COLLECTION_REVIEW === '1';
export const cosplayDestination = collectionReviewEnabled ? COLLECTION_DISCOVERY_PATHS.cosplay : '/shop?event=Cosplay';
