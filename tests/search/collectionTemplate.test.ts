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

test('Shoulder Armor uses the owner-approved gold smiling waist-up hero and retains the prior silver asset',()=>{
  const hero=readFileSync('components/ShoulderArmorHeroPreview.tsx','utf8');
  assert.match(hero,/ASSETS\+'hero-gold-smile-v1\.webp'/);
  const gold=readFileSync('public/editorial/shoulder-hero-preview/hero-gold-smile-v1.webp');
  assert.equal(gold.subarray(0,4).toString(),'RIFF');
  assert.equal(gold.subarray(8,12).toString(),'WEBP');
  assert.equal(gold.length,131378);
  assert.ok(gold.includes(Buffer.from('ALPH')));
  const silver=readFileSync('public/editorial/shoulder-hero-preview/hero-static-approved.webp');
  assert.equal(createHash('sha1').update('blob '+silver.length+'\0').update(silver).digest('hex'),'9cf1c146a19e743f4d44292c2951bc1cd41ab1bc');
});

test('Carnival Costumes has a route-specific approved transparent hero while preserving the shared template',()=>{
 assert.match(page,/if\(candidate\.slug==='carnival-costumes'\)return \{imageUrl:'\/editorial\/home-couture\/carnival-hero-cutout-v1\.webp',[^\n]*cutout:true\};/);
 const asset=readFileSync('public/editorial/home-couture/carnival-hero-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,195986);
 assert.ok(asset.includes(Buffer.from('ALPH')));
});
