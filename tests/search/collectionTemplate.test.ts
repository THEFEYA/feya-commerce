import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// Owner canon 2026-12-02: the approved Shoulder Armor editorial composition is the
// template for every other collection; Shoulder Armor itself stays on its locked files.
const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
const hero=readFileSync('components/CollectionTemplateHero.tsx','utf8');
const heroCss=readFileSync('components/CollectionTemplateHero.module.css','utf8');
const looks=readFileSync('components/CollectionTemplateLooks.tsx','utf8');
const looksCss=readFileSync('components/CollectionTemplateLooks.module.css','utf8');

test('collections other than Shoulder Armor render the shared editorial template',()=>{
  assert.match(page,/const template=!shoulderHeroPreview&&!compactShoulder&&!editorial&&hasEditTiles&&editEntries\.length>0/);
  assert.match(page,/shoulderHeroPreview\?<ShoulderArmorHeroPreview[\s\S]*?:editorial\?<CollectionEditorialHero [\s\S]*?:template\?<CollectionTemplateHero /);
  assert.match(page,/<ShoulderArmorLooks [\s\S]*?:editorial\?<CollectionEditorialLooks [\s\S]*?:template\?<CollectionTemplateLooks /);
  assert.match(page,/compactShoulder\?<ShoulderArmorFaq [\s\S]*?:editorial\?<CollectionEditorialFaq [\s\S]*?:template\?<CollectionTemplateFaq /);
  // Hero tiles and lower panels open the same filtered catalog (one preset map).
  assert.match(page,/return \{\.\.\.tile,href:preset\?\.href\|\|tile\.href/);
  assert.match(page,/presets=\{templatePresets\}/);
  // Curated presets: AND across groups, scope as the first check, fallback below two pieces.
  assert.match(page,/if\(filterShopProducts\(products,filters\)\.length>=2\)/);
  assert.match(page,/labels:\[\.\.\.new Set\(\[\.\.\.\(scopeLabel\?\[scopeLabel\]:\[\]\),\.\.\.applied\]\)\]/);
});

test('hero keeps the approved geometry and the 4 / 3 / 2 tile rules',()=>{
  for(const rule of ['.s0{left:48.6%;top:7.6%;width:27.7%;height:42%}','.s1{left:74.1%;top:7.6%;width:24.4%;height:42%}','.s2{left:46.5%;top:51.4%;width:26.6%;height:44.2%}','.s3{left:70.8%;top:51.4%;width:27.7%;height:44.2%}'])
    assert.ok(heroCss.includes(rule),rule);
  assert.match(hero,/count===3\)return \[\{cls:'s0'[\s\S]*?cls:'wideBottom',path:'wide'\}\]/);
  assert.match(hero,/const shown=tiles\.slice\(0,4\)/);
  assert.match(hero,/hoverImage/);
  assert.match(hero,/More about this collection/);
});

test('an odd number of looks ends with one full-width panel (most matching pieces)',()=>{
  assert.match(looks,/entries\.length%2===0\)return \{ordered:entries,wideId:null/);
  assert.match(looks,/slice\(0,wide\?4:2\)/);
  assert.match(looks,/View selection/);
  assert.match(looksCss,/\.wide\{grid-column:1\/-1/);
  assert.ok(looksCss.includes('.presetFilters{'),'preset filter labels copied from the approved Shoulder CSS');
});

test('Shoulder Armor locked files are untouched by the template',()=>{
  const freeze=JSON.parse(readFileSync('config/product-os-ui-freeze.json','utf8'));
  const blobs:Record<string,string>=freeze.files||{};
  for(const path of ['components/ShoulderArmorLooks.tsx','components/ShoulderArmorLooks.module.css','components/ShoulderArmorHeroPreview.tsx','components/ShoulderArmorHeroPreview.module.css','lib/shoulderCollectionScope.ts']){
    const expected=blobs[path];
    assert.ok(expected,path+' is frozen');
    const body=readFileSync(path);
    const blob=createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
    assert.equal(blob,expected,path);
  }
});

test('curated look presets never put two AND values into Piece for one look',async()=>{
  const {COLLECTION_LOOK_PRESETS}=await import('../../config/collectionLookPresets.ts');
  const allowedOr=new Set(['Headpiece|Crown','Bodysuit|Harness|Full Body Harness']);
  for(const [slug,looks] of Object.entries(COLLECTION_LOOK_PRESETS))for(const [id,spec] of Object.entries(looks as Record<string,{piece?:string[]}>)){
    assert.match(id,/^edit-/,slug+' '+id);
    if(spec.piece&&spec.piece.length>1)assert.ok(allowedOr.has(spec.piece.join('|')),slug+' '+id+' uses Piece as OR alternatives only');
  }
});


test('owner correction config is scoped to the three template collections and preserves stable look anchors',async()=>{
 const {COLLECTION_EDITORIAL_ART}=await import('../../config/collectionEditorialArt.ts');
 const rave=COLLECTION_EDITORIAL_ART['rave-tops'];
 assert.deepEqual(rave.hiddenLooks,['edit-corset-and-armor-tops','edit-bra-tops-and-minimal-sets']);
 assert.equal(rave.heroOrder?.length,3);assert.equal(rave.heroOrder?.[2],'edit-silver-and-mirror-metallic-tops');
 assert.equal(rave.looks?.['edit-silver-and-mirror-metallic-tops']?.split?.length,2);
 const show=COLLECTION_EDITORIAL_ART['showgirl-costumes'];assert.equal(show.looks?.['edit-showgirl-sets-with-a-headpiece']?.image?.productId,'7bc4e89c-155d-45b8-982f-46253b7ed18d');assert.doesNotMatch(show.looks?.['edit-gold-looks-with-fringe-and-shine']?.displayHeading||'',/fringe/i);
 assert.equal(COLLECTION_EDITORIAL_ART['mens-chest-harnesses'].looks?.['edit-matching-sets-for-stage-and-pride']?.split?.[0]?.productId,'f3f7a334-3b77-44ce-bb2a-b0daff184ab1');
 assert.ok(!COLLECTION_EDITORIAL_ART['festival-outfits']);assert.ok(!COLLECTION_EDITORIAL_ART['cyberpunk-outfits']);
});
