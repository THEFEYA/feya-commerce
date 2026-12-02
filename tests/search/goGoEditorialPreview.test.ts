import test from 'node:test';
import assert from 'node:assert/strict';
import type {StorefrontProduct} from '../../lib/types.ts';
import {buildGoGoEditorialPreview,goGoPreviewProducts,GO_GO_PREVIEW_PATH} from '../../lib/goGoEditorialPreview.ts';
import {parseShopNavigation,filterShopProducts,defaultShopFilters} from '../../lib/shopCatalogNavigation.ts';
const p=(id:string,facets:Partial<NonNullable<StorefrontProduct['facets']>>,go=true)=>({canonical_product_id:id,primary_image_url:'https://example.com/'+id+'.jpg',secondary_image_url:'https://example.com/'+id+'-2.jpg',facets:{subtypes:[],styles:[],audience:[],dance:go?['Go-Go Dancer']:[],...facets}} as unknown as StorefrontProduct);
test('go-go preview uses a locked base, truthful presets, and no fabricated outside products',()=>{
 const all=[...Array.from({length:3},(_,i)=>p('b'+i,{subtypes:['Bodysuit']})),...Array.from({length:3},(_,i)=>p('s'+i,{subtypes:['Skirt']})),...Array.from({length:3},(_,i)=>p('f'+i,{styles:['Futuristic']})),...Array.from({length:3},(_,i)=>p('m'+i,{audience:['Men']})),p('outside',{subtypes:['Bodysuit'],audience:['Men']},false)];
 const base=goGoPreviewProducts(all);assert.equal(base.length,12);assert.equal(filterShopProducts(base,defaultShopFilters()).length,12);
 const model=buildGoGoEditorialPreview(all);assert.ok(model);assert.equal(model.heroTiles.length,4);assert.equal(model.looks.length,4);
 assert.deepEqual(model.looks.map(l=>l.filterLabels),[['Go-Go Dancer','Bodysuit'],['Go-Go Dancer','Skirt'],['Go-Go Dancer','Futuristic'],['Go-Go Dancer','Men']]);
 for(const [i,l] of model.looks.entries()){assert.ok(l.href);const url=new URL(l.href,'https://thefeya.invalid');assert.equal(url.pathname,GO_GO_PREVIEW_PATH);assert.equal(url.hash,'#catalog');const n=parseShopNavigation(Object.fromEntries(url.searchParams));assert.ok(n);const matches=filterShopProducts(base,n.filters);assert.equal(l.matchCount,matches.length);assert.equal(l.shown.length,2);assert.ok(l.shown.every(x=>matches.includes(x)));assert.equal(model.heroTiles[i].href,l.href);}
 assert.equal(buildGoGoEditorialPreview(all.filter(x=>x.canonical_product_id!=='m0')),null,'do not render a thin preset as a promoted tile');
});
