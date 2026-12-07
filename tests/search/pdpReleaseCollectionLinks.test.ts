import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mergeProductCollectionLinks,PDP_COLLECTION_LINK_LIMIT,PDP_COLLECTION_LINKS_ADDED_MAX} from '../../lib/productCollectionLinkMerge.ts';

const link=(slug:string,title:string)=>({href:'/collections/'+slug,slug,title,seoPageId:slug,membershipSnapshotId:'s-'+slug});

test('legacy links always stay; release collections fill up to the cap, most specific first; display alphabetical',()=>{
  const legacy=[link('bodysuits','Costume Bodysuits'),link('performance-costumes','Stage & Performance Costumes')];
  const release=[
    {...link('bodysuits','Costume Bodysuits'),memberCount:40},
    {...link('go-go-dancer-outfits','Go-Go Dancer Outfits'),memberCount:30},
    {...link('cosplay-costumes','Cosplay Costumes'),memberCount:52},
    {...link('rave-tops','Rave Tops'),memberCount:42},
    {...link('showgirl-costumes','Showgirl Costumes'),memberCount:22},
    {...link('cyberpunk-outfits','Cyberpunk Outfits'),memberCount:35},
  ];
  const merged=mergeProductCollectionLinks(legacy,release);
  assert.equal(PDP_COLLECTION_LINK_LIMIT,4);
  assert.equal(PDP_COLLECTION_LINKS_ADDED_MAX,1);
  assert.equal(merged.length,3,'one link added per PDP');
  assert.ok(legacy.every(l=>merged.some(m=>m.href===l.href)),'legacy kept');
  assert.deepEqual(merged.filter(m=>!legacy.some(l=>l.href===m.href)).map(m=>m.slug),['showgirl-costumes'],'the most specific new collection');
  assert.equal(mergeProductCollectionLinks([legacy[0]],release).length,2,'a single-link PDP grows by one only');
  assert.deepEqual(merged.map(m=>m.title),[...merged.map(m=>m.title)].sort((a,b)=>a.localeCompare(b,'en')));
  assert.equal(new Set(merged.map(m=>m.href)).size,merged.length,'no duplicates');
  assert.ok(merged.every(m=>!('memberCount' in m)));
});

test('a PDP already at or above the cap keeps exactly its legacy links (never removed, nothing added)',()=>{
  const legacy=['a','b','c','d','e','f'].map(s=>link(s,s.toUpperCase()));
  assert.deepEqual(mergeProductCollectionLinks(legacy,[{...link('g','G'),memberCount:1}]).map(m=>m.slug),['a','b','c','d','e','f']);
  assert.deepEqual(mergeProductCollectionLinks(legacy.slice(0,4),[{...link('g','G'),memberCount:1}]).map(m=>m.slug),['a','b','c','d']);
});

test('presentation keeps Complete the look and breadcrumb on phase-D links; page file untouched',()=>{
  const presentation=readFileSync('lib/storefrontProductPresentationServer.ts','utf8');
  assert.match(presentation,/readLandingCollectionMembers\(landingLinks\)/);
  assert.match(presentation,/readProductCollectionLinks\(String\(product\.canonical_product_id\),landingLinks\)/);
  const helper=readFileSync('lib/searchProductLandingLinks.ts','utf8');
  assert.match(helper,/'release_status','ACTIVE'/);
  assert.match(helper,/'item_role','INDEX_CANDIDATE'/);
  assert.match(helper,/isArchivedCollectionPath\(path\)/);
  assert.match(helper,/return \[\.\.\.legacy\];\n  \}\n\}/);
});
