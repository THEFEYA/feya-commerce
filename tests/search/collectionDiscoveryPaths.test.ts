import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COLLECTION_DISCOVERY_PATHS as P} from '../../config/collectionDiscoveryPaths.ts';
import {STOREFRONT_NAVIGATION_PANELS,enabledNavigationGroups} from '../../config/storefrontNavigation.ts';
import {HOME_PRESENTATION} from '../../config/homePresentation.ts';
import {OWNER_EVENTS_HUB_TILES,OWNER_STYLE_HUB_TILES} from '../../config/ownerDiscoveryTilesV8.ts';
import {COLLECTION_DIRECTORY_GROUPS,EVENTS_PERFORMANCE_HUB_TILES,STYLE_HUB_TILES} from '../../config/discoveryHubs.ts';
import {SEARCH_OWNER_ROUTES} from '../../config/searchOwnerRoutes.ts';

test('approved collection paths are consistent across header, Home and both hub presentations',()=>{
 const nav=Object.values(STOREFRONT_NAVIGATION_PANELS).flatMap(panel=>panel.groups).flatMap(group=>group.items);
 const leaf=(code:string)=>nav.find(item=>item.code===code);
 assert.deepEqual([leaf('showgirl')?.href,leaf('showgirl')?.role],[P.showgirl,'owner']);
 assert.deepEqual([leaf('go_go_dancer')?.href,leaf('go_go_dancer')?.role],[P.goGo,'support']);
 assert.deepEqual([leaf('cyberpunk')?.href,leaf('cyberpunk')?.role],[P.cyberpunk,'owner']);
 assert.equal(leaf('stage_fashion')?.href,'/collections/performance-costumes');
 const stage=HOME_PRESENTATION.eventTiles.find(t=>t.code==='stage');
 assert.ok(stage&&'shortcuts' in stage);
 assert.equal(stage.shortcuts.find(t=>t.label==='Showgirl')?.href,P.showgirl);
 assert.equal(stage.shortcuts.find(t=>t.label==='Go-Go Dancer')?.href,P.goGo);
 assert.equal(HOME_PRESENTATION.findTiles.find(t=>t.code==='showgirl')?.href,P.showgirl);
 assert.equal(HOME_PRESENTATION.findTiles.find(t=>t.code==='cyberpunk')?.href,P.cyberpunk);
 for(const tiles of [OWNER_EVENTS_HUB_TILES,EVENTS_PERFORMANCE_HUB_TILES]){
   assert.ok(tiles.some(t=>t.href===P.showgirl&&t.role==='owner'));
   assert.ok(tiles.some(t=>t.href===P.goGo&&t.role==='support'));
 }
 for(const tiles of [OWNER_STYLE_HUB_TILES,STYLE_HUB_TILES]){
   assert.equal(tiles.find(t=>t.label==='Cyberpunk')?.href,P.cyberpunk);
 }
 const shop=enabledNavigationGroups('shop');
 assert.ok(shop.find(g=>g.code==='shop_all')?.items.some(t=>t.href==='/collections'));
 for (const code of ['tops_bras','skirts','harnesses','rave']) assert.equal(leaf(code)?.children,undefined);
 // The broad product and role facets remain available rather than silently narrowing catalog browsing.
 for(const [code,href] of [['tops_bras','/shop?piece=Tops%20%26%20Bras'],['skirts','/shop?piece=Skirt'],['drag_queen','/shop?performance=Drag%20Queen'],['pole_dancer','/shop?dance=Pole%20Dancer'],['robot','/shop?persona=Robot'],['warrior','/shop?persona=Warrior']]){
   assert.equal(leaf(code)?.href,href,code);
 }
});

test('directory covers the sixteen active SEO owners and both visual discovery routes',()=>{
 const tiles=COLLECTION_DIRECTORY_GROUPS.flatMap(g=>g.tiles);
 assert.equal(tiles.length,18);
 assert.equal(new Set(tiles.map(t=>t.href)).size,18);
 assert.deepEqual(tiles.filter(t=>t.role==='owner').map(t=>t.href).sort(),SEARCH_OWNER_ROUTES.map(r=>r.currentPath).filter(path=>path!=='/collections/costume-belts').sort());
 assert.deepEqual(tiles.filter(t=>t.role==='support').map(t=>t.href),[P.goGo,P.cosplay]);
 assert.ok(tiles.every(t=>t.imageUrl.startsWith('https://')&&Boolean(t.pieceCount)));
 const go=readFileSync('app/collections/go-go-dancer-outfits/page.tsx','utf8');
 assert.ok(go.includes('alternates:{canonical:path}'));
 assert.ok(go.includes('path===GO_GO_PREVIEW_PATH?await releaseRobotsForPath(path):{index:false,follow:true}'));
 assert.ok(!go.includes("canonical:'/shop?dance=Go-Go+Dancer'"));
});

test('all eighteen current collection designs have owner approval',()=>{
 const review=readFileSync('app/site-review/page.tsx','utf8');
 const sections = review.split('const visualReview=');
 assert.equal(sections.length, 2);
 const collectionPaths = (section: string) => Array.from(
   section.split('] as const;')[0].matchAll(/'(\/collections\/[^']+)'/g), match => match[1]
 );
 const approved = collectionPaths(sections[0]);
 const pending = collectionPaths(sections[1]);
 assert.equal(approved.length, 18);
 for (const slug of ['cyberpunk-outfits','rave-outfits','burning-man-outfits','festival-skirts','costume-headpieces','costume-masks','carnival-costumes','edc-outfits']) {
   assert.ok(approved.includes('/collections/' + slug), slug);
 }
 assert.ok(approved.includes('/collections/mens-rave-outfits'));
 assert.ok(approved.includes('/collections/go-go-dancer-outfits'));
 assert.ok(approved.includes(P.cosplay));
 assert.ok(approved.includes('/collections/bodysuits'));
 assert.deepEqual(pending, []);
 const directoryPaths = COLLECTION_DIRECTORY_GROUPS.flatMap(group => group.tiles.map(tile => tile.href));
 assert.deepEqual([...approved].sort(), [...directoryPaths].sort());
 assert.ok(review.includes('{approved.length} согласованных коллекций'));
 assert.ok(review.includes('Коллекции на визуальную доработку ({visualReview.length})'));
 assert.match(review,/VERCEL_ENV!=='preview'/);
});

test('discovery portraits are distinct and filter tiles stay in their own hub',()=>{
  const all=[...OWNER_EVENTS_HUB_TILES,...OWNER_STYLE_HUB_TILES];
  assert.equal(new Set(all.map(tile=>tile.imageUrl)).size,all.length);
  for(const [list,hub] of [[OWNER_EVENTS_HUB_TILES,'/events-performance'],[OWNER_STYLE_HUB_TILES,'/style']] as const){
    for(const tile of list){
      const url=new URL(tile.href,'https://thefeya.com');
      if(tile.role==='filter'){
        assert.equal(url.pathname,hub);
        assert.equal(url.hash,'#hub-products');
      }else assert.ok(url.pathname.startsWith('/collections/'));
    }
  }
});
