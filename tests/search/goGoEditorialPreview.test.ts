import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {StorefrontProduct} from '../../lib/types.ts';
import {buildGoGoEditorialPreview,goGoPreviewProducts,GO_GO_PREVIEW_PATH,GO_GO_APPROVED_HERO,GO_GO_APPROVED_RED,GO_GO_HERO_PRODUCT} from '../../lib/goGoEditorialPreview.ts';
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

test('owner corrections keep hero tile, large portrait and product card sources independent',()=>{
 const oldBody='ffa74da5-c2e1-4c3a-b460-50d1aae09f56',newBody='df030151-5853-46c1-be89-06f059224a44',redBody='09f51ad4-6b90-4311-aa5a-54f91cf4b7bf',silver='e46d7064-6d80-42db-b321-beb8bbdccc69',oldSkirt='dcd0d24a-473b-4592-b56f-466fda984b1e',goldHarness='40384eea-fd82-40f4-98e7-804383c42796',cosmic='1ff57e72-8360-4f9c-8e9c-768b66fe29e5',redShow='e7238b1d-565c-4c4d-a7ae-a4402de80720',otherFuturistic='12111ddc-2364-4861-bd93-4bbc27ae4b28';
 const all=[p(oldBody,{subtypes:['Bodysuit']}),p(newBody,{subtypes:['Bodysuit']}),p(redBody,{subtypes:['Bodysuit'],styles:['Futuristic']}),p(silver,{subtypes:['Skirt']}),p(oldSkirt,{subtypes:['Skirt']}),p(goldHarness,{subtypes:['Skirt']}),p(cosmic,{styles:['Futuristic']}),p(redShow,{styles:['Futuristic']}),p(otherFuturistic,{subtypes:['Skirt'],styles:['Futuristic']}),...Array.from({length:3},(_,i)=>p('m'+i,{audience:['Men']}))];
 const model=buildGoGoEditorialPreview(all);assert.ok(model);
 const [body,skirt,future]=model.looks;
 assert.deepEqual(model.looks.map(look=>look.lowerPortraitOffsetX),[undefined,-15,-17,-12]);
 assert.equal(GO_GO_HERO_PRODUCT,otherFuturistic);
 assert.equal(model.heroPhoto.src,'https://example.com/'+otherFuturistic+'.jpg');
 assert.equal(model.heroTiles[0].photo.src,'https://example.com/'+redBody+'.jpg');
 assert.equal(model.heroTiles[0].photo.hover,'https://example.com/'+redBody+'-2.jpg');
 assert.equal(body.photo?.src,'https://example.com/'+oldBody+'.jpg');
 assert.deepEqual(body.shown.map(x=>x.canonical_product_id),[newBody,redBody]);
 assert.deepEqual(skirt.shown.map(x=>x.canonical_product_id),[otherFuturistic,silver]);
 assert.equal(skirt.photo?.src,'https://example.com/'+goldHarness+'.jpg');
 assert.equal(skirt.heroPhoto?.src,'https://example.com/'+oldSkirt+'.jpg');
 assert.equal(future.heroPhoto?.src,'https://example.com/'+cosmic+'.jpg');
 assert.equal(future.heroPhoto?.hover,'https://example.com/'+cosmic+'-2.jpg');
 assert.equal(future.photo?.src,GO_GO_APPROVED_RED);
 assert.equal(future.photo?.position,'58% 10%');
 assert.equal(body.photo?.position,'68% 15%');
 assert.equal(skirt.photo?.position,'58% 20%');
 assert.deepEqual(future.shown.map(x=>x.canonical_product_id),[redShow,otherFuturistic]);
 assert.equal(body.shown[0].secondary_image_url,'https://example.com/'+newBody+'-2.jpg');
 assert.equal(skirt.shown[1].secondary_image_url,'https://example.com/'+silver+'-2.jpg');
 assert.equal(future.shown[0].secondary_image_url,'https://example.com/'+redShow+'-2.jpg');
});

test('Go-Go superseded V2 master stays archived and header clearance stays explicit',()=>{
 assert.equal(GO_GO_APPROVED_HERO,'/editorial/go-go-looks/go-go-hero-gold-black-natural-v2.webp');
 const asset=readFileSync(new URL('../../public'+GO_GO_APPROVED_HERO,import.meta.url));
 assert.equal(createHash('sha256').update(asset).digest('hex'),'a03d0e83fb51d3363e7d62af25361165f3d080e3a79dfe71f11ba25c62e601a0');
 assert.equal(asset.toString('ascii',0,4),'RIFF');
 assert.equal(asset.toString('ascii',8,12),'WEBP');
 assert.equal(asset.toString('ascii',12,16),'VP8X');
 assert.equal(asset[20]&0x10,0x10,'transparent alpha channel');
 const page=readFileSync(new URL('../../app/collections/go-go-dancer-outfits/page.tsx',import.meta.url),'utf8');
 assert.ok(page.includes('style={{paddingTop:76,paddingBottom:12}}'),'match the approved compact collection breadcrumb clearance');
});
