import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildProductionOriginCrawlPlan,evenlySpacedPaths} from '../runtime/production-origin-crawl-plan.mjs';
const manifest=JSON.parse(await readFile(new URL('../runtime/fixtures/search-v25-production-crawl.json',import.meta.url),'utf8'));
test('PR retains every landing and exactly 12 deterministic PDPs',()=>{
  const plan=buildProductionOriginCrawlPlan(manifest,'pull_request');
  assert.equal(plan.scope,'PR_BASELINE_SAMPLE');
  assert.equal(plan.indexCandidates.length,40);
  assert.deepEqual(plan.indexCandidates.filter(p=>!p.startsWith('/shop/')),manifest.indexCandidates.filter(p=>!p.startsWith('/shop/')));
  assert.equal(new Set(plan.indexCandidates.filter(p=>p.startsWith('/shop/'))).size,12);
  assert.equal(plan.indexConcurrency,2);
  assert.equal(plan.maxAttempts,1);
  assert.deepEqual(plan,buildProductionOriginCrawlPlan(manifest,'pull_request'));
});
test('main and all non-PR invocations retain exact full release',()=>{
  for(const event of ['push','workflow_dispatch','pull_request_target',undefined]){
    const plan=buildProductionOriginCrawlPlan(manifest,event);
    assert.equal(plan.scope,'FULL_RELEASE');
    assert.deepEqual(plan.indexCandidates,manifest.indexCandidates);
    assert.equal(plan.indexCandidates.length,235);
    assert.equal(plan.maxAttempts,3);
    assert.equal(plan.indexConcurrency,3);
  }
});
test('historical noindex main sample remains 24; PR bounded to 12',()=>{
  const fixture={indexCandidates:[],productNoindexPaths:Array.from({length:207},(_,i)=>'/shop/'+i)};
  assert.equal(buildProductionOriginCrawlPlan(fixture,'push').productNoindexSamplePaths.length,24);
  assert.equal(buildProductionOriginCrawlPlan(fixture,'pull_request').productNoindexSamplePaths.length,12);
  assert.deepEqual(evenlySpacedPaths([],12),[]);
  assert.deepEqual(evenlySpacedPaths(['/a'],12),['/a']);
});
