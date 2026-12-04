import test from 'node:test';
import assert from 'node:assert/strict';
import pack from '../../docs/search/costume-masks-content-20261201.json' with {type:'json'};
import {COLLECTION_EDITORIAL_ART} from '../../config/collectionEditorialArt.ts';
import {COLLECTION_LOOK_PRESETS} from '../../config/collectionLookPresets.ts';
import {ANIMAL_MASK_LOOK,COSTUME_MASKS_PATH,MASK_PRODUCTS as p,WARRIOR_MASK_LOOK,costumeMaskStyles} from '../../lib/costumeMasksLook.ts';
import {catalogPageHref,defaultShopFilters,filterShopProducts,parseShopNavigation} from '../../lib/shopCatalogNavigation.ts';
import type {StorefrontProduct} from '../../lib/types.ts';

const animalModule = 'edit-gold-cat-and-bunny-masks';
const warriorModule = 'edit-warrior-masks-for-desert-festivals';
const art = COLLECTION_EDITORIAL_ART['costume-masks'];
const pickIds = (modules: typeof pack.modules) => modules.flatMap(module => module.picks.map(pick => pick.product_id));
const card = (id: string, styles: string[] = []) => ({
  canonical_product_id:id,facets:{styles,effects:['Mirror']},
} as StorefrontProduct);

test('both mask links cover the two complete groups and stay on Costume Masks', () => {
  const animals = pickIds(pack.modules.slice(0,2));
  const warriors = pickIds(pack.modules.slice(2));
  const products = [...animals,...warriors,'outside'].map(id => card(id));
  assert.equal(new Set([...animals,...warriors]).size,11);
  for (const [module,look,expected] of [
    [animalModule,ANIMAL_MASK_LOOK,animals],
    [warriorModule,WARRIOR_MASK_LOOK,warriors],
  ] as const) {
    assert.deepEqual(COLLECTION_LOOK_PRESETS['costume-masks'][module],{look});
    const navigation = parseShopNavigation({look},{collectionPath:COSTUME_MASKS_PATH});
    assert.ok(navigation);
    assert.equal(catalogPageHref(1,navigation.filters,COSTUME_MASKS_PATH),COSTUME_MASKS_PATH+'?look='+look);
    assert.deepEqual(filterShopProducts(products,navigation.filters).map(item=>item.canonical_product_id),expected);
    assert.equal(parseShopNavigation({look},{collectionPath:'/collections/costume-headpieces'}),null);
    assert.equal(parseShopNavigation({look}),null);
  }
});

test('the white festival outfit leaves Glam only on Masks and keeps its other filters', () => {
  const white = card(p.whiteFestival,['Glam','Futuristic']);
  const skirt = card(p.silverSkirtSet,['Glam','Futuristic','Burlesque']);
  const scoped = [white,skirt].map(costumeMaskStyles);
  const filter = (style: string[], effect: string[] = []) => filterShopProducts(scoped,{...defaultShopFilters(),style,effect});
  assert.deepEqual(filter(['Glam']),[skirt]);
  assert.deepEqual(filter(['Futuristic']),scoped);
  assert.deepEqual(filter([],['Mirror']),scoped);
  assert.deepEqual(white.facets?.styles,['Glam','Futuristic']);
  assert.equal(scoped[1],skirt);
});

test('mask covers, upper hover pair and ordered lower warrior cards are independent', () => {
  const animal = art.looks![animalModule];
  const warrior = art.looks![warriorModule];
  assert.equal(art.portrait?.productId,p.bunnyPortrait);
  assert.deepEqual(art.hiddenLooks,['edit-mirror-bunny-masks','edit-futuristic-masks-for-carnival-and-parties']);
  assert.equal(animal.lowerImage?.productId,p.goldCat);
  assert.deepEqual([warrior.image?.productId,warrior.hover?.productId],[p.whiteWarrior,p.blackWarrior]);
  assert.equal(warrior.lowerImage?.productId,p.whiteWarrior);
  assert.ok((warrior.lowerPortraitOffsetX??0)<0);
  assert.deepEqual(warrior.featuredProductIds,[p.blackWarrior,p.goldGoggles]);
});
