import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Production crawler checks the active Search v15 release contract',()=>{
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

  assert.match(crawler,/search-v15-production-crawl\.json/);
  assert.match(crawler,/releaseActive/);
  assert.match(crawler,/checkIndexPath/);
  assert.match(crawler,/ACTIVE release index\/canonical contract/);
  assert.match(crawler,/robots\.txt failed ACTIVE-release contract/);
  assert.match(crawler,/exact ACTIVE-release corpus contract/);
  assert.match(crawler,/releaseActive\?hasSitemap:!hasSitemap/);
  assert.match(crawler,/releaseActive[\s\S]*!hasNoindex/);
});
