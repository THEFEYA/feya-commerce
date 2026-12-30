import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicSitePath} from '../../lib/productPublicPath.ts';
import {LEGACY_REDIRECTS,LEGACY_LOCALE_HOMES} from '../../config/legacyRedirects.ts';

const manifest=JSON.parse(readFileSync('tests/runtime/fixtures/search-v25-production-crawl.json','utf8'));
const indexable=new Set<string>(manifest.indexCandidates.map(publicSitePath));

test('legacy storefront URLs redirect permanently, in one hop, to live pages that exist',()=>{
  const config=readFileSync('next.config.ts','utf8');
  assert.ok(config.includes('...LEGACY_REDIRECTS,'));
  const sources=new Set<string>();
  for(const r of LEGACY_REDIRECTS){
    assert.equal(r.permanent,true,r.source);
    assert.ok(!sources.has(r.source),'duplicate '+r.source); sources.add(r.source);
    assert.ok(!LEGACY_REDIRECTS.some(other=>other.source===r.destination),'chain via '+r.destination);
    const policy=['/terms','/privacy','/returns','/shipping'].includes(r.destination);
    assert.ok(policy||indexable.has(r.destination),'destination not in the active release: '+r.destination);
  }
  for(const r of LEGACY_REDIRECTS.filter(x=>x.source.startsWith('/products/'))){
    assert.ok(r.destination.startsWith('/shop/')||r.destination.startsWith('/collections/'),r.source);
  }
  assert.deepEqual([...LEGACY_LOCALE_HOMES].sort(),['de','es','fr','it','ja','nl','ru','zh']);
});

test('discontinued adult items without an equivalent are not redirected (no soft 404)',()=>{
  const sources=LEGACY_REDIRECTS.map(r=>r.source).join('\n');
  assert.doesNotMatch(sources,/bdsm|lingerie/);
});

test('page titles carry the brand suffix once (root template adds it)',()=>{
  for(const page of ['app/care/page.tsx','app/size-guide/page.tsx']){
    const source=readFileSync(page,'utf8');
    assert.doesNotMatch(source,/title:'[^']*\| TheFEYA'/,page);
  }
});
