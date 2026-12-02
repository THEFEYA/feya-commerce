import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionUsesEditorialCanon,buildCollectionEditorialCanon} from '../../lib/collectionEditorialCanon.ts';
import type {CollectionEditTile} from '../../lib/collectionEditTiles.ts';
import type {StorefrontProduct} from '../../lib/types.ts';
import {parseShopNavigation,filterShopProducts,defaultShopFilters} from '../../lib/shopCatalogNavigation.ts';

test('editorial canon is explicit and derives matching preset labels and product cards from the collection',()=>{
  const mk=(id:string,color:string,persona:string,audience:string,style:string)=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',secondary_image_url:'https://example.com/'+id+'-2.jpg',photo_color_filter_values:[color],color_filter_values:[color],facets:{personas:[persona],audience:[audience],styles:[style],effects:['Mirror'],subtypes:['Shoulder'],events:['Cosplay']}} as unknown as StorefrontProduct);
  const products=[mk('s1','Silver','Warrior','Women','Cyberpunk'),mk('s2','Silver','Robot','Women','Cyberpunk'),mk('r2','Gold','Robot','Women','Futuristic'),mk('h1','Holographic','Alien','Women','Fantasy'),mk('h2','Holographic','Alien','Women','Fantasy'),mk('m1','Gold','Warrior','Men','Cyberpunk'),mk('m2','Silver','Robot','Men','Cyberpunk'),mk('m3','Silver','Warrior','Men','Futuristic'),mk('w3','Silver','Warrior','Women','Futuristic'),mk('p1','Black','Warrior','Women','Post-Apocalyptic'),mk('p2','Gold','Warrior','Women','Post-Apocalyptic')];
  const headings=['Silver and chrome cyber armor','Robot and cyborg costumes','Holographic and winged cyber looks','Men’s cyberpunk armor','Black and gold post-apocalyptic sets'];
  const ids=[['s1','s2'],['s2','r2'],['h1','h2'],['m1','m2'],['p1','p2']];
  const entries=headings.map((heading,i)=>({id:'edit-'+i,heading,body:'approved copy',picks:ids[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
  assert.equal(collectionUsesEditorialCanon('shoulder-armor'),false,'approved original remains separate');
  assert.equal(collectionUsesEditorialCanon('cyberpunk-outfits'),true);
  assert.equal(buildCollectionEditorialCanon('unknown',entries,products,'/collections/unknown',new Map()),null);
  const model=buildCollectionEditorialCanon('cyberpunk-outfits',entries,products,'/collections/cyberpunk-outfits',new Map());
  assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,5);
  for(const [i,l] of model.looks.entries()){
    assert.ok(l.href);const url=new URL(l.href,'https://thefeya.invalid');
    assert.equal(url.pathname,'/collections/cyberpunk-outfits');assert.equal(url.hash,'#catalog');
    const nav=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(nav);
    const matches=filterShopProducts(products,nav.filters);
    assert.equal(l.matchCount,matches.length);assert.equal(l.shown.length,2);
    assert.ok(l.shown.every(p=>matches.includes(p)));assert.ok(l.filterLabels.length);
    if(i<4)assert.equal(model.heroTiles[i].href,l.href);
  }
  assert.deepEqual(model.looks[0].filterLabels,['Silver','Cyberpunk','Women']);
  assert.deepEqual(model.looks[1].filterLabels,['Robot']);
  assert.deepEqual(model.looks[2].filterLabels,['Available: Holographic']);
  assert.deepEqual(model.looks[3].filterLabels,['Cyberpunk','Men']);
  assert.deepEqual(model.looks[4].filterLabels,['Post-Apocalyptic']);
  assert.equal(model.looks[0].matchCount,2);
  assert.equal(model.looks[3].matchCount,2);
  assert.equal(model.looks[1].matchCount,3,'robot includes both audiences');
  assert.match(model.looks[0].entry.heading,/Women/);
  assert.equal(model.looks[0].entry.id,entries[0].id,'existing anchor remains stable');
  assert.equal(model.looks[4].entry.heading,'Post-apocalyptic glam outfits');
  assert.doesNotMatch(model.looks[4].entry.body,/black|gold/i);
  assert.equal(entries[4].heading,'Black and gold post-apocalyptic sets','governed source unchanged');
  assert.equal(model.heroPhoto.src,'/editorial/cyberpunk-looks/cyberpunk-hero-approved.webp');
  assert.equal(model.heroPhoto.theme,'neon-blue');
  assert.ok(!model.chips.some(chip=>['Mirror','Couples'].includes(chip.label)));
  const navSilver=()=>({...defaultShopFilters(),color:['Silver']});
  const noWomenCyberpunk=products.filter(p=>!['s1','s2'].includes(p.canonical_product_id));
  const strict=buildCollectionEditorialCanon('cyberpunk-outfits',entries,noWomenCyberpunk,'/collections/cyberpunk-outfits',new Map([['edit-0',{filters:navSilver()}]]));
  if(strict)assert.equal(strict.looks[0].href,null,'never silently broaden owner-approved filter');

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


test('festival editorial canon uses verified facets and preserves the governed module anchors',()=>{
  const p=(id:string,color:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>)=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',photo_color_filter_values:[color],color_filter_values:[color],facets:{subtypes:[],personas:[],events:[],audience:[],...facets}} as unknown as StorefrontProduct);
  const products=[p('gold','Gold',{subtypes:['Skirt']}),p('silver','Silver',{subtypes:['Skirt']}),p('gold-no-skirt','Gold',{}),p('h1','Holographic',{}),p('h2','Holographic',{}),p('w1','Black',{personas:['Warrior'],events:['Burning Man']}),p('w2','Black',{personas:['Warrior'],events:['Burning Man']}),p('w3','Black',{personas:['Warrior']}),p('c1','White',{audience:['Couples']}),p('c2','White',{audience:['Couples']})];
  const headings=['Gold and silver festival sets','Holographic and fringe looks','Warrior armor for desert festivals','Matching looks and accessories'];
  const picks=[['gold','silver'],['h1','h2'],['w1','w2'],['c1','c2']];
  const entries=headings.map((heading,i)=>({id:'edit-festival-'+i,heading,body:'approved copy',picks:picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
  const model=buildCollectionEditorialCanon('festival-outfits',entries,products,'/collections/festival-outfits',new Map());
  assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
  assert.deepEqual(model.looks.map(l=>l.filterLabels),[['Skirt','Gold','Silver'],['Available: Holographic'],['Warrior','Burning Man'],['Couples']]);
  for(const [i,l] of model.looks.entries()){
    assert.ok(l.href);assert.equal(l.entry.id,entries[i].id);assert.equal(model.heroTiles[i].href,l.href);
    const url=new URL(l.href,'https://thefeya.invalid');assert.equal(url.pathname,'/collections/festival-outfits');assert.equal(url.hash,'#catalog');
    const nav=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(nav);
    assert.equal(filterShopProducts(products,nav.filters).length,2);assert.equal(l.shown.length,2);
    assert.ok(l.shown.every(product=>filterShopProducts(products,nav.filters).includes(product)));
  }
  assert.equal(model.heroPhoto.theme,undefined);
  assert.equal(entries[3].heading,'Matching looks and accessories');
});


test('bodysuit editorial canon keeps all presets inside the collection and uses available holographic color',()=>{
  const p=(id:string,color:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>,available:string[]=[color])=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',photo_color_filter_values:[color],color_filter_values:available,facets:{subtypes:['Bodysuit'],personas:[],styles:[],dance:[],...facets}} as unknown as StorefrontProduct);
  const products=[p('w1','Gold',{personas:['Warrior']}),p('w2','Silver',{personas:['Warrior']}),p('h1','Black',{},['Holographic']),p('h2','White',{},['Holographic']),p('f1','Gold',{styles:['Fantasy']}),p('f2','Red',{styles:['Fantasy']}),p('d1','Black',{dance:['Go-Go Dancer']}),p('d2','Red',{dance:['Go-Go Dancer']})];
  const headings=['Metallic and armor bodysuits','Holographic bodysuits','Fantasy bodysuits with horns, wings and tails','Bodysuits for dance and go-go'];
  const picks=[['w1','w2'],['h1','h2'],['f1','f2'],['d1','d2']];
  const entries=headings.map((heading,i)=>({id:'edit-body-'+i,heading,body:'approved copy',picks:picks[i].map(productId=>({productId,label:productId,slug:productId,imageUrl:null,imageAlt:productId})),imageUrl:null,imageAlt:heading,objectPosition:'50% 25%'} as CollectionEditTile));
  const model=buildCollectionEditorialCanon('bodysuits',entries,products,'/collections/bodysuits',new Map());
  assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
  assert.deepEqual(model.looks.map(l=>l.filterLabels),[['Warrior'],['Available: Holographic'],['Fantasy'],['Go-Go Dancer']]);
  for(const [i,l] of model.looks.entries()){
    assert.ok(l.href);assert.equal(l.entry.id,entries[i].id);assert.equal(model.heroTiles[i].href,l.href);
    const url=new URL(l.href,'https://thefeya.invalid');assert.equal(url.pathname,'/collections/bodysuits');assert.equal(url.hash,'#catalog');
    const nav=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(nav);
    assert.equal(filterShopProducts(products,nav.filters).length,2);assert.equal(l.shown.length,2);
    assert.ok(l.shown.every(product=>filterShopProducts(products,nav.filters).includes(product)));
  }
  assert.match(model.looks[1].href||'',/color_mode=available/);
  assert.equal(model.heroPhoto.theme,undefined);assert.equal(entries[0].heading,'Metallic and armor bodysuits');
});
