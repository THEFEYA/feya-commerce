import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { projectG2cOriginEvidence, type G2cEvidenceInput } from '../../lib/growthG2cOriginEvidence.ts';

const SHA='56208feed93a7f3f0f4984744203885cc7072a6b';
const ORIGIN='https://thefeya.com';
const indexPaths=['/',...Array.from({length:17},(_,i)=>'/collections/test-'+i)];
const productPaths=Array.from({length:207},(_,i)=>'/shop/product-'+i);
const indexUrl=(p:string)=>new URL(p,ORIGIN).toString();

function fixture():G2cEvidenceInput {
  const release={
    id:'2dc86d7c-6269-5327-9154-6b5178931254',
    code:'organic-wave-a-20260926',version:12,status:'ACTIVE',
    hash:'05d79c4ddc07da7e7fc60045f6ad39fabea40cb16f702bcfb6ea3b154d4bcd0b',
    gitSha:'7699e7cdcfc1cdf75716f006d5533fe1efbdf4b7',
    targetOrigin:ORIGIN,activeReleaseCount:1,
  };
  const sample=productPaths.slice(0,24);
  const shopPaths=['/shop','/shop?page=2','/shop?color=Gold','/shop?piece=Skirt'];
  const collectionPaths=[
    '/collections/shoulder-armor','/collections/festival-outfits','/collections/costume-masks',
  ];
  return {
    manifest:{
      contract:'phase12_wave_a_v12_active_production_crawl_v1',
      release,indexCandidates:indexPaths,productNoindexPaths:productPaths,
    },
    revision:{
      contract:'phase13_exact_production_sha_proof_v1',origin:ORIGIN,
      path:'/api/production-revision',
      expectedSha:SHA,enforced:true,matched:true,
      lastStatus:200,lastObservedSha:SHA,
      finishedAt:'2026-10-18T22:33:23.816Z',
    },
    crawl:{
      contract:'phase12_production_origin_crawl_evidence_v3',
      startedAt:'2026-10-18T22:33:23.892Z',
      finishedAt:'2026-10-18T22:33:36.462Z',
      origin:ORIGIN,releaseMode:'ACTIVE',release,
      summary:{
        passed:true,errorCount:0,indexCandidatesChecked:18,indexCandidatesPassed:18,
        productNoindexManifestExpected:207,productNoindexChecked:24,productNoindexPassed:24,
      },
      indexCandidates:indexPaths.map(p=>({
        path:p,status:200,noindex:false,canonical:indexUrl(p),
        expectedCanonical:indexUrl(p),pass:true,
      })),
      productNoindex:{
        manifestExpected:207,httpSampleExpected:24,samplePaths:sample,
        checked:24,passed:24,failed:[],
      },
      retiredRedirects:[
        {status:308,pass:true},{status:308,pass:true},
      ],
      utilityNoindex:[
        {pass:true,noindex:true},{pass:true,noindex:true},{pass:true,noindex:true},
      ],
      filterNoindex:[{pass:true,noindex:true}],
      originChecks:[{pass:true},{pass:true}],
      robots:{pass:true,hasSitemap:true,disallowAdmin:true,disallowInternal:true},
      sitemap:{pass:true,urlCount:18,locs:indexPaths.map(indexUrl)},
      errors:[],
    },
    shop:{
      contract:'phase13_shop_full_stream_origin_v1',origin:ORIGIN,
      at:'2026-10-18T22:33:41.303Z',
      checked:4,passed:4,degraded:0,
      cases:shopPaths.map(path=>({
        path,pass:true,degraded:false,
        attempts:[{path,status:200,pass:true,visibleCards:20,minCards:1,
          streamed404:false,unavailable:false,truncated:false}],
      })),
    },
    collections:{
      contract:'phase13_collections_full_stream_v1',origin:ORIGIN,
      at:'2026-10-18T22:33:41.793Z',
      checked:3,passed:3,degraded:0,
      cases:collectionPaths.map(path=>({
        path,pass:true,degraded:false,attempts:[
          {path,pass:true,status:200,expectedMemberCount:40,renderedCards:20,errors:[]},
        ],
      })),
    },
    pdp:{
      contract:'phase13_public_pdp_copy_postflight_v1',origin:ORIGIN,
      timestamp:'2026-10-18T22:33:46.305Z',
      gitAuthorized:true,mainPush:true,strict:true,skipped:false,
      checked:5,passed:5,reasons:[],
      samples:productPaths.slice(0,5).map(path=>({path,pass:true,status:200,errors:[]})),
    },
    context:{
      repository:'THEFEYA/feya-commerce',event:'push',ref:'refs/heads/main',
      commitSha:SHA,workflowRunId:'39172621119',
    },
  };
}
function clone<T>(v:T):T {
  return JSON.parse(JSON.stringify(v)) as T;
}

test('the real production-shaped HTTP receipt is L0, not a reviewer or Google indexing',()=>{
  const result=projectG2cOriginEvidence(fixture());
  assert.equal(result.verdict,'PRODUCTION_HTTP_OBSERVED');
  assert.equal(result.evidenceLevel,'L0_OBSERVATION');
  assert.deepEqual(result.reasonCodes,[]);
  assert.equal(result.release?.version,12);
  assert.equal(result.deploymentCommitSha,SHA);
  assert.deepEqual(result.coverage.indexIntent,{expected:18,verified:18});
  assert.equal(result.coverage.productNoindex.expected,207);
  assert.equal(result.coverage.productNoindex.sampled,24);
  assert.equal(result.coverage.productNoindex.perPathVerified,0);
  assert.equal(result.coverage.productNoindex.untested,183);
  assert.equal(result.coverage.productNoindex.proof,'AGGREGATE_CI_RECEIPT');
  assert.equal(result.coverage.shop.verified,4);
  assert.equal(result.coverage.collections.verified,3);
  assert.equal(result.coverage.pdpCopySample.verified,5);
  assert.match(result.source.artifactPayloadSha256,/^[0-9a-f]{64}$/);
  for(const claim of [
    'googleIndexationConfirmed','autonomousReviewerExecuted',
    'independentHumanQaConfirmed','fullProductNoindexCoverageConfirmed',
    'measuredBusinessOutcome','caseMutationAllowed','sourceHealthPromoted',
  ] as const) assert.equal(result[claim],false);
});

test('actual pinned ACTIVE Search v12 fixture can be verified without synthetic URL inventory',()=>{
  const manifest=JSON.parse(readFileSync(
    'tests/runtime/fixtures/phase12-wave-a-v12-production-crawl.json','utf8'));
  const f=fixture();
  f.manifest=manifest;
  (f.crawl as any).release=manifest.release;
  (f.crawl as any).indexCandidates=manifest.indexCandidates.map((path:string)=>({
    path,status:200,noindex:false,canonical:indexUrl(path),
    expectedCanonical:indexUrl(path),pass:true,
  }));
  (f.crawl as any).productNoindex.samplePaths=manifest.productNoindexPaths.slice(0,24);
  (f.crawl as any).sitemap.locs=manifest.indexCandidates.map(indexUrl);
  (f.pdp as any).samples=manifest.productNoindexPaths.slice(0,5).map(
    (path:string)=>({path,pass:true,status:200,errors:[]}));
  const r=projectG2cOriginEvidence(f);
  assert.equal(manifest.release.version,12);
  assert.equal(manifest.indexCandidates.length,18);
  assert.equal(manifest.productNoindexPaths.length,207);
  assert.equal(r.verdict,'PRODUCTION_HTTP_OBSERVED',r.reasonCodes.join(','));
  assert.equal(r.coverage.productNoindex.untested,183);
});

test('actual pinned ACTIVE Search v13 fixture (225 index, 0 product noindex) is verified',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v13-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({
    path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true,
  }));
  crawl.summary={...crawl.summary,indexCandidatesChecked:225,indexCandidatesPassed:225,
    productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:225,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const r=projectG2cOriginEvidence(f);
  assert.equal(manifest.release.version,13);
  assert.equal(manifest.release.id,'ad097800-9536-571d-a874-13ff00b53726');
  assert.equal(shopPdps.length,207);
  assert.equal(r.verdict,'PRODUCTION_HTTP_OBSERVED',r.reasonCodes.join(','));
  assert.equal(r.coverage.indexIntent.verified,225);
  assert.equal(r.coverage.productNoindex.expected,0);
  assert.equal(r.fullProductNoindexCoverageConfirmed,false);
  assert.equal(r.googleIndexationConfirmed,false);
});

test('actual pinned ACTIVE Search v14 fixture (226 index = v13 + Men\'s Chest Harnesses) is verified',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v14-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({
    path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true,
  }));
  crawl.summary={...crawl.summary,indexCandidatesChecked:226,indexCandidatesPassed:226,
    productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:226,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const r=projectG2cOriginEvidence(f);
  assert.equal(manifest.release.version,14);
  assert.equal(manifest.release.id,'12fb9af8-b4ea-597a-9050-955e164318eb');
  assert.equal(shopPdps.length,207);
  assert.equal(r.verdict,'PRODUCTION_HTTP_OBSERVED',r.reasonCodes.join(','));
  assert.equal(r.coverage.indexIntent.verified,226);
  // A v14 manifest without the added collection is not the approved v14 shape.
  const bad=clone(manifest); bad.indexCandidates=bad.indexCandidates.filter((p:string)=>p!=='/collections/mens-chest-harnesses');
  const g=fixture(); g.manifest=bad; (g.crawl as any).release=bad.release;
  assert.ok(projectG2cOriginEvidence(g).reasonCodes.includes('EXPECTED_RELEASE_MANIFEST_INVALID'));
});

test('actual pinned ACTIVE Search v15 fixture (229 index = v14 + three winter collections) is verified',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v15-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({
    path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true,
  }));
  crawl.summary={...crawl.summary,indexCandidatesChecked:229,indexCandidatesPassed:229,
    productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:229,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const r=projectG2cOriginEvidence(f);
  assert.equal(manifest.release.version,15);
  assert.equal(manifest.release.id,'dd2cdade-9c1f-5085-88d6-be4b48b0af02');
  assert.equal(shopPdps.length,207);
  assert.equal(r.verdict,'PRODUCTION_HTTP_OBSERVED',r.reasonCodes.join(','));
  assert.equal(r.coverage.indexIntent.verified,229);
  // A v15 manifest missing any of the three added collections is not the approved v15 shape.
  const bad=clone(manifest); bad.indexCandidates=bad.indexCandidates.filter((p:string)=>p!=='/collections/edc-outfits');
  const g=fixture(); g.manifest=bad; (g.crawl as any).release=bad.release;
  assert.ok(projectG2cOriginEvidence(g).reasonCodes.includes('EXPECTED_RELEASE_MANIFEST_INVALID'));
});

test('a v13 manifest with a wrong shape or non-PDP samples is never production proof',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v13-production-crawl.json','utf8'));
  const bad=clone(manifest); bad.indexCandidates=bad.indexCandidates.slice(1);
  const f=fixture(); f.manifest=bad; (f.crawl as any).release=bad.release;
  assert.notEqual(projectG2cOriginEvidence(f).verdict,'PRODUCTION_HTTP_OBSERVED');
  const g=fixture(); const v12asV13=clone(manifest); v12asV13.productNoindexPaths=['/shop/x'];
  g.manifest=v12asV13; (g.crawl as any).release=v12asV13.release;
  assert.ok(projectG2cOriginEvidence(g).reasonCodes.includes('EXPECTED_RELEASE_MANIFEST_INVALID'));
});

test('a PR running against old production is NEVER a production attestation',()=>{
  for(const patch of [
    {event:'pull_request',ref:'refs/pull/183/merge'},
    {event:'push',ref:'refs/heads/feature'},
    {repository:'another/repo'},
    {commitSha:'x'.repeat(40)},
  ]){
    const f=fixture();f.context={...f.context,...patch};
    const r=projectG2cOriginEvidence(f);
    assert.equal(r.verdict,'PR_SNAPSHOT_ONLY');
    assert.equal(r.evidenceLevel,'NONE');
    assert.ok(r.reasonCodes.includes('NOT_EXACT_MAIN_PUSH'));
  }
});

test('wrong production revision SHA or relaxed revision check denies L0 proof',()=>{
  for(const patch of [
    {lastObservedSha:'f'.repeat(40)},
    {expectedSha:'f'.repeat(40)},
    {enforced:false}, {matched:false},{lastStatus:404},
    {origin:'https://another.example'},
  ]){
    const f=fixture();f.revision={...(f.revision as object),...patch};
    const r=projectG2cOriginEvidence(f);
    assert.equal(r.verdict,'UNVERIFIABLE');
    assert.equal(r.evidenceLevel,'NONE');
    assert.ok(r.reasonCodes.includes('PRODUCTION_DEPLOY_SHA_NOT_PROVEN'));
  }
});

test('release manifest identity and active status are required',()=>{
  for(const change of [
    {activeReleaseCount:2},{targetOrigin:'https://wrong.example'},
    {version:13},{status:'DRAFT'},{hash:'invalid'},
  ]){
    const f=fixture();(f.manifest as any).release={
      ...(f.manifest as any).release,...change,
    };
    const r=projectG2cOriginEvidence(f);
    assert.equal(r.verdict,'UNVERIFIABLE');
    assert.ok(r.reasonCodes.includes('EXPECTED_RELEASE_MANIFEST_INVALID')||
      r.reasonCodes.includes('CRAWL_IDENTITY_OR_RELEASE_MISMATCH'));
  }
});

test('index checks require every expected route, canonical and correct noindex',()=>{
  for(const changed of [
    {canonical:'https://thefeya.com/incorrect'},
    {noindex:true},{status:404},{pass:false},
  ]){
    const f=fixture();(f.crawl as any).indexCandidates[0]={
      ...(f.crawl as any).indexCandidates[0],...changed,
    };
    const r=projectG2cOriginEvidence(f);
    assert.equal(r.verdict,'PRODUCTION_HTTP_MISMATCH');
    assert.ok(r.reasonCodes.includes('INDEX_INTENT_HTTP_COVERAGE_MISMATCH'));
    assert.equal(r.coverage.indexIntent.verified,0);
  }
});

test('24/207 product sampling cannot be promoted to full product coverage',()=>{
  const f=fixture();const r=projectG2cOriginEvidence(f);
  assert.equal(r.coverage.productNoindex.untested,183);
  assert.equal(r.fullProductNoindexCoverageConfirmed,false);
  (f.crawl as any).productNoindex.passed=207;
  const changed=projectG2cOriginEvidence(f);
  assert.ok(changed.reasonCodes.includes('PRODUCT_NOINDEX_SAMPLE_UNVERIFIED'));
  assert.notEqual(changed.verdict,'PRODUCTION_HTTP_OBSERVED');
});

test('new per-path HTTP success receipts are individually verified, legacy aggregates stay explicit',()=>{
  const f=fixture();
  const legacy=projectG2cOriginEvidence(f);
  assert.equal(legacy.coverage.productNoindex.proof,'AGGREGATE_CI_RECEIPT');
  assert.equal(legacy.coverage.productNoindex.perPathVerified,0);
  const sample=productPaths.slice(0,24);
  (f.crawl as any).productNoindex.observations=sample.map(path=>({
    path,status:200,noindex:true,canonical:indexUrl(path),pass:true,error:null,
  }));
  const newEvidence=projectG2cOriginEvidence(f);
  assert.equal(newEvidence.verdict,'PRODUCTION_HTTP_OBSERVED');
  assert.equal(newEvidence.coverage.productNoindex.proof,'PER_PATH_CI_RECEIPT');
  assert.equal(newEvidence.coverage.productNoindex.perPathVerified,24);
  assert.equal(newEvidence.coverage.productNoindex.untested,183);
  (f.crawl as any).productNoindex.observations[3].noindex=false;
  const failed=projectG2cOriginEvidence(f);
  assert.equal(failed.verdict,'PRODUCTION_HTTP_MISMATCH');
  assert.ok(failed.reasonCodes.includes('PRODUCT_NOINDEX_SAMPLE_UNVERIFIED'));
  assert.equal(failed.coverage.productNoindex.perPathVerified,0);
});

test('partial or wrong-scope per-URL receipts cannot be hidden by aggregate CI counts',()=>{
  const f=fixture();
  (f.crawl as any).productNoindex.observations=[
    {path:productPaths[0],status:200,noindex:true,canonical:indexUrl(productPaths[0]),pass:true,error:null},
  ];
  assert.ok(projectG2cOriginEvidence(f).reasonCodes
    .includes('PRODUCT_NOINDEX_SAMPLE_UNVERIFIED'));
  const g=fixture();
  (g.crawl as any).productNoindex.observations=productPaths.slice(0,24).map(path=>({
    path,status:200,noindex:true,canonical:indexUrl(path),pass:true,error:null,
  }));
  (g.crawl as any).productNoindex.observations[0].path='/shop/outside-release';
  assert.ok(projectG2cOriginEvidence(g).reasonCodes
    .includes('PRODUCT_NOINDEX_SAMPLE_UNVERIFIED'));
});

test('missing support observation and noncompliant Shop streaming are flagged',()=>{
  const f=fixture();(f.crawl as any).robots.disallowAdmin=false;
  let r=projectG2cOriginEvidence(f);
  assert.equal(r.verdict,'PRODUCTION_HTTP_MISMATCH');
  assert.ok(r.reasonCodes.includes('ORIGIN_ROBOTS_SITEMAP_OR_REDIRECT_UNVERIFIED'));
  const f2=fixture();(f2.shop as any).cases[0].attempts[0].streamed404=true;
  r=projectG2cOriginEvidence(f2);
  assert.ok(r.reasonCodes.includes('SHOP_FULL_STREAM_UNVERIFIED'));
  const f3=fixture();(f3.collections as any).cases[0].attempts[0].renderedCards=0;
  r=projectG2cOriginEvidence(f3);
  assert.ok(r.reasonCodes.includes('COLLECTION_FULL_STREAM_UNVERIFIED'));
  const f4=fixture();(f4.pdp as any).samples[0].errors=['copy mismatch'];
  r=projectG2cOriginEvidence(f4);
  assert.ok(r.reasonCodes.includes('PDP_COPY_SAMPLING_UNVERIFIED'));
});

test('clock drift and incomplete crawl cannot be hidden by a passed summary badge',()=>{
  const f=fixture();(f.crawl as any).deepCrawlSkipped=true;
  assert.ok(projectG2cOriginEvidence(f).reasonCodes
    .includes('ORIGIN_ROBOTS_SITEMAP_OR_REDIRECT_UNVERIFIED'));
  const f2=fixture();(f2.crawl as any).finishedAt='2026-10-19T22:33:36.462Z';
  const r=projectG2cOriginEvidence(f2);
  assert.equal(r.verdict,'UNVERIFIABLE');
  assert.ok(r.reasonCodes.includes('OBSERVATION_CLOCKS_NOT_COMPARABLE'));
});

test('envelope checksum changes when any input is altered but adds no write authority',()=>{
  const f=fixture(),r=projectG2cOriginEvidence(f);
  const other=clone(f);
  (other.crawl as any).internalBusinessRevenue=999999;
  const changed=projectG2cOriginEvidence(other);
  assert.notEqual(changed.source.artifactPayloadSha256,r.source.artifactPayloadSha256);
  assert.equal(changed.measuredBusinessOutcome,false);
  assert.equal(changed.caseMutationAllowed,false);
  assert.equal(changed.autonomousReviewerExecuted,false);
});

test('CI script must never call external credentials, LLM or insert a Growth Case',()=>{
  const script=readFileSync('scripts/verify-growth-g2c-origin-evidence.ts','utf8');
  assert.match(script,/GITHUB_EVENT_NAME/);
  assert.match(script,/GITHUB_REF/);
  assert.match(script,/GITHUB_SHA/);
  assert.match(script,/growth-g2c-origin-observation\.json/);
  assert.match(script,/if\(isMainPush&&projection\.verdict!=='PRODUCTION_HTTP_OBSERVED'\)/);
  assert.doesNotMatch(script,/SUPABASE_SERVICE_ROLE_KEY|OPENAI_API_KEY|\.insert\(|\.rpc\(|fetch\(/);
});

test('v23 requires full 232-path observation and rejects sampled PR evidence',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v23-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.crawlScope='FULL_RELEASE';
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true}));
  crawl.summary={...crawl.summary,indexCandidatesChecked:232,indexCandidatesPassed:232,productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:232,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const exact=projectG2cOriginEvidence(f);
  assert.equal(exact.verdict,'PRODUCTION_HTTP_OBSERVED',exact.reasonCodes.join(','));
  assert.equal(exact.coverage.indexIntent.verified,232);

  const afterArchive=clone(f);
  const updated=afterArchive.crawl as typeof crawl;
  const belt='/collections/costume-belts';
  updated.archivedRedirects=[{path:belt,archived:true,status:307,destination:indexUrl('/collections'),pass:true}];
  updated.indexCandidates=updated.indexCandidates.filter((hit:{path:string})=>hit.path!==belt);
  updated.sitemap={pass:true,urlCount:231,locs:updated.indexCandidates.map((hit:{path:string})=>indexUrl(hit.path))};
  Object.assign(updated.summary,{indexCandidatesChecked:231,indexCandidatesPassed:231,archivedRedirectsPassed:1});
  const withdrawn=projectG2cOriginEvidence(afterArchive);
  assert.equal(withdrawn.verdict,'PRODUCTION_HTTP_OBSERVED',withdrawn.reasonCodes.join(','));
  assert.deepEqual(withdrawn.coverage.indexIntent,{expected:231,verified:231});
  for(const change of [{status:308},{destination:indexUrl('/shop')},{path:'/collections/bodysuits'}]){
    const wrong=clone(afterArchive);
    Object.assign((wrong.crawl as typeof crawl).archivedRedirects[0],change);
    assert.notEqual(projectG2cOriginEvidence(wrong).verdict,'PRODUCTION_HTTP_OBSERVED');
  }
  const orphaned=clone(afterArchive);
  delete (orphaned.crawl as typeof crawl).archivedRedirects;
  assert.notEqual(projectG2cOriginEvidence(orphaned).verdict,'PRODUCTION_HTTP_OBSERVED');
  const staleSitemap=clone(afterArchive);
  (staleSitemap.crawl as typeof crawl).sitemap=crawl.sitemap;
  assert.notEqual(projectG2cOriginEvidence(staleSitemap).verdict,'PRODUCTION_HTTP_OBSERVED');
  crawl.crawlScope='PR_BASELINE_SAMPLE';
  assert.notEqual(projectG2cOriginEvidence(f).verdict,'PRODUCTION_HTTP_OBSERVED');
  crawl.crawlScope='FULL_RELEASE';
  crawl.indexCandidates=crawl.indexCandidates.slice(0,37);
  crawl.summary.indexCandidatesChecked=37;
  crawl.summary.indexCandidatesPassed=37;
  assert.notEqual(projectG2cOriginEvidence(f).verdict,'PRODUCTION_HTTP_OBSERVED');
  f.context={...f.context,event:'pull_request',ref:'refs/pull/1/merge'};
  assert.equal(projectG2cOriginEvidence(f).verdict,'PR_SNAPSHOT_ONLY');
});

test('v24 requires full 234-path observation (Go-Go Dancer and Burning Man guide added)',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v24-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.crawlScope='FULL_RELEASE';
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true}));
  crawl.summary={...crawl.summary,indexCandidatesChecked:234,indexCandidatesPassed:234,productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:234,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const exact=projectG2cOriginEvidence(f);
  assert.equal(exact.verdict,'PRODUCTION_HTTP_OBSERVED',exact.reasonCodes.join(','));
  assert.equal(exact.coverage.indexIntent.verified,234);
});

test('v25 requires full 235-path observation (Cosplay added)',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v25-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.crawlScope='FULL_RELEASE';
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true}));
  crawl.summary={...crawl.summary,indexCandidatesChecked:235,indexCandidatesPassed:235,productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:235,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const exact=projectG2cOriginEvidence(f);
  assert.equal(exact.verdict,'PRODUCTION_HTTP_OBSERVED',exact.reasonCodes.join(','));
  assert.equal(exact.coverage.indexIntent.verified,235);
});

test('v26 requires full 235-path observation (Cosplay snippet update)',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v26-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.crawlScope='FULL_RELEASE';
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true}));
  crawl.summary={...crawl.summary,indexCandidatesChecked:235,indexCandidatesPassed:235,productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:235,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const exact=projectG2cOriginEvidence(f);
  assert.equal(exact.verdict,'PRODUCTION_HTTP_OBSERVED',exact.reasonCodes.join(','));
  assert.equal(exact.coverage.indexIntent.verified,235);
});

test('v27 requires full 236-path observation (Couples landing)',()=>{
  const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v27-production-crawl.json','utf8'));
  const shopPdps=manifest.indexCandidates.filter((p:string)=>p.startsWith('/shop/'));
  const f=fixture();
  f.manifest=manifest;
  const crawl=f.crawl as any;
  crawl.release=manifest.release;
  crawl.crawlScope='FULL_RELEASE';
  crawl.indexCandidates=manifest.indexCandidates.map((path:string)=>({path,status:200,noindex:false,canonical:indexUrl(path),expectedCanonical:indexUrl(path),pass:true}));
  crawl.summary={...crawl.summary,indexCandidatesChecked:236,indexCandidatesPassed:236,productNoindexManifestExpected:0,productNoindexChecked:0,productNoindexPassed:0};
  crawl.productNoindex={manifestExpected:0,httpSampleExpected:0,samplePaths:[],checked:0,passed:0,failed:[],observations:[]};
  crawl.sitemap={pass:true,urlCount:236,locs:manifest.indexCandidates.map(indexUrl)};
  (f.pdp as any).samples=shopPdps.slice(0,5).map((path:string)=>({path,pass:true,status:200,errors:[]}));
  const exact=projectG2cOriginEvidence(f);
  assert.equal(exact.verdict,'PRODUCTION_HTTP_OBSERVED',exact.reasonCodes.join(','));
  assert.equal(exact.coverage.indexIntent.verified,236);
});
