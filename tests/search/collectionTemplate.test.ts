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
  // Owner-specified filters keep their meaning even if a collection gets smaller.
  assert.match(page,/if\(carnivalOwner \|\| costumeMasks \|\| edcOutfits \|\| mensRave \|\| filterShopProducts\(products,filters\)\.length>=2\)/);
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

test('EDC keeps its two color looks and moves their existing portraits to the left',async()=>{
  const {COLLECTION_EDITORIAL_ART}=await import('../../config/collectionEditorialArt.ts');
  const {COLLECTION_LOOK_PRESETS}=await import('../../config/collectionLookPresets.ts');
  const {collectionEditAnchor}=await import('../../lib/collectionEditTiles.ts');
  const art=COLLECTION_EDITORIAL_ART['edc-outfits'];
  const pack=JSON.parse(readFileSync('docs/search/edc-outfits-content-20261130.json','utf8'));
  const shown=pack.modules.map((m:{heading:string})=>collectionEditAnchor(m.heading)).filter((id:string)=>!art.hiddenLooks?.includes(id));
  const holo='edit-holographic-sets-that-catch-the-lights';
  const glam='edit-gold-and-silver-sets-for-a-glam-look';
  assert.deepEqual(shown,[holo,glam]);
  assert.ok(page.includes('showCatalogLink={!edcOutfits}'));
  assert.ok(hero.includes('{showCatalogLink&&<a className={styles.cta}'));
  assert.deepEqual(COLLECTION_LOOK_PRESETS['edc-outfits'],{[holo]:{color:['Holographic']},[glam]:{color:['Gold','Silver']}});
  for(const id of shown){
    assert.ok((art.looks?.[id]?.lowerPortraitOffsetX??0)<0);
    assert.equal(art.looks?.[id]?.lowerImage,undefined);
  }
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

test('second owner correction uses exact native sources and scoped card replacements',async()=>{
 const {COLLECTION_EDITORIAL_ART:a}=await import('../../config/collectionEditorialArt.ts');
 const men=a['mens-chest-harnesses'].looks!;
 const wide=men['edit-matching-sets-for-stage-and-pride'];
 assert.equal(wide.split?.[0].productId,'f3f7a334-3b77-44ce-bb2a-b0daff184ab1');
 assert.equal(wide.split?.[0].which,'secondary');
 assert.equal(wide.split?.[1].productId,'b8ab6fa1-1af6-4c52-b6fb-5b766e6d99da');
 assert.equal(men['edit-suspender-styles-for-a-shirt-or-vest'].includePortraitCard,true);
 assert.ok(men['edit-suspender-styles-for-a-shirt-or-vest'].lowerImage!.shiftX!<0);
 assert.ok(wide.lowerImage!.shiftX!<0&&wide.lowerImage!.zoom!>1.3);
 const rave=a['rave-tops'];assert.deepEqual(rave.hiddenChips,['bra tops','top only']);
 assert.equal(rave.looks!['edit-gold-tops-with-matching-skirts'].cardReplacements!['a9fa4b69-4f79-4669-bd60-783a05d12296'],'df2227dc-3d74-4b19-848f-f9210e46dccd');
 const show=a['showgirl-costumes'].looks!;
 const gold=show['edit-gold-looks-with-fringe-and-shine'];assert.equal(gold.image?.which,'secondary');assert.equal(gold.lowerImage?.productId,'ffbf1db6-6fae-4606-afbe-013415d6421d');assert.equal(gold.cardReplacements!['ffbf1db6-6fae-4606-afbe-013415d6421d'],'9e47719d-1afd-4298-808e-bacae86bbc38');
 assert.equal(show['edit-burlesque-and-cabaret-looks'].cardReplacements!['7bc4e89c-155d-45b8-982f-46253b7ed18d'],'a6239781-34bb-42a1-85ae-91a733f7df65');
 const holo=show['edit-holographic-sets-with-feathers-and-petals'];assert.equal(holo.lowerImage?.productId,'4033e707-98e2-45ad-9fd6-b7d615673fa3');assert.equal(holo.cardReplacements!['4033e707-98e2-45ad-9fd6-b7d615673fa3'],'6a4c1f02-8f02-4aca-b70d-8d9ac66b9b40');
 assert.deepEqual(Object.keys(a).filter(slug=>a[slug].hiddenChips).sort(),['costume-headpieces','rave-tops']);
});

test('Costume Headpieces crops the three requested looks independently and opens masks by piece',async()=>{
 const {COLLECTION_EDITORIAL_ART}=await import('../../config/collectionEditorialArt.ts');
 const {COLLECTION_LOOK_PRESETS}=await import('../../config/collectionLookPresets.ts');
 const art=COLLECTION_EDITORIAL_ART['costume-headpieces'];
 const presets=COLLECTION_LOOK_PRESETS['costume-headpieces'];
 assert.equal(art.portrait?.productId,'50c370fb-3f41-4e49-8e3b-cbc5e1dd478b');
 assert.deepEqual(art.hiddenChips,['glam','mirror']);
 assert.deepEqual(Object.keys(art.looks||{}),['edit-horned-headpieces','edit-fantasy-and-sci-fi-characters','edit-bunny-and-cat-looks']);
 const horns=art.looks!['edit-horned-headpieces'];
 assert.equal(horns.image?.productId,'a74a2415-92a4-488c-b4d2-7bdeb601a0c4');
 assert.equal(horns.image?.which,'secondary');
 assert.equal(horns.hover?.productId,'83ea907b-a523-47cf-834f-5a1b16b80339');
 assert.match(horns.hover?.galleryUrl||'',/il_fullxfull\.6650798145_gkpw\.jpg$/);
 assert.equal(horns.lowerImage?.productId,'a3aa7148-889a-42de-9d2d-2e0fca631ed4');
 const fantasy=art.looks!['edit-fantasy-and-sci-fi-characters'];
 assert.equal(fantasy.image?.productId,'12a0faf1-9c3c-44e2-bbf1-1583ac309a46');
 assert.equal(fantasy.lowerImage?.productId,fantasy.image?.productId);
 assert.equal(fantasy.hover,undefined);
 const masks=art.looks!['edit-bunny-and-cat-looks'];
 assert.equal(masks.image,undefined);
 assert.equal(masks.hover?.productId,'c7b07eb1-d003-471b-a3f9-40b1c98edc19');
 assert.equal(masks.lowerImage?.productId,'72d8461a-1f64-40eb-b3f7-959a19a0c8fa');
 assert.ok([horns,fantasy,masks].every(look=>look.lowerPortraitOffsetX===-9&&look.lowerImage?.shiftX===undefined));
 assert.deepEqual(masks.featuredProductIds,['c9ec5047-d7ca-4a97-9247-8d3fb56a3953','c7b07eb1-d003-471b-a3f9-40b1c98edc19']);
 assert.deepEqual(presets['edit-bunny-and-cat-looks'],{piece:['Mask']});
 assert.deepEqual(presets['edit-fantasy-and-sci-fi-characters'],{style:['Sci-Fi','Fantasy']});
});

test('release preserves previously approved Rave Outfits visual-only corrections',async()=>{
 const {COLLECTION_EDITORIAL_ART}=await import('../../config/collectionEditorialArt.ts');
 const portrait=COLLECTION_EDITORIAL_ART['rave-outfits'].portrait;
 assert.equal(portrait?.src,'/editorial/rave-looks/silver-braid-hero-v1.webp');
 assert.equal(portrait.cutout,true);
 assert.equal(portrait.backlight,'blue-violet');
 assert.ok(readFileSync('public'+portrait.src).includes(Buffer.from('ALPH')));
 assert.match(page,/const raveOutfits=candidate\.slug==='rave-outfits'/);
 assert.match(page,/const swap=raveOutfits&&Boolean\(hover\)/);
 assert.match(page,/imageUrl:swap&&hover\?hover:base/);
 assert.match(page,/hoverImageUrl:swap\?base:hover/);
 assert.match(page,/raveOutfits&&tile\.key===raveWinterId\?'Current picks'/);
 assert.match(page,/raveOutfits&&entry\.id===raveWinterId\)return \[entry\.id,null\]/);
 const summaries=readFileSync('config/collectionLookSummaries.ts','utf8');
 assert.match(summaries,/'edit-outfits-for-new-years-eve-and-indoor-winter-raves':/);
 assert.match(page,/\['metallic','mirror'\]\.includes/);
});
test('Go-Go owner-approved presentation cannot claim indexation outside the active Search Release',()=>{
 const go=readFileSync('app/collections/go-go-dancer-outfits/page.tsx','utf8');
 assert.ok(go.includes('export const instant = false'));
 assert.ok(go.includes('alternates:{canonical:path}'));
 assert.ok(go.includes('path===GO_GO_PREVIEW_PATH?await releaseRobotsForPath(path):{index:false,follow:true}'));
 assert.ok(!go.includes("canonical:'/shop?dance=Go-Go+Dancer'"));
 assert.doesNotMatch(go,/if\(process\.env\.VERCEL_ENV!=='preview'\)notFound\(\)/);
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
