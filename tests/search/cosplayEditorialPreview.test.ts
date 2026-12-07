import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {StorefrontProduct} from '../../lib/types.ts';
import {buildCosplayEditorialPreview,cosplayPreviewProducts,COSPLAY_PREVIEW_PATH,COSPLAY_RELATED_LINKS} from '../../lib/cosplayEditorialPreview.ts';
import {defaultShopFilters,filterShopProducts,parseShopNavigation,catalogPageHref} from '../../lib/shopCatalogNavigation.ts';

const p=(id:string,color:string,styles:string[],subtypes:string[],cosplay=true,halloween=false)=>({canonical_product_id:id,card_title:id,primary_image_url:'https://example.com/'+id+'.jpg',secondary_image_url:'https://example.com/'+id+'-2.jpg',photo_color_filter_values:[color],facets:{events:cosplay?['Cosplay',...(halloween?['Halloween']:[])]:[],styles,subtypes}} as unknown as StorefrontProduct);
const products=[
 ...Array.from({length:4},(_,i)=>p('black'+i,'Black',['Goth'],['Bodysuit'],true,true)),
 ...Array.from({length:4},(_,i)=>p('gold'+i,'Gold',['Fantasy'],['Horns'])),
 ...Array.from({length:4},(_,i)=>p('silver'+i,'Silver',['Futuristic'],['Spine'])),
 ...Array.from({length:4},(_,i)=>p('creature'+i,'Red',[],[i%2===0?'Mask':'Wings'])),
 p('outside','Gold',['Fantasy'],['Mask'],false),
 p('gold-nonfantasy','Gold',['Glam'],[]),
 p('silver-other','Silver',['Goth'],[]),
 p('black-not-dark','Black',['Classic'],[]),
];

test('Cosplay is the existing event scope; four real query presets use AND across axes and OR within Piece',()=>{
 const base=cosplayPreviewProducts(products);assert.equal(base.length,19);
 const model=buildCosplayEditorialPreview(products);assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
 assert.deepEqual(model.looks.map(l=>l.matchCount),[4,5,4,4]); // Gold + Glam OR Fantasy includes the explicit Glam-only fixture.
 assert.deepEqual(model.looks.map(l=>l.lowerPortraitOffsetX),[undefined,-6,-13,-16]);
 assert.deepEqual(model.heroTiles.map(t=>t.title),['Dark\nFantasy','Golden\nGlamour','Futuristic\nCosplay','Creature-Inspired\nCosplay']);
 assert.ok(model.looks[0].filterLabels.includes('Fantasy'));
 assert.ok(model.looks[0].filterLabels.includes('Goth'));
 for(const [i,l] of model.looks.entries()){
  assert.ok(l.href);const u=new URL(l.href,'https://thefeya.invalid');assert.equal(u.pathname,COSPLAY_PREVIEW_PATH);assert.equal(u.hash,'#catalog');
  const n=parseShopNavigation(Object.fromEntries(u.searchParams));assert.ok(n);
  const matches=filterShopProducts(base,n.filters);assert.equal(matches.length,l.matchCount);
  assert.equal(l.shown.length,2);assert.ok(l.shown.every(x=>matches.includes(x)));assert.equal(model.heroTiles[i].href,l.href);
 }
 assert.equal(filterShopProducts(base,defaultShopFilters()).length,19);
 assert.equal(catalogPageHref(1,defaultShopFilters(),COSPLAY_PREVIEW_PATH),COSPLAY_PREVIEW_PATH);
 assert.equal(buildCosplayEditorialPreview(products.filter(x=>x.canonical_product_id!=='silver0')),null,'do not promote fewer than four matched cards');
 assert.equal(buildCosplayEditorialPreview([...products.filter(x=>x.canonical_product_id!=='silver0'),products.find(x=>x.canonical_product_id==='silver1')!]),null,'duplicate ID cannot meet minimum');
});

test('cosplay root canonical uses active release authority; filtered views stay noindex',()=>{
 const page=readFileSync(new URL('../../app/collections/cosplay-costumes/page.tsx',import.meta.url),'utf8');
 assert.ok(page.includes('catalogPageHref(navigation.page,navigation.filters,COSPLAY_PREVIEW_PATH)'));
 assert.ok(page.includes('alternates:{canonical:path}'));
 assert.ok(page.includes('path===COSPLAY_PREVIEW_PATH?await releaseRobotsForPath(path):{index:false,follow:true}'));
 assert.ok(!page.includes("canonical:'/shop?event=Cosplay'"));
 assert.ok(!page.includes("process.env.VERCEL_ENV!=='preview'"));
 assert.ok(page.includes('initialNavigation={navigation.page===1?navigation:undefined}'));
 assert.ok(page.includes('catalogPath={COSPLAY_PREVIEW_PATH}'));
});

 test('near-duplicate audited designs cannot fill two editorial slots or inflate a thin group',()=>{
 const familyA=p('12a0faf1-9c3c-44e2-bbf1-1583ac309a46','Red',[],['Wings']);
 const familyB=p('74634519-add3-490f-8ef3-3b4d74a7ca7d','Red',[],['Wings']);
 const sample=[...products.filter(x=>!x.canonical_product_id.startsWith('creature')),...[familyA,familyB,p('mask-a','Red',[],['Mask']),p('mask-b','Red',[],['Mask'])]];
 assert.equal(buildCosplayEditorialPreview(sample),null);
 const full=[...sample,p('mask-c','Red',[],['Mask'])];
 const m=buildCosplayEditorialPreview(full);assert.ok(m);assert.equal(m.looks[3].matchCount,5);assert.ok(!m.looks[3].shown.some(x=>x.canonical_product_id===familyB.canonical_product_id));
 });

 test('owner-specified exact photos, mini-card ordering and short natural copy',()=>{
 const p2=(id:string,color:string,styles:string[],subtypes:string[],title=id,slug=id)=>({...p(id,color,styles,subtypes),card_title:title,product_slug:slug,facets:{...p(id,color,styles,subtypes).facets!,parts:[]}} as StorefrontProduct);
 const blackArt=p2('2a39f8ec-b5c3-403c-8f1a-7e10bb0ab829','Black',['Fantasy'],['Bodysuit']);
 const witch=p2('340b160f-93e3-4389-866f-df79cc14dea8','Black',['Goth'],['Horns']);const queen=p2('5124ce7f-daf1-45f7-bbe2-0f97f17ecaea','Black',['Goth'],['Spine']);
 const goldArt=p2('641ba42d-8ad9-4178-b0c6-d41c14fc8f66','Gold',['Fantasy'],['Tail']);const bunny=p2('c9ec5047-d7ca-4a97-9247-8d3fb56a3953','Gold',['Glam'],['Mask']);const goldWitch=p2('a767a1c1-65e7-4c0a-bd18-7a92f8ea4986','Gold',['Fantasy','Glam'],['Bodysuit']);
 const silverArt=p2('13300fb8-c39d-476f-9485-75747c4e6599','Silver',['Futuristic'],[]);const silverArms=p2('3a006050-ab78-4b4d-9964-ed8c9f32e923','Silver',['Futuristic'],[]);const silverWoman=p2('7bb70eab-b2f5-4079-96e7-d116484d1466','Silver',['Futuristic'],[]);
 const alien=p2('12a0faf1-9c3c-44e2-bbf1-1583ac309a46','Red',[],['Wings']);const redArt=p2('cb31d61b-027c-4c47-b7ba-bf16283ada9c','Red',[],['Spine'],'Halloween Costume With Red Bodysuit','red-1804455423');const demon=p2('9d6047ad-406d-4279-a10b-2918e111d587','Red',[],['Bodysuit'],'Red Demon Halloween Costume with Tail','red-1779245327');const plague=p2('98600aa8-307b-4165-a8ae-38e347c114bd','Red',[],['Mask']);
 const all=[...products,blackArt,witch,queen,goldArt,bunny,goldWitch,silverArt,silverArms,silverWoman,alien,redArt,demon,plague];const m=buildCosplayEditorialPreview(all);assert.ok(m);
 assert.equal(m.heroPhoto.src,'/editorial/cosplay-looks/gold-horned-corset-coral.webp');assert.equal(m.heroTiles[0].photo.src,blackArt.primary_image_url);assert.equal(m.looks[0].photo?.src,blackArt.primary_image_url);assert.equal(m.looks[1].photo?.src,goldArt.primary_image_url);assert.equal(m.looks[2].photo?.src,silverArt.primary_image_url);assert.equal(m.heroTiles[3].photo.src,alien.primary_image_url);assert.equal(m.looks[3].photo?.src,redArt.primary_image_url);
 assert.deepEqual(m.looks.map(l=>l.shown.map(p=>p.canonical_product_id)),[['340b160f-93e3-4389-866f-df79cc14dea8','5124ce7f-daf1-45f7-bbe2-0f97f17ecaea'],['c9ec5047-d7ca-4a97-9247-8d3fb56a3953','a767a1c1-65e7-4c0a-bd18-7a92f8ea4986'],['3a006050-ab78-4b4d-9964-ed8c9f32e923','7bb70eab-b2f5-4079-96e7-d116484d1466'],['9d6047ad-406d-4279-a10b-2918e111d587','98600aa8-307b-4165-a8ae-38e347c114bd']]);
 for(const look of m.looks){assert.ok(look.entry.body.split(/\s+/).length<=20);assert.doesNotMatch(look.entry.body,/choose|check|configuration|imagine|create/i);const u=new URL(look.href!,'https://thefeya.invalid');const n=parseShopNavigation(Object.fromEntries(u.searchParams))!;const matches=filterShopProducts(cosplayPreviewProducts(all),n.filters);assert.ok(look.shown.every(p=>matches.some(x=>x.canonical_product_id===p.canonical_product_id)));}
 assert.ok(!demon.facets!.subtypes.includes('Tail'),'do not mutate original catalog object');
 });

test('Cosplay-only owner banner and tile refinements retain original photos and lower panels',()=>{
 const page=readFileSync(new URL('../../app/collections/cosplay-costumes/page.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../../app/collections/cosplay-costumes/cosplayOwnerArt.module.css',import.meta.url),'utf8');
 assert.ok(page.includes('artStyles.scope'));
 assert.ok(page.includes('replacePhotoOnHover'));
 assert.deepEqual(COSPLAY_RELATED_LINKS.map(link=>link.href),['/shop?event=Halloween','/collections/carnival-costumes','/collections/burning-man-outfits','/collections/cyberpunk-outfits']);
 const related=page.indexOf('<CollectionRelatedLinks links={COSPLAY_RELATED_LINKS} compact/>');
 assert.ok(related>page.indexOf('<CollectionEditorialLooks ')&&related<page.indexOf('<CollectionEditorialFaq '));
 assert.ok(page.includes('<CollectionEditorialLooks looks={model.looks}/>'));
 assert.ok(page.includes('<CollectionEditorialFaq faq={COSPLAY_FAQ}/>'));
 assert.match(css,/object-fit:cover!important;\s*object-position:50% top!important/);
 assert.match(css,/feya-arc-stroke[\s\S]*?opacity:\.26/);
 assert.match(css,/feya-arc-glow[\s\S]*?opacity:\.25/);
 assert.match(css,/a:first-child img\)[\s\S]*?height:142%!important/);
 assert.match(css,/mask-image:linear-gradient\(90deg,transparent/);
 assert.ok(css.includes('height:138%!important'));
});

test('search title and description say original and handmade; the visible H1 is unchanged',async()=>{
  const {COSPLAY_TITLE,COSPLAY_SEO_TITLE,COSPLAY_SEO_DESCRIPTION}=await import('../../lib/cosplayEditorialPreview.ts');
  const page=readFileSync(new URL('../../app/collections/cosplay-costumes/page.tsx',import.meta.url),'utf8');
  assert.equal(COSPLAY_TITLE,'Cosplay Costumes');
  assert.match(COSPLAY_SEO_TITLE,/^Original Cosplay Costumes/);
  assert.match(COSPLAY_SEO_TITLE,/Handmade/);
  assert.ok((COSPLAY_SEO_TITLE+' | TheFEYA').length<=60);
  assert.ok(COSPLAY_SEO_DESCRIPTION.length>=120&&COSPLAY_SEO_DESCRIPTION.length<=160);
  assert.match(COSPLAY_SEO_DESCRIPTION,/not replicas/);
  assert.ok(page.includes('return {title:COSPLAY_SEO_TITLE,description:DESCRIPTION,'));
  assert.ok(page.includes('title={COSPLAY_TITLE}'),'hero H1 keeps the approved title');
});
