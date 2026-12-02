import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionUsesEditorialCanon,buildCollectionEditorialCanon} from '../../lib/collectionEditorialCanon.ts';
import type {CollectionEditTile} from '../../lib/collectionEditTiles.ts';
import type {StorefrontProduct} from '../../lib/types.ts';
import {parseShopNavigation,filterShopProducts} from '../../lib/shopCatalogNavigation.ts';

test('editorial canon is explicit and derives matching preset labels and product cards from the collection',()=>{
  const mk=(id:string,color:string,persona:string,audience:string,style:string)=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',secondary_image_url:'https://example.com/'+id+'-2.jpg',photo_color_filter_values:[color],facets:{personas:[persona],audience:[audience],styles:[style],effects:['Mirror'],subtypes:['Shoulder'],events:['Cosplay']}} as unknown as StorefrontProduct);
  const products=[mk('s1','Silver','Warrior','Women','Futuristic'),mk('s2','Silver','Robot','Women','Futuristic'),mk('r2','Gold','Robot','Women','Futuristic'),mk('h1','Holographic','Alien','Women','Fantasy'),mk('h2','Holographic','Alien','Women','Fantasy'),mk('m1','Gold','Warrior','Men','Futuristic'),mk('m2','Silver','Warrior','Men','Futuristic'),mk('p1','Black','Warrior','Women','Post-Apocalyptic'),mk('p2','Gold','Warrior','Women','Post-Apocalyptic')];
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
  assert.deepEqual(model.looks[0].filterLabels,['Silver']);
  assert.deepEqual(model.looks[1].filterLabels,['Robot']);
  assert.deepEqual(model.looks[2].filterLabels,['Holographic']);
  assert.deepEqual(model.looks[3].filterLabels,['Men']);
});
