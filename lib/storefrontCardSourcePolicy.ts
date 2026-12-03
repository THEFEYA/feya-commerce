// Experimental reader selection, exact protected preview only.
// Production, unknown branches, CI and missing identity remain on V3.
export const V4_CATALOG_PREVIEW_VIEW='feya_storefront_product_cards_fast_v4_candidate';
export const V4_CATALOG_PREVIEW_BRANCH='perf/storefront-integrated-preview-20261203';
type PreviewEnvironment=Readonly<Record<string,string|undefined>>;
export function useV4CatalogInProtectedPreview(env:PreviewEnvironment):boolean {
  return env.VERCEL==='1'
    && env.VERCEL_ENV==='preview'
    && env.VERCEL_PROJECT_ID==='prj_ePIymo4sUG33wrRjHBxWrSlaxPID'
    && env.VERCEL_GIT_COMMIT_REF===V4_CATALOG_PREVIEW_BRANCH
    && (env.FEYA_CATALOG_V4_PREVIEW_DISABLED===undefined||env.FEYA_CATALOG_V4_PREVIEW_DISABLED==='false');
}
