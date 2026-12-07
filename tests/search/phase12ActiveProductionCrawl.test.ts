import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Production crawler checks active v23 and retains historical fixtures',()=>{
  const crawler=readFileSync('tests/runtime/phase12-production-origin-crawl.mjs','utf8');
  const v12=JSON.parse(readFileSync('tests/runtime/fixtures/phase12-wave-a-v12-production-crawl.json','utf8'));
  const v13=JSON.parse(readFileSync('tests/runtime/fixtures/search-v13-production-crawl.json','utf8'));
  const v14=JSON.parse(readFileSync('tests/runtime/fixtures/search-v14-production-crawl.json','utf8'));
  const fixture=JSON.parse(readFileSync('tests/runtime/fixtures/search-v15-production-crawl.json','utf8'));

  // v12 stays as immutable historical evidence for its other consumers.
  assert.equal(v12.release.version,12);
  assert.equal(v12.indexCandidates.length,18);
  assert.equal(v12.productNoindexPaths.length,207);

  // v13 stays as historical evidence: the 18 v12 landings + the 207 PDPs promoted to index.
  assert.equal(v13.release.version,13);
  assert.equal(v13.indexCandidates.length,225);
  assert.equal(v13.productNoindexPaths.length,0);
  assert.deepEqual([...v13.indexCandidates].sort(),[...new Set([...v12.indexCandidates,...v12.productNoindexPaths])].sort());

  // v14 stays as historical evidence: v13 + exactly one owner-approved collection (PR #270).
  assert.equal(v14.release.version,14);
  assert.equal(v14.release.supersedes.id,v13.release.id);
  assert.equal(v14.indexCandidates.length,226);
  assert.deepEqual([...v14.indexCandidates].sort(),[...new Set([...v13.indexCandidates,'/collections/mens-chest-harnesses'])].sort());

  // v15 (ACTIVE, PRs #282/#283, owner approval 2026-11-30) = v14 + three owner-approved collections; nothing else changes.
  assert.equal(fixture.release.version,15);
  assert.equal(fixture.release.status,'ACTIVE');
  assert.equal(fixture.release.activeReleaseCount,1);
  assert.equal(fixture.release.supersedes.id,v14.release.id);
  assert.equal(fixture.indexCandidates.length,229);
  assert.equal(fixture.productNoindexPaths.length,0);
  assert.deepEqual([...fixture.indexCandidates].sort(),[...new Set([...v14.indexCandidates,'/collections/mens-rave-outfits','/collections/edc-outfits','/collections/carnival-costumes'])].sort());
  assert.deepEqual(fixture.utilityNoindexPaths,v12.utilityNoindexPaths);
  assert.deepEqual(fixture.retiredRedirects,v12.retiredRedirects);
  assert.deepEqual(fixture.filterNoindexPaths,v12.filterNoindexPaths);

  const current=JSON.parse(readFileSync('tests/runtime/fixtures/search-v23-production-crawl.json','utf8'));
  assert.equal(current.release.version,23);
  assert.equal(current.release.id,'0a65fe61-a026-5720-b021-44e40140d699');
  assert.equal(current.indexCandidates.length,232);
  assert.equal(current.indexCandidates.filter((p:string)=>p.startsWith('/shop/')).length,207);
  assert.deepEqual([...current.indexCandidates].sort(),[...new Set([...fixture.indexCandidates,'/collections/cyberpunk-outfits','/collections/rave-tops','/collections/showgirl-costumes'])].sort());
  assert.deepEqual(current.utilityNoindexPaths,fixture.utilityNoindexPaths);
  assert.deepEqual(current.retiredRedirects,fixture.retiredRedirects);
  assert.deepEqual(current.filterNoindexPaths,fixture.filterNoindexPaths);
  const v24=JSON.parse(readFileSync('tests/runtime/fixtures/search-v24-production-crawl.json','utf8'));
  assert.equal(v24.contract,'search_release_v24_active_production_crawl_v1');
  assert.equal(v24.release.version,24);
  assert.equal(v24.release.id,'3dc56134-6e6d-515b-af5b-fa05efdde7a0');
  assert.equal(v24.release.supersedes.id,current.release.id);
  assert.equal(v24.indexCandidates.length,234);
  assert.equal(v24.indexCandidates.filter((p:string)=>p.startsWith('/shop/')).length,207);
  assert.deepEqual([...v24.indexCandidates].sort(),[...new Set([...current.indexCandidates,'/collections/go-go-dancer-outfits','/guides/what-to-wear-to-burning-man'])].sort());
  assert.deepEqual(v24.utilityNoindexPaths,current.utilityNoindexPaths);
  assert.deepEqual(v24.retiredRedirects,current.retiredRedirects);
  assert.deepEqual(v24.filterNoindexPaths,current.filterNoindexPaths);
  const v25=JSON.parse(readFileSync('tests/runtime/fixtures/search-v25-production-crawl.json','utf8'));
  assert.equal(v25.contract,'search_release_v25_active_production_crawl_v1');
  assert.equal(v25.release.version,25);
  assert.equal(v25.release.id,'4b70bace-357c-505b-a9c6-7d02f09543dd');
  assert.equal(v25.release.supersedes.id,v24.release.id);
  assert.equal(v25.indexCandidates.length,235);
  assert.equal(v25.indexCandidates.filter((p:string)=>p.startsWith('/shop/')).length,207);
  assert.deepEqual([...v25.indexCandidates].sort(),[...new Set([...v24.indexCandidates,'/collections/cosplay-costumes'])].sort());
  assert.deepEqual(v25.utilityNoindexPaths,v24.utilityNoindexPaths);
  assert.deepEqual(v25.retiredRedirects,v24.retiredRedirects);
  assert.deepEqual(v25.filterNoindexPaths,v24.filterNoindexPaths);
  const v26=JSON.parse(readFileSync('tests/runtime/fixtures/search-v26-production-crawl.json','utf8'));
  assert.equal(v26.contract,'search_release_v26_active_production_crawl_v1');
  assert.equal(v26.release.version,26);
  assert.equal(v26.release.id,'eacbabd5-1fdf-5b45-97c7-b484c6065be9');
  assert.equal(v26.release.supersedes.id,v25.release.id);
  assert.deepEqual(v26.indexCandidates,v25.indexCandidates);
  assert.deepEqual(v26.utilityNoindexPaths,v25.utilityNoindexPaths);
  assert.deepEqual(v26.retiredRedirects,v25.retiredRedirects);
  assert.deepEqual(v26.filterNoindexPaths,v25.filterNoindexPaths);
  const v27=JSON.parse(readFileSync('tests/runtime/fixtures/search-v27-production-crawl.json','utf8'));
  assert.equal(v27.contract,'search_release_v27_active_production_crawl_v1');
  assert.equal(v27.release.version,27);
  assert.equal(v27.release.id,'f1a4c4e2-b13d-516a-a1f3-043155c2a391');
  assert.equal(v27.release.supersedes.id,v26.release.id);
  assert.deepEqual(v27.indexCandidates,[...v26.indexCandidates,'/collections/matching-couple-outfits'].sort());
  assert.deepEqual(v27.utilityNoindexPaths,v26.utilityNoindexPaths);
  assert.deepEqual(v27.retiredRedirects,v26.retiredRedirects);
  assert.deepEqual(v27.filterNoindexPaths,v26.filterNoindexPaths);
  assert.match(crawler,/search-v27-production-crawl\.json/);
  assert.match(crawler,/plan\.indexCandidates/);
  assert.match(crawler,/manifest\.indexCandidates\.map\(path=>normalizeUrl\(path\)\)/);
  assert.match(crawler,/releaseActive/);
  assert.match(crawler,/checkIndexPath/);
  assert.match(crawler,/ACTIVE release index\/canonical contract/);
  assert.match(crawler,/robots\.txt failed ACTIVE-release contract/);
  assert.match(crawler,/exact ACTIVE-release corpus contract/);
  assert.match(crawler,/releaseActive\?hasSitemap:!hasSitemap/);
  assert.match(crawler,/releaseActive[\s\S]*!hasNoindex/);
});
