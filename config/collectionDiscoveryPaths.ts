/** Shopper destinations for existing collections. Navigation is not SEO authority.
 * Go-Go is an approved visual discovery route, not a Search Release owner.
 * Keep broad Shop facets, release membership, canonical/robots and sitemap separate.
 */
export const COLLECTION_DISCOVERY_PATHS = {
  showgirl:'/collections/showgirl-costumes',
  goGo:'/collections/go-go-dancer-outfits',
  cyberpunk:'/collections/cyberpunk-outfits',
  mensRave:'/collections/mens-rave-outfits',
  mensChestHarnesses:'/collections/mens-chest-harnesses',
  raveTops:'/collections/rave-tops',
  edc:'/collections/edc-outfits',
  carnival:'/collections/carnival-costumes',
  festivalSkirts:'/collections/festival-skirts',
  cosplay:'/collections/cosplay-costumes',
} as const;

export const RELATED_COLLECTION_FEATURES: Readonly<Record<string, readonly string[] | undefined>> = {
  '/collections/festival-outfits': [COLLECTION_DISCOVERY_PATHS.festivalSkirts],
  '/collections/rave-outfits': [COLLECTION_DISCOVERY_PATHS.raveTops, COLLECTION_DISCOVERY_PATHS.mensRave],
  [COLLECTION_DISCOVERY_PATHS.mensRave]: [COLLECTION_DISCOVERY_PATHS.mensChestHarnesses],
};
