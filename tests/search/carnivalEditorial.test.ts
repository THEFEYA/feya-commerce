import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {CARNIVAL_ART,CARNIVAL_PRESETS,CARNIVAL_FAQ} from '../../lib/carnivalEditorial.ts';
import {CARNIVAL_PATH,CARNIVAL_COLOR_LOOK,CARNIVAL_FRINGE_LOOK,CARNIVAL_GOLD_LOOK,CARNIVAL_PRODUCTS as p,carnivalPreviewProductIds} from '../../lib/carnivalLook.ts';
import {defaultShopFilters,filterShopProducts,parseShopNavigation,catalogPageHref} from '../../lib/shopCatalogNavigation.ts';
import type {StorefrontProduct} from '../../lib/types.ts';

test('Carnival retains released members in order and applies only the eleven inclusions and three exclusions',()=>{
  const base=['retained',p.goldSilverCouple,p.matchingCouple,p.purpleSkirt,p.goldFringe];
  const additions=[p.goldTopSkirt,p.redStageWomen,p.redStudded,p.pinkDrag,p.holographicTopSkirt,p.goldRobot,p.mirrorBunny,p.desertGoddess,p.goldRaveSkirt,p.holographicFestival,p.redSpine];
  const expected=['retained',p.goldFringe,...additions];
  assert.deepEqual(carnivalPreviewProductIds(base),expected);
  assert.deepEqual(carnivalPreviewProductIds(expected),expected);
  assert.equal(base.length,5);
});

test('Carnival saved looks intersect the catalog filters, use photo colors and cannot open on another collection',()=>{
  const product=(id:string,colors:string[])=>({canonical_product_id:id,photo_color_filter_values:colors,color_filter_values:['Gold','Pink'],facets:{subtypes:['Skirt']}} as unknown as StorefrontProduct);
  const items=[
    product(p.goldGoddess,['Gold']),product(p.whiteHolographic,['White','Holographic']),
    product(p.redHeadpiece,['Red']),product(p.pinkDrag,['Pink']),product(p.goldRobot,['Gold','Silver','Black']),
    product(p.holographicFestival,['Holographic']),product('green',['Black','Green']),product('blue',['Blue']),
    product('plain-silver',['Silver']),product('red-and-gold',['Red','Gold']),
  ];
  const ids=(look:typeof CARNIVAL_FRINGE_LOOK|typeof CARNIVAL_COLOR_LOOK|typeof CARNIVAL_GOLD_LOOK,color:string[]=[])=>filterShopProducts(items,{...defaultShopFilters(),look,color}).map(item=>item.canonical_product_id);
  assert.deepEqual(ids(CARNIVAL_COLOR_LOOK),[p.whiteHolographic,p.redHeadpiece,p.pinkDrag,p.holographicFestival,'green','blue','red-and-gold']);
  assert.deepEqual(ids(CARNIVAL_GOLD_LOOK),[p.goldGoddess,p.goldRobot]);
  assert.deepEqual(ids(CARNIVAL_FRINGE_LOOK),[p.goldGoddess,p.whiteHolographic,p.redHeadpiece]);
  assert.deepEqual(ids(CARNIVAL_FRINGE_LOOK,['Gold']),[p.goldGoddess]);
  for(const look of [CARNIVAL_FRINGE_LOOK,CARNIVAL_COLOR_LOOK,CARNIVAL_GOLD_LOOK] as const){
    const navigation=parseShopNavigation({look},{collectionPath:CARNIVAL_PATH});
    assert.ok(navigation);
    assert.equal(catalogPageHref(1,navigation.filters,CARNIVAL_PATH),CARNIVAL_PATH+'?look='+look);
    assert.equal(parseShopNavigation({look},{collectionPath:'/collections/festival-skirts'}),null);
    assert.equal(parseShopNavigation({look}),null);
    assert.throws(()=>catalogPageHref(1,navigation.filters,'/collections/costume-masks'));
  }
  assert.equal(parseShopNavigation({look:'unlisted'},{collectionPath:CARNIVAL_PATH}),null);
});

test('Carnival shows four looks with two exact owner recommendations each and keeps the original headpiece cover',()=>{
  const [head,gold,fringe,colors]=Object.values(CARNIVAL_ART.looks!);
  assert.equal(head.image,undefined);
  assert.equal(head.hover?.productId,p.redHeadpiece);
  assert.ok((head.hover?.zoom??0)>1);
  assert.equal(head.lowerImage?.productId,p.redHeadpiece);
  assert.equal(head.lowerImage?.which,'primary');
  const original='/editorial/carnival-looks/gold-carnival-original.webp';
  assert.equal(gold.image?.src,original);
  assert.equal(gold.lowerImage?.src,original);
  assert.equal(gold.hover?.productId,p.showgirl);
  assert.equal(gold.hover?.which,'secondary');
  assert.equal(createHash('sha256').update(readFileSync('public'+original)).digest('hex'),'d55de90ece56878715470daadea2746949d814008e8f732542c310d6020bf4c9');
  assert.equal(fringe.image,undefined);
  assert.equal(colors.image?.productId,p.wings);
  assert.equal(colors.lowerImage?.productId,p.wings);
  assert.deepEqual(Object.values(CARNIVAL_ART.looks!).map(x=>x.featuredProductIds),[
    [p.goldBurlesque,p.redHeadpiece],[p.goldGoddess,p.goldBurlesque],
    [p.prideFeathers,p.goldGoddess],[p.goldRobot,p.pinkDrag],
  ]);
  assert.ok(Object.values(CARNIVAL_ART.looks!).every(x=>(x.lowerPortraitOffsetX??x.lowerImage?.shiftX??0)<0));
  assert.deepEqual(CARNIVAL_ART.hiddenLooks,['edit-matching-looks-for-couples']);
  assert.deepEqual(Object.values(CARNIVAL_PRESETS),[{piece:['Headpiece','Crown']},{look:CARNIVAL_GOLD_LOOK},{look:CARNIVAL_FRINGE_LOOK},{look:CARNIVAL_COLOR_LOOK}]);
  assert.equal(new Set(CARNIVAL_FAQ.map(item=>item.q)).size,4);
});
