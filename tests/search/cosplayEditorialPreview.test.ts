import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {StorefrontProduct} from '../../lib/types.ts';
import {buildCosplayEditorialPreview,cosplayPreviewProducts,COSPLAY_PREVIEW_PATH} from '../../lib/cosplayEditorialPreview.ts';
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
 p('black-not-halloween','Black',['Goth'],[]),
];

test('Cosplay is the existing event scope; four real query presets use AND across axes and OR within Piece',()=>{
 const base=cosplayPreviewProducts(products);assert.equal(base.length,19);
 const model=buildCosplayEditorialPreview(products);assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
 assert.deepEqual(model.looks.map(l=>l.matchCount),[4,4,4,4]);
 assert.deepEqual(model.heroTiles.map(t=>t.title),['Dark\nFantasy','Golden\nGlamour','Futuristic\nCosplay','Otherworldly\nCharacters']);
 assert.ok(model.looks[0].filterLabels.includes('Halloween'));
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

test('preview is noindex and seeded on direct page-one filter URLs, not a released SEO owner',()=>{
 const page=readFileSync(new URL('../../app/collections/cosplay-costumes/page.tsx',import.meta.url),'utf8');
 assert.ok(page.includes('robots:{index:false,follow:false}'));
 assert.ok(page.includes("canonical:'/shop?event=Cosplay'"));
 assert.ok(page.includes("process.env.VERCEL_ENV!=='preview'"));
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
