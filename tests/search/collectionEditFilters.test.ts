import assert from 'node:assert/strict';
import test from 'node:test';
import {collectionEditFilter,collectionEditFilters,editTokens} from '../../lib/collectionEditFilters.ts';
import {catalogPageHref} from '../../lib/shopCatalogNavigation.ts';

const facets=(extra:Record<string,string[]>={})=>({parts:[],subtypes:[],events:['Rave'],performance:[],dance:[],styles:[],personas:[],audience:['Women'],materials:[],effects:[],colors:[],mappingVersion:'t',...extra});
function product(id:string,photo:string[],extra:Record<string,string[]>={}){
  return {canonical_product_id:id,product_slug:id,photo_color_filter_values:photo,color_filter_values:photo,facets:facets(extra)} as any;
}
const rave=[
  product('h1',['Holographic']),product('h2',['Holographic']),product('h3',['Holographic']),product('h4',['Holographic']),
  product('s1',['Silver'],{effects:['Metallic']}),product('s2',['Silver'],{effects:['Metallic']}),product('s3',['Silver'],{effects:['Metallic']}),
  product('m1',['Gold'],{audience:['Men']}),product('m2',['Black'],{audience:['Men']}),product('m3',['Gold'],{audience:['Men']}),
];

test('heading words map to the sidebar filter that holds the look',()=>{
  const holo=collectionEditFilter('Holographic rave wear',['h1','h2','h3'],rave,'Rave Outfits');
  assert.equal(holo?.key,'color');
  assert.deepEqual(holo?.values,['Holographic']);
  assert.equal(holo?.matched,3);
  assert.equal(catalogPageHref(1,holo!.filters,'/collections/rave-outfits'),'/collections/rave-outfits?color=Holographic');
  const metal=collectionEditFilter('Metallic, chrome and silver rave sets',['s1','s2','s3'],rave,'Rave Outfits');
  assert.ok(metal&&['effect','color'].includes(metal.key));
  const men=collectionEditFilter('Men’s desert armor',['m1','m2','m3'],rave,'Burning Man Outfits');
  assert.equal(men?.key,'audience');
  assert.deepEqual(men?.values,['Men']);
});

test('no filter when the term defines the collection, does not narrow, or misses the picks',()=>{
  assert.equal(collectionEditFilter('Outfits for New Year’s Eve and indoor winter raves',['h1','s1','m1'],rave,'Rave Outfits'),null);
  assert.equal(collectionEditFilter('Fringe and feathers that move',['h1','h2'],rave,'Carnival Costumes'),null);
  assert.equal(collectionEditFilter('Holographic rave wear',['s1','s2','s3'],rave,'Rave Outfits'),null);
  assert.equal(collectionEditFilter('Holographic rave wear',['h1'],rave.slice(0,3),'Rave Outfits'),null);
});

test('heading tokens are singular and apostrophe-safe',()=>{
  assert.deepEqual([...editTokens('Men’s harnesses for guys')],['men','harness','for']);
  assert.ok(editTokens('Horned headdresses').has('horn'));
  assert.ok(editTokens('Horned headdresses').has('headpiece'));
});

test('two looks never share one filter: the second takes its next option or its anchor',()=>{
  const masks=[
    product('b1',['Silver'],{personas:['Bunny'],effects:['Mirror']}),product('b2',['Silver'],{personas:['Bunny'],effects:['Mirror']}),product('b3',['Gold'],{personas:['Bunny']}),
    product('b4',['Gold'],{personas:['Bunny']}),product('w1',['Gold'],{personas:['Warrior']}),product('w2',['Black'],{personas:['Warrior']}),
    product('w3',['Black'],{personas:['Warrior']}),product('f1',['Silver'],{styles:['Futuristic'],effects:['Mirror']}),
  ];
  const href=(filters:any)=>catalogPageHref(1,filters,'/collections/costume-masks');
  const out=collectionEditFilters([
    {id:'a',heading:'Mirror bunny masks',pickIds:['b1','b2']},
    {id:'b',heading:'Gold cat and bunny masks',pickIds:['b3','b4']},
  ],masks,'Costume Masks',href);
  const a=out.get('a'),b=out.get('b');
  assert.ok(a&&b);
  assert.notEqual(href(a!.filters),href(b!.filters));
});
