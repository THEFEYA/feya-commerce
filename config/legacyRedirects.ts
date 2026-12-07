/**
 * Permanent redirects for URLs of the previous (Shopify) storefront that Google still crawls.
 * Source: GSC Page indexing report, 2026-12-07 — "Not found (404)" (13) and "Blocked due to 403" (12).
 * Rule: redirect only where a clearly equivalent current page exists (same product, or the collection that
 * owns that product type). Discontinued adult lingerie/BDSM handles have no equivalent and stay 404 —
 * redirecting them to an unrelated page would be treated as a soft 404.
 * January slug migration (docs/growth/SLUG_MIGRATION_PLAN_202601.md): update the /shop destination below to the
 * new path in the same release so there is never a redirect chain.
 */
export type LegacyRedirect = {source: string; destination: string; permanent: true};

export const LEGACY_LOCALE_HOMES = ['nl', 'zh', 'ru', 'fr', 'it', 'de', 'es', 'ja'] as const;

export const LEGACY_REDIRECTS: readonly LegacyRedirect[] = [
  {source: `/:locale(${LEGACY_LOCALE_HOMES.join('|')})`, destination: '/', permanent: true},
  {source: '/policies/terms-of-service', destination: '/terms', permanent: true},
  {source: '/policies/privacy-policy', destination: '/privacy', permanent: true},
  {source: '/policies/refund-policy', destination: '/returns', permanent: true},
  {source: '/policies/shipping-policy', destination: '/shipping', permanent: true},
  // Same design still sold.
  {source: '/products/red-dragon-dress-perfect-costume-for-cosplay-show-and-performance-outfit',
    destination: '/shop/red-leather-dragon-cosplay-sexy-latex-halloween-outfit-with-festival-armor-shoudelrs-bodysuit-leather-gloves-spine-tail-costume-1852762562', permanent: true},
  // No single equivalent product: the collection that owns the product type.
  {source: '/products/dance-clothing-set-bodysuit-leg-covers-for-women-performers', destination: '/collections/go-go-dancer-outfits', permanent: true},
  {source: '/products/festival-clothing-set-handcrafted-costumes-for-raves-parties', destination: '/collections/festival-outfits', permanent: true},
  {source: '/products/golden-festival-costume-set-shine-at-every-event', destination: '/collections/festival-outfits', permanent: true},
  {source: '/products/radiant-mirror-performance-jacket-solo-shoulder-design', destination: '/collections/shoulder-armor', permanent: true},
  {source: '/products/gold-mouse-face-mask-perfect-for-shows-and-intimate-parties', destination: '/collections/costume-masks', permanent: true},
  {source: '/products/copy-of-metallic-arm-costume-set-ideal-for-cosplay-costume-parties', destination: '/collections/cosplay-costumes', permanent: true},
  {source: '/products/black-spine-cosplay-costume-unleash-your-halloween-elegance', destination: '/collections/cosplay-costumes', permanent: true},
  {source: '/products/exquisite-pink-burlesque-costume-set-top-skirt', destination: '/collections/showgirl-costumes', permanent: true},
];
