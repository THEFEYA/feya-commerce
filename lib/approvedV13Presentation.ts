/** Owner-approved responsive V13, not an indexing or payment release.
 * Exact SSO-protected preview branch plus production in the correct project.
 */
export const PUBLIC_V13_PROJECT='prj_ePIymo4sUG33wrRjHBxWrSlaxPID';
export const PUBLIC_V13_BRANCH='work/v13-public-presentation-release-20261012';
export const PUBLIC_V13_HUB_BRANCH='work/v13-public-hubs-release-20261012';
/** Protected Phase13 P1 experiment: render the SAME frozen V13 wrapper as production.
 * No public rollout, new environment or extra preview routes are authorized.
 */
export const PHASE13_SHOP_WIRE_QA_BRANCH='work/phase13-shop-wire-payload-20261015';
/** Exact protected preview for checkout-integrated owner-approved 207 color variant review. */
export const BUYER_COLOR_PAYMENT_QA_BRANCH='work/paired-set-buyer-checkout-20261026';
const CATALOG_SHOPPING_PREVIEW_BRANCH='storefront/catalog-shopping-refinements';
const CART_SUPPORT_PREVIEW_BRANCH='work/cart-status-order-help-20261123';
export function isApprovedV13Presentation(env:Record<string,string|undefined>):boolean{
  if(env.VERCEL!=='1'||env.VERCEL_PROJECT_ID!==PUBLIC_V13_PROJECT)return false;
  if(env.VERCEL_ENV==='production')return true;
  return env.VERCEL_ENV==='preview'&&[PUBLIC_V13_BRANCH,PUBLIC_V13_HUB_BRANCH,PHASE13_SHOP_WIRE_QA_BRANCH,BUYER_COLOR_PAYMENT_QA_BRANCH,CART_SUPPORT_PREVIEW_BRANCH,CATALOG_SHOPPING_PREVIEW_BRANCH,'growth/gb-gold-goddess-delivery-dec06','storefront/catalog-bundle-details','storefront/shop-discovery-refinement','storefront/purchase-and-gallery','storefront/campaign-and-catalog-navigation','storefront/navigation-polish-20261206','storefront/contact-compact-20261207','storefront/mobile-finishing-20261207','storefront/size-guide-20261207','seo/short-product-urls-20261230','work/approved-color-ux-recovery-20261106','work/social-links-product-actions-20261106', 'work/collections-directory-route-boundary-20261106', 'release/approved-collections-navigation-20261204', 'perf/approved-mobile-image-delivery-20261205', 'fix/mobile-storefront-touch-and-layout-1204', 'work/cart-saved-colour-mobile-20261123'].includes(env.VERCEL_GIT_COMMIT_REF||'')
    &&env.FEYA_OWNER_PREVIEW_DISABLED!=='true';
}
