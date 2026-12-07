import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CHECKOUT_POLICY_BUNDLE_V1} from '../../lib/payments/checkoutPolicyEvidence.ts';

function gitBlobSha(body:Buffer){
  return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

test('Phase 12 foundational v2 pins exact current Wave A source blobs',()=>{
  const migration=readFileSync('supabase/migrations/20261001151500_phase12_foundational_page_versions_v2.sql','utf8');
  const sources=[
    ['/', 'app/page.tsx'],
    ['/collections','app/collections/page.tsx'],
    ['/about','app/about/page.tsx'],
    ['/size-guide','app/size-guide/page.tsx'],
    ['/care','app/care/page.tsx'],
    ['/shipping','app/shipping/page.tsx'],
    ['/returns','app/returns/page.tsx'],
    ['/contact','app/contact/page.tsx'],
  ] as const;
  for(const [path,file] of sources){
    const body=readFileSync(file);
    const sha=gitBlobSha(body);
    if(path==='/'){
      // The public couture homepage now has its own owner-approved visual pin. The
      // October release still points at the exact immutable source it reviewed.
      assert.ok(migration.includes("('/','home','app/page.tsx','fab61054050db08ec9bb356a201444939feae7f5'"));
      const freeze=JSON.parse(readFileSync('config/product-os-ui-freeze.json','utf8'));
      assert.equal(sha,freeze.files[file], 'Current public Home must match its approved source');
    }else if(path==='/collections'){
      // The October search release and the current collection directory have independent source pins.
      assert.ok(migration.includes("('/collections','subhub','app/collections/page.tsx','56ef6b8ebf4cab67168a59456f878e372b4bb5cf'"));
      const currentFreeze=JSON.parse(readFileSync('config/product-os-ui-freeze.json','utf8'));
      assert.equal(sha,currentFreeze.files[file],'Current collection directory route binding');
    }else if(path==='/size-guide'){
      assert.ok(migration.includes('3f86f3dcedda894d51c11a52cba4d1fc19f1180a'));
      const current=JSON.parse(readFileSync('config/product-os-ui-freeze.json','utf8'));
      assert.equal(sha,current.files[file]);
    }else if(path==='/care'){
      // The October release keeps its reviewed source blob. 2026-12-07 removed only the duplicated
      // brand suffix from the <title> (the root template already appends "| TheFEYA"); no copy change.
      assert.ok(migration.includes('9a86d98c8a40279ede4a04605a630aaed9e08da5'));
      assert.equal(sha,'8d3c50f40823ac2789ae79f179c696c90d642b95','Current Care page source (title suffix fix)');
    }else if(path==='/returns'){
      // This 2026-10-01 immutable migration must retain its ORIGINAL historical
      // source blob. Current EU-rights policy gets a separate immutable paid
      // checkout bundle pin, never a fabricated rewrite of past Search evidence.
      assert.ok(migration.includes('3e72a84437ceed5e342584133e386e06a70b2a22'));
      assert.equal(sha,CHECKOUT_POLICY_BUNDLE_V1.sources.returns.git_blob_sha1,
        'Current returns policy must match the separate accepted buyer bundle');
    }else{
      assert.ok(migration.includes(sha),file+': missing exact Git blob SHA');
    }
    assert.ok(migration.includes(`'${path}'`),path+': missing governed path');
  }
  assert.match(migration,/foundational_page_content_manifest_v2/);
  assert.match(migration,/content_status','CQA_PASS'/);
  assert.match(migration,/release_status','HOLD'/);
  assert.match(migration,/phase12_foundational_refresh_requires_zero_active_search_releases/);
  assert.match(migration,/phase12_foundational_exact_binding_invalid/);
});

test('Phase 12 first Wave A keeps Shop as a noindex dependency rather than fabricating ownership',()=>{
  const sitemap=readFileSync('app/sitemap.ts','utf8');
  const release=readFileSync('lib/searchReleaseIndexationServer.ts','utf8');
  const readiness=readFileSync('docs/search/PHASE12_SEARCH_RELEASE_READINESS_20261001.md','utf8');
  assert.match(sitemap,/readActiveSearchReleaseIndexItems/);
  assert.match(release,/item_role','INDEX_CANDIDATE'/);
  assert.match(release,/intended_index_state','index'/);
  assert.ok(readiness.includes('keep `/shop` crawlable but **noindex**'));
  assert.ok(readiness.includes('no immutable page_version and no primary query ownership'));
});

test('Phase 12 migrations do not activate Search Release',()=>{
  for(const path of [
    'supabase/migrations/20261001143000_phase12_owner_route_renames_v1.sql',
    'supabase/migrations/20261001151500_phase12_foundational_page_versions_v2.sql',
    'supabase/migrations/20261001165000_phase12_wave_a_release_v10.sql',
  ]){
    const source=readFileSync(path,'utf8');
    assert.doesNotMatch(source,/set\s+release_status\s*=\s*'ACTIVE'/i);
    assert.doesNotMatch(source,/feya_search_prepare_release_activation_v1\s*\(/);
    assert.doesNotMatch(source,/feya_search_execute_release_activation_v1\s*\(/);
  }
});

test('Phase 12 v10 materializes the exact owner-approved Wave A while remaining fail-closed',()=>{
  const source=readFileSync('supabase/migrations/20261001165000_phase12_wave_a_release_v10.sql','utf8');
  assert.match(source,/release_version,release_status/);
  assert.match(source,/\n\s*10,\n\s*'GATE_FAILED'/);
  assert.match(source,/51f4973a516bcd1205d123681f66dc2ff2d44bfb/);
  assert.match(source,/\/collections\/burning-man-outfits/);
  assert.match(source,/\/collections\/performance-costumes/);
  assert.match(source,/feya_storefront_approved_product_bindings_v1/);
  assert.match(source,/product_items<>207/);
  assert.match(source,/index_items<>18/);
  assert.match(source,/noindex_items<>210/);
  assert.match(source,/gate_count<>20/);
  assert.match(source,/fail_count<>4/);
  assert.match(source,/'K02','FAIL'/);
  assert.match(source,/'K14','FAIL'/);
  assert.match(source,/'K19','FAIL'/);
  assert.match(source,/'K20','FAIL'/);
  assert.doesNotMatch(source,/feya_search_prepare_release_activation_v1\s*\(/);
  assert.doesNotMatch(source,/feya_search_execute_release_activation_v1\s*\(/);
  assert.doesNotMatch(source,/set\s+release_status\s*=\s*'ACTIVE'/i);
});
