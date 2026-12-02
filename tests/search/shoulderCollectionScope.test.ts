import test from 'node:test';
import assert from 'node:assert/strict';
import type {StorefrontProduct} from '../../lib/types.ts';
import {defaultShopFilters,filterShopProducts,catalogPageHref} from '../../lib/shopCatalogNavigation.ts';
import {shoulderCollectionProducts,shoulderPresetLabels,clarifyShoulderFaq} from '../../lib/shoulderCollectionScope.ts';

const product=(id:string,subtypes:string[],color:string,style:string,persona:string,audience:string)=>({
  canonical_product_id:id,facets:{subtypes,styles:[style],personas:[persona],audience:[audience]},photo_color_filter_values:[color],
} as unknown as StorefrontProduct);
const all=[
  product('gold-shoulder',['Shoulder'],'Gold','Glam','Warrior','Men'),
  product('silver-full',['Shoulder','Full Look'],'Silver','Futuristic','Robot','Women'),
  product('silver-no-shoulder',['Full Look'],'Silver','Futuristic','Warrior','Men'),
  product('gold-no-shoulder',['Belt'],'Gold','Glam','Warrior','Men'),
];

test('Shoulder scope survives every quick filter, full looks and clear all',()=>{
  const scoped=shoulderCollectionProducts(all);
  assert.deepEqual(scoped.map(p=>p.canonical_product_id),['gold-shoulder','silver-full']);
  const filters=defaultShopFilters();
  for(const selection of [{color:['Gold']},{color:['Silver']},{style:['Glam']},{style:['Futuristic']},{persona:['Warrior']},{piece:['Full Look']},{piece:['Shoulder','Full Look']},{audience:['Men']},{}]){
    const results=filterShopProducts(scoped,{...filters,...selection});
    assert.ok(results.length>0);
    assert.ok(results.every(p=>p.facets?.subtypes?.includes('Shoulder')));
    assert.ok(catalogPageHref(1,{...filters,...selection},'/collections/shoulder-armor').startsWith('/collections/shoulder-armor'));
  }
  assert.deepEqual(filterShopProducts(scoped,{...filters,piece:['Full Look']}).map(p=>p.canonical_product_id),['silver-full']);
  assert.equal(filterShopProducts(scoped,filters).length,2);
  assert.equal(all.length,4);
});
test('preset labels reflect actual selections plus invariant scope',()=>{
  assert.deepEqual(shoulderPresetLabels({...defaultShopFilters(),piece:['Shoulder'],audience:['Men']}),['Shoulder','Men']);
  assert.deepEqual(shoulderPresetLabels({...defaultShopFilters(),piece:['Shoulder'],color:['Gold'],persona:['Warrior']}),['Shoulder','Gold','Warrior']);
  assert.deepEqual(shoulderPresetLabels({...defaultShopFilters(),piece:['Shoulder'],color:['Silver'],style:['Futuristic']}),['Shoulder','Silver','Futuristic']);
  assert.deepEqual(shoulderPresetLabels({...defaultShopFilters(),piece:['Full Look']}),['Shoulder','Full Look']);
});
test('scope clarification only affects the requested FAQ',()=>{
  const faq=[{q:'Can I buy just the shoulders?',a:'Yes, when offered.'},{q:'Is this protective?',a:'No.'}];
  const result=clarifyShoulderFaq(faq);
  assert.match(result[0].a,/complete outfits featuring shoulder armor/);
  assert.match(result[0].a,/Yes, when offered/);
  assert.deepEqual(result[1],faq[1]);
  assert.equal(faq[0].a,'Yes, when offered.');
});
