import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {useV4CatalogInProtectedPreview,V4_CATALOG_PREVIEW_BRANCH,V4_CATALOG_PREVIEW_VIEW} from '../../lib/storefrontCardSourcePolicy.ts';
const preview={VERCEL:'1',VERCEL_ENV:'preview',VERCEL_PROJECT_ID:'prj_ePIymo4sUG33wrRjHBxWrSlaxPID',VERCEL_GIT_COMMIT_REF:V4_CATALOG_PREVIEW_BRANCH};
test('V4 only activates in exact hosted preview; production and every unknown identity are V3',()=>{
  assert.equal(V4_CATALOG_PREVIEW_VIEW,'feya_storefront_product_cards_fast_v4_candidate');
  assert.equal(useV4CatalogInProtectedPreview(preview),true);
  assert.equal(useV4CatalogInProtectedPreview({...preview,FEYA_CATALOG_V4_PREVIEW_DISABLED:'false'}),true);
  for(const env of [{},{...preview,VERCEL_ENV:'production'},{...preview,VERCEL_ENV:'development'},{...preview,VERCEL:'0'},{...preview,VERCEL_PROJECT_ID:'other'},{...preview,VERCEL_GIT_COMMIT_REF:'main'},{...preview,VERCEL_GIT_COMMIT_REF:'preview/other'},{...preview,VERCEL_GIT_COMMIT_REF:undefined},{...preview,FEYA_CATALOG_V4_PREVIEW_DISABLED:'true'},{...preview,FEYA_CATALOG_V4_PREVIEW_DISABLED:'invalid'}]){
    assert.equal(useV4CatalogInProtectedPreview(env),false);
  }
  for(const key of Object.keys(preview)){
    const missing:Record<string,string|undefined>={...preview};delete missing[key];
    assert.equal(useV4CatalogInProtectedPreview(missing),false);
  }
});
test('existing reader keeps one read, exact count, eligibility, adapter and fail-closed gates',()=>{
  const src=readFileSync('lib/storefrontCardReadModelServer.ts','utf8');
  assert.match(src,/STOREFRONT_CARD_READ_MODEL_V1 = 'feya_storefront_product_cards_fast_v3'/);
  assert.match(src,/const readerSource=previewV4\?V4_CATALOG_PREVIEW_VIEW:STOREFRONT_CARD_READ_MODEL_V1/);
  assert.equal((src.match(/\.from\(/g)||[]).length,1);
  assert.match(src,/\.from\(readerSource\)\s*\.select\(CARD_SELECT\)\s*\.order\('canonical_product_id', \{ ascending: true \}\)/);
  assert.match(src,/STOREFRONT_CARD_READ_MODEL_EXPECTED_COUNT = 207/);
  for(const gate of ['COUNT_MISMATCH','IDENTITY_MISMATCH','REQUIRED_FIELD_MISSING','FACET_CONTRACT_MISMATCH','HASH_MISMATCH','READ_FAILED'])assert.ok(src.includes('STOREFRONT_CARD_READ_MODEL_'+gate));
  assert.ok(src.includes('applyPublishedCardPrices(applyReviewedPrimaryImageAlt(reviewedCard, row.source_draft_id))'));
  assert.ok(src.includes('applyReviewedBonanzaCatalogColors'));
  assert.ok(src.includes('buildStorefrontFacets(row, row.membership_codes)'));
});
