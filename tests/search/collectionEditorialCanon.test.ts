import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionUsesEditorialCanon,buildCollectionEditorialCanon} from '../../lib/collectionEditorialCanon.ts';
import {collectionEditAnchor,type CollectionEditTile} from '../../lib/collectionEditTiles.ts';
import {CYBERPUNK_HIDDEN_LOOKS,cyberpunkLookFacets} from '../../lib/cyberpunkLooks.ts';
import {isStagePerformanceProduct, stagePerformanceFacets, STAGE_DRAG_GOLD_SET_ID} from '../../lib/stagePerformanceLook.ts';
import type {StorefrontProduct} from '../../lib/types.ts';
import {parseShopNavigation,filterShopProducts,defaultShopFilters} from '../../lib/shopCatalogNavigation.ts';

test('editorial canon is explicit and derives matching preset labels and product cards from the collection',()=>{
  const mk=(id:string,color:string,persona:string,audience:string,style:string)=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',secondary_image_url:'https://example.com/'+id+'-2.jpg',photo_color_filter_values:[color],color_filter_values:[color],facets:{personas:[persona],audience:[audience],styles:[style],effects:['Mirror'],subtypes:['Shoulder'],events:['Cosplay']}} as unknown as StorefrontProduct);
  const products=[mk('s1','Silver','Warrior','Women','Cyberpunk'),mk('s2','Silver','Robot','Women','Cyberpunk'),mk('r2','Gold','Robot','Women','Futuristic'),mk('h1','Holographic','Alien','Women','Fantasy'),mk('h2','Holographic','Alien','Women','Fantasy'),mk('m1','Gold','Warrior','Men','Cyberpunk'),mk('m2','Silver','Robot','Men','Cyberpunk'),mk('m3','Silver','Warrior','Men','Futuristic'),mk('w3','Silver','Warrior','Women','Futuristic'),mk('p1','Black','Warrior','Women','Post-Apocalyptic'),mk('p2','Gold','Warrior','Women','Post-Apocalyptic')];
  const headings=['Silver and chrome cyber armor','Robot and cyborg costumes','Holographic and winged cyber looks','Men’s cyberpunk armor','Black and gold post-apocalyptic sets'];
  const ids=[['s1','s2'],['s2','r2'],['h1','h2'],['m1','m2'],['p1','p2']];
  const entries=headings.map((heading,i)=>({id:collectionEditAnchor(heading),heading,body:'approved copy',picks:ids[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile))
    .filter(entry=>!CYBERPUNK_HIDDEN_LOOKS.includes(entry.id));
  assert.equal(collectionUsesEditorialCanon('shoulder-armor'),false,'approved original remains separate');
  assert.equal(collectionUsesEditorialCanon('cyberpunk-outfits'),true);
  assert.equal(buildCollectionEditorialCanon('unknown',entries,products,'/collections/unknown',new Map()),null);
  const model=buildCollectionEditorialCanon('cyberpunk-outfits',entries,products,'/collections/cyberpunk-outfits',new Map());
  assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
  for(const [i,l] of model.looks.entries()){
    assert.ok(l.href);const url=new URL(l.href,'https://thefeya.invalid');
    assert.equal(url.pathname,'/collections/cyberpunk-outfits');assert.equal(url.hash,'#catalog');
    const nav=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(nav);
    const matches=filterShopProducts(products,nav.filters);
    assert.equal(l.matchCount,matches.length);assert.equal(l.shown.length,2);
    assert.ok(l.shown.every(p=>matches.includes(p)));assert.ok(l.filterLabels.length);
    assert.equal(model.heroTiles[i].href,l.href);
  }
  assert.deepEqual(model.looks[0].filterLabels,['Silver','Cyberpunk','Women']);
  assert.deepEqual(model.looks[1].filterLabels,['Robot']);
  assert.deepEqual(model.looks[2].filterLabels,['Available: Holographic']);
  assert.deepEqual(model.looks[3].filterLabels,['Post-Apocalyptic']);
  assert.equal(model.looks[0].matchCount,2);
  assert.equal(model.looks[3].matchCount,2);
  assert.equal(model.looks[1].matchCount,3,'robot includes both audiences');
  assert.match(model.looks[0].entry.heading,/Women/);
  assert.equal(model.looks[0].entry.id,entries[0].id,'existing anchor remains stable');
  assert.equal(model.looks[3].entry.heading,'Post-apocalyptic glam outfits');
  assert.doesNotMatch(model.looks[3].entry.body,/black|gold/i);
  assert.equal(entries[3].heading,'Black and gold post-apocalyptic sets','governed source unchanged');
  assert.ok(model.chips.some(chip=>chip.label==='Men'));
  assert.equal(model.heroPhoto.src,'/editorial/cyberpunk-looks/cyberpunk-hero-approved.webp');
  assert.equal(model.heroPhoto.theme,'neon-blue');
  assert.ok(!model.chips.some(chip=>['Mirror','Couples'].includes(chip.label)));
  const navSilver=()=>({...defaultShopFilters(),color:['Silver']});
  const noWomenCyberpunk=products.filter(p=>!['s1','s2'].includes(p.canonical_product_id));
  const strict=buildCollectionEditorialCanon('cyberpunk-outfits',entries,noWomenCyberpunk,'/collections/cyberpunk-outfits',new Map([[entries[0].id,{filters:navSilver()}]]));
  if(strict)assert.equal(strict.looks[0].href,null,'never silently broaden owner-approved filter');

});

test('Cyberpunk look additions combine with existing facets without modifying catalog products',()=>{
  const robots=['85752f94-b2d7-465e-ace2-40bb77977461','e51e0a66-8358-41f9-bd51-2ab4833b24b3','4da73818-2f50-43de-b326-8b2c63b17983'];
  const glam=['fefd1c3e-2fd1-47c9-970f-c30962c1a737','4b0c8180-774d-4d5c-a12c-0864f305d1cb','3ec78c4d-7cdb-4628-aa3b-083acefcbe45'];
  const catalog=[...robots,...glam,'other'].map(canonical_product_id=>({
    canonical_product_id,facets:{personas:['Warrior'],styles:['Futuristic']},
  } as StorefrontProduct));
  const local=catalog.map(cyberpunkLookFacets);
  const results=(filters:Partial<ReturnType<typeof defaultShopFilters>>)=>filterShopProducts(local,{...defaultShopFilters(),...filters}).map(p=>p.canonical_product_id);
  assert.deepEqual(results({persona:['Robot'],style:['Futuristic']}),robots);
  assert.deepEqual(results({style:['Post-Apocalyptic'],persona:['Warrior']}),glam);
  assert.ok(catalog.every(p=>p.facets?.styles.length===1&&p.facets.personas.length===1));
  assert.ok(local.every(p=>cyberpunkLookFacets(p)===p));
});

test('performance editorial canon uses actual collection facets without leaking into other routes',()=>{
  const p=(id:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>)=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',facets:{subtypes:[],performance:[],dance:[],personas:[],...facets}} as unknown as StorefrontProduct);
  const products=[p('head1',{subtypes:['Headpiece']}),p('head2',{subtypes:['Headpiece']}),p('dance1',{dance:['Go-Go Dancer']}),p('dance2',{dance:['Go-Go Dancer']}),p('robot1',{personas:['Robot']}),p('robot2',{personas:['Robot']}),p('drag1',{performance:['Drag Queen']}),p('drag2',{performance:['Drag Queen']}),p('other',{})];
  const headings=['Showgirl and headpiece sets','Dance and go-go costumes','Robot, sci-fi and armor looks','Drag and character costumes'];
  const picks=[['head1','head2'],['dance1','dance2'],['robot1','robot2'],['drag1','drag2']];
  const entries=headings.map((heading,i)=>({id:'edit-stage-'+i,heading,body:'approved copy',picks:picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
  const model=buildCollectionEditorialCanon('performance-costumes',entries,products,'/collections/performance-costumes',new Map());
  assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
  assert.deepEqual(model.looks.map(l=>l.filterLabels),[['Headpiece'],['Go-Go Dancer'],['Robot'],['Drag Queen']]);
  for(const [i,l] of model.looks.entries()){
    assert.ok(l.href);assert.equal(model.heroTiles[i].href,l.href);
    const url=new URL(l.href,'https://thefeya.invalid');assert.equal(url.pathname,'/collections/performance-costumes');assert.equal(url.hash,'#catalog');
    const nav=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(nav);
    assert.equal(filterShopProducts(products,nav.filters).length,2);assert.equal(l.shown.length,2);
    assert.ok(l.shown.every(product=>filterShopProducts(products,nav.filters).includes(product)));
  }
  assert.equal(model.heroPhoto.theme,undefined,'stage must not inherit Cyberpunk neon');
});


test('festival and bodysuit editorial presets preserve existing collection boundaries and exact links',()=>{
  const p=(id:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>,color:string='')=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',photo_color_filter_values:color?[color]:[],color_filter_values:color?[color]:[],facets:{subtypes:[],personas:[],styles:[],audience:[],dance:[],...facets}} as unknown as StorefrontProduct);
  const festival=[p('gold',{subtypes:['Skirt']},'Gold'),p('silver',{subtypes:['Skirt']},'Silver'),p('h1',{},'Holographic'),p('h2',{},'Holographic'),p('w1',{personas:['Warrior']}),p('w2',{personas:['Warrior']}),p('c1',{audience:['Couples']}),p('c2',{audience:['Couples']}),p('other',{})];
  const body=[p('w1',{personas:['Warrior']}),p('w2',{personas:['Warrior']}),p('h1',{},'Holographic'),p('h2',{},'Holographic'),p('f1',{styles:['Fantasy']}),p('f2',{styles:['Fantasy']}),p('d1',{dance:['Go-Go Dancer']}),p('d2',{dance:['Go-Go Dancer']}),p('other',{})];
  const cases=[{slug:'festival-outfits',products:festival,headings:['Gold and silver festival sets','Holographic and fringe looks','Warrior armor for desert festivals','Matching looks and accessories'],picks:[['gold','silver'],['h1','h2'],['w1','w2'],['c1','c2']],labels:[['Skirt','Gold','Silver'],['Available: Holographic'],['Warrior'],['Couples']]},{slug:'bodysuits',products:body,headings:['Metallic and armor bodysuits','Holographic bodysuits','Fantasy bodysuits with horns, wings and tails','Bodysuits for dance and go-go'],picks:[['w1','w2'],['h1','h2'],['f1','f2'],['d1','d2']],labels:[['Warrior'],['Available: Holographic'],['Fantasy'],['Go-Go Dancer']]}];
  for(const c of cases){
    const path='/collections/'+c.slug;
    const entries=c.headings.map((heading,i)=>({id:'edit-'+i,heading,body:'approved copy',picks:c.picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
    const model=buildCollectionEditorialCanon(c.slug,entries,c.products,path,new Map());assert.ok(model);assert.equal(model.heroTiles.length,4);assert.deepEqual(model.looks.map(l=>l.filterLabels),c.labels);
    if(c.slug==='bodysuits') assert.deepEqual(model.looks.map(l=>l.lowerPortraitOffsetX),[-12,-7,-8,-6]);
    for(const [i,l] of model.looks.entries()){assert.ok(l.href);assert.equal(model.heroTiles[i].href,l.href);const url=new URL(l.href,'https://thefeya.invalid');assert.equal(url.pathname,path);assert.equal(url.hash,'#catalog');const nav=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(nav);const matches=filterShopProducts(c.products,nav.filters);assert.equal(matches.length,2);assert.equal(l.shown.length,2);assert.ok(l.shown.every(product=>matches.includes(product)));}
  }
});


test('festival owner-selected photos and mini cards are independent and remain within their preset',()=>{
 const p=(id:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>,color:string='')=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'/1.jpg',secondary_image_url:'https://example.com/'+id+'/2.jpg',photo_color_filter_values:color?[color]:[],color_filter_values:color?[color]:[],facets:{subtypes:[],personas:[],audience:[],...facets}} as unknown as StorefrontProduct);
 const amazon='b524764b-6dba-4c51-be55-f1ec92fc60cf',warrior='1eb4b55c-dedf-4399-92fd-c94c8d962091',dune='8635ab3f-cf01-42fb-a4da-508c7fd0db65',oldWarrior='f44cb59b-1632-4c86-b376-8afd205a6e63',oldCouple='057fbd51-52f5-4404-b126-e5d75b8599f4',newCouple='f012a88f-44db-4e17-ba57-7f60bb7b5719',goldCouple='a759b44e-1329-47a6-a444-0c9feabcc0ce';
 const products=[p('gold',{subtypes:['Skirt']},'Gold'),p('silver',{subtypes:['Skirt']},'Silver'),p('h1',{},'Holographic'),p('h2',{},'Holographic'),...([amazon,warrior,dune,oldWarrior].map(id=>p(id,{personas:['Warrior']}))),...([oldCouple,newCouple,goldCouple].map(id=>p(id,{audience:['Couples']}))),p('outside',{})];
 const headings=['Gold and silver festival sets','Holographic and fringe looks','Warrior armor for desert festivals','Matching looks and accessories'];
 const picks=[['gold','silver'],['h1','h2'],[amazon,oldWarrior],[oldCouple,goldCouple]];
 const entries=headings.map((heading,i)=>({id:'edit-festival-'+i,heading,body:'approved copy',picks:picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
 const m=buildCollectionEditorialCanon('festival-outfits',entries,products,'/collections/festival-outfits',new Map());assert.ok(m);
 const w=m.looks[2],c=m.looks[3];assert.deepEqual(w.shown.map(p=>p.canonical_product_id),[amazon,dune]);assert.deepEqual(c.shown.map(p=>p.canonical_product_id),[goldCouple,newCouple]);assert.equal(w.photo?.src,'https://example.com/'+warrior+'/1.jpg');assert.equal(m.heroTiles[2].photo.hover,'https://example.com/'+warrior+'/2.jpg');assert.equal(c.photo?.src,'https://example.com/'+oldCouple+'/1.jpg');assert.equal(m.heroTiles[3].photo.src,'https://example.com/'+newCouple+'/1.jpg');assert.equal(m.heroTiles[3].photo.hover,'https://example.com/'+newCouple+'/2.jpg');assert.equal(w.href,m.heroTiles[2].href);assert.equal(c.href,m.heroTiles[3].href);
 assert.equal(m.looks[0].entry.heading,'Gold and silver festival skirt sets');assert.equal(m.looks[1].entry.heading,'Holographic festival looks');assert.doesNotMatch(m.looks[1].entry.body,/fringe/i);assert.equal(entries[0].heading,headings[0]);
 const missing=buildCollectionEditorialCanon('festival-outfits',entries,products.filter(p=>p.canonical_product_id!==newCouple),' /collections/festival-outfits'.trim(),new Map());assert.ok(missing);assert.ok(missing.looks[3].shown.every(p=>p.canonical_product_id!==newCouple));
});


test('festival skirt gallery pair changes only the upper tile; lower art and pinned cards stay approved',()=>{
 const p=(id:string,color:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>={})=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'/1.jpg',secondary_image_url:'https://example.com/'+id+'/2.jpg',photo_color_filter_values:[color],color_filter_values:[color],facets:{subtypes:[],personas:[],audience:[],...facets}} as unknown as StorefrontProduct);
 const original='330fd9bc-f3d0-4eec-8e98-b36fb490b486',gold='40384eea-fd82-40f4-98e7-804383c42796',silver='9d1d101d-e1d1-48fd-ac41-65c07dd5ce05',fringe='ffbf1db6-6fae-4606-afbe-013415d6421d';
 const products=[p(original,'Gold',{subtypes:['Skirt']}),p(gold,'Gold',{subtypes:['Skirt']}),p(silver,'Silver',{subtypes:['Skirt']}),p(fringe,'Gold',{subtypes:['Skirt']}),p('h1','Holographic'),p('h2','Holographic'),p('w1','Gold',{personas:['Warrior']}),p('w2','Gold',{personas:['Warrior']}),p('c1','Gold',{audience:['Couples']}),p('c2','Gold',{audience:['Couples']})];
 const headings=['Gold and silver festival sets','Holographic and fringe looks','Warrior armor for desert festivals','Matching looks and accessories'];const picks=[[original,silver],['h1','h2'],['w1','w2'],['c1','c2']];
 const entries=headings.map((heading,i)=>({id:'edit-final-'+i,heading,body:'approved copy',picks:picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
 const m=buildCollectionEditorialCanon('festival-outfits',entries,products,'/collections/festival-outfits',new Map());assert.ok(m);assert.deepEqual(m.looks[0].shown.map(x=>x.canonical_product_id),[gold,silver]);assert.match(m.looks[0].photo?.src||'',/6696170658/);assert.equal(m.looks[0].photo?.position,'67% 72%');assert.equal(m.heroTiles[0].photo.src,'https://i.etsystatic.com/54033853/r/il/0210a4/6696170658/il_fullxfull.6696170658_mjzp.jpg');assert.equal(m.heroTiles[0].photo.hover,'https://i.etsystatic.com/54033853/r/il/6e18d7/6744208793/il_fullxfull.6744208793_en2a.jpg');assert.equal(m.heroTiles[0].photo.position,'67% 90%');assert.equal(m.heroTiles[0].photo.hoverPosition,'67% 72%');assert.equal(m.heroTiles[0].href,m.looks[0].href);
 const missing=buildCollectionEditorialCanon('festival-outfits',entries,products.filter(p=>p.canonical_product_id!==fringe),'/collections/festival-outfits',new Map());assert.ok(missing);assert.equal(missing.heroTiles[0].photo.src,'https://example.com/'+original+'/1.jpg');assert.equal(missing.heroTiles[0].photo.hover,'https://example.com/'+original+'/2.jpg');assert.deepEqual(m.heroTiles.slice(1),missing.heroTiles.slice(1));assert.deepEqual(m.looks.slice(1),missing.looks.slice(1));assert.deepEqual(m.chips,missing.chips);assert.deepEqual(m.looks[0].shown,missing.looks[0].shown);
});


test('Stage owner pins exact requested products and independent portraits',()=>{
 const p=(id:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>={})=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'/1.jpg',secondary_image_url:'https://example.com/'+id+'/2.jpg',photo_color_filter_values:[],color_filter_values:[],facets:{subtypes:[],personas:[],audience:[],performance:[],dance:[],...facets}} as unknown as StorefrontProduct);
 const silver='d0625355-308f-4edd-9c28-e358491c12a3',alien='12a0faf1-9c3c-44e2-bbf1-1583ac309a46',dragon='641ba42d-8ad9-4178-b0c6-d41c14fc8f66',head='2b8d122f-5830-4bc6-8e11-7e3ae594c9b2',robot='e39f9164-4001-4f63-9407-a1ddd3d962dd',goldRobot='6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f',red='f473fb62-0440-473c-a7fb-a52dccafebc6',silverDrag='f3d4bdd8-9ba0-400b-9cfc-e4a8097707fc';
 const bunny='6ddd240e-01ae-4ac8-800e-3a14dbac64a0',pink='81224290-77db-4738-923b-65a16d1c691a';
 const gold=p(STAGE_DRAG_GOLD_SET_ID,{performance:['Stage & Fashion']});
 const products=[gold,p(bunny,{dance:['Go-Go Dancer']}),p(pink,{performance:['Drag Queen']}),p(silver),p(alien,{subtypes:['Headpiece']}),p(dragon,{subtypes:['Headpiece']}),p(head,{subtypes:['Headpiece']}),p('d1',{dance:['Go-Go Dancer']}),p('d2',{dance:['Go-Go Dancer']}),p(robot,{personas:['Robot']}),p(goldRobot,{personas:['Robot']}),p(red,{performance:['Drag Queen']}),p(silverDrag,{performance:['Drag Queen']})];
 const headings=['Showgirl and headpiece sets','Dance and go-go costumes','Robot, sci-fi and armor looks','Drag and character costumes'];const picks=[[head,dragon],['d1','d2'],[robot,goldRobot],[red,silverDrag]];
 const entries=headings.map((heading,i)=>({id:'edit-stage-owner-'+i,heading,body:'approved copy',picks:picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
 const m=buildCollectionEditorialCanon('performance-costumes',entries,products.map(stagePerformanceFacets),'/collections/performance-costumes',new Map());assert.ok(m);assert.equal(m.heroPhoto.src,'https://example.com/'+silver+'/1.jpg');assert.match(m.heroTiles[0].photo.src,/6800388536/);assert.match(m.looks[0].photo?.src||'',/6800388536/);assert.deepEqual(m.looks[0].shown.map(p=>p.canonical_product_id),[dragon,head]);assert.deepEqual(m.looks[2].shown.map(p=>p.canonical_product_id),[robot,goldRobot]);assert.deepEqual(m.looks[3].shown.map(p=>p.canonical_product_id),[red,STAGE_DRAG_GOLD_SET_ID]);assert.equal(m.heroTiles[1].photo.src,'https://example.com/'+bunny+'/1.jpg');assert.equal(m.looks[1].photo?.src,'https://example.com/'+bunny+'/1.jpg');assert.match(m.heroTiles[3].photo.src,/6621763355/);assert.match(m.heroTiles[3].photo.hover||'',/6573654754/);assert.match(m.looks[3].photo?.src||'',/6621763355/);
 assert.equal(m.heroTiles[3].label,'Drag Show Costumes');
 assert.equal(m.heroTiles[3].title.replace(/\s+/g,' '),'Drag Show Costumes');
 assert.equal(m.looks[3].entry.heading,'Drag Show Costumes');
 assert.deepEqual(m.looks.map(look=>look.lowerPortraitOffsetX),[-14,-17,-8,-7]);
 const dragCards=filterShopProducts(products.map(stagePerformanceFacets),{...defaultShopFilters(),performance:['Drag Queen']});
 assert.deepEqual(dragCards.map(card=>card.canonical_product_id),[STAGE_DRAG_GOLD_SET_ID,pink,red,silverDrag]);
 assert.deepEqual(gold.facets!.performance,['Stage & Fashion']);
 assert.equal(stagePerformanceFacets(dragCards[0]),dragCards[0]);
});

test('Stage removes only the two requested festival sets and keeps the remaining order',()=>{
 const ids=['a9fa4b69-4f79-4669-bd60-783a05d12296','481ca9fa-1100-439d-b52b-80caadba52a9',
   '5e034423-6c04-459b-b7d7-0d10ad564c4e','afdb0aea-7a68-45e8-bbdb-5b7b03ec71ea','f3d4bdd8-9ba0-400b-9cfc-e4a8097707fc'];
 assert.deepEqual(ids.filter(isStagePerformanceProduct),[ids[0],ids[2],ids[4]]);
});
