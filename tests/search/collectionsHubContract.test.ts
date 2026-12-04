import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {DIRECTORY_SECTIONS} from '../../config/collectionDirectoryEdits.ts';
import {COLLECTION_DIRECTORY_GROUPS,EVENTS_PERFORMANCE_HUB_TILES,STYLE_HUB_TILES} from '../../config/discoveryHubs.ts';

test('Phase 8 gives Events & Performance and Style dedicated product-led hubs',async()=>{
  const events=await readFile(new URL('../../app/events-performance/page.tsx',import.meta.url),'utf8');
  const style=await readFile(new URL('../../app/style/page.tsx',import.meta.url),'utf8');
  for(const source of [events,style]){
    assert.match(source,/export const instant = true/);
    assert.match(source,/DiscoveryTileRow/);
    assert.match(source,/DiscoveryHubProducts/);
    assert.match(source,/releaseRobotsForPath/);
  }
  assert.match(events,/EVENTS_PERFORMANCE_HUB_TILES/);
  assert.match(style,/readStyleTileAvailability/);
  assert.deepEqual(EVENTS_PERFORMANCE_HUB_TILES.filter(tile=>tile.role!=='owner').map(tile=>[tile.href,tile.role]),[['/collections/go-go-dancer-outfits','support'],['/collections/cosplay-costumes','support']]);
  assert.deepEqual(STYLE_HUB_TILES.filter(tile=>tile.role!=='filter').map(tile=>[tile.href,tile.role]),[['/collections/cyberpunk-outfits','owner']]);
});

test('public Collections is a curated owner directory, not a registry tree',async()=>{
  const page=await readFile(new URL('../../app/collections/page.tsx',import.meta.url),'utf8');
  const owners=COLLECTION_DIRECTORY_GROUPS.flatMap((group)=>group.tiles);
  assert.equal(owners.length,18);
  assert.equal(new Set(owners.map((tile)=>tile.href)).size,18);
  assert.equal(owners.filter(tile=>tile.role==='owner').length,16);
  assert.deepEqual(owners.filter(tile=>tile.role==='support').map(tile=>tile.href),['/collections/go-go-dancer-outfits','/collections/cosplay-costumes']);
  assert.match(page,/CollectionsDirectoryV13/);
  assert.doesNotMatch(page,/STOREFRONT_NAVIGATION_PANELS|Product DNA|search-owner|registry/i);
  assert.deepEqual(DIRECTORY_SECTIONS.flatMap(section=>section.collections.map(c=>c.href)).sort(),owners.map(t=>t.href).sort());
  assert.deepEqual(DIRECTORY_SECTIONS.map(s=>s.collections.length),[5,4,2,7]);
  const allLooks=DIRECTORY_SECTIONS.flatMap(section=>section.collections.flatMap(c=>c.looks));
  assert.equal(new Set(allLooks.map(l=>l.href)).size,65);
  for (const section of DIRECTORY_SECTIONS) {
    for (const c of section.collections) {
      assert.ok(c.hero && c.alt && c.description);
      assert.ok(c.productIds.length>=2);
      assert.equal(new Set(c.productIds).size,c.productIds.length);
      assert.ok(c.looks.every(look=>look.href.startsWith(c.href+'?')||look.href.startsWith(c.href+'#')));
    }
  }
});

test('all eighteen active destinations have crawlable directory links and Event hub covers its event/performance paths',()=>{
  const directoryHrefs=new Set(COLLECTION_DIRECTORY_GROUPS.flatMap((group)=>group.tiles.map((tile)=>tile.href)));
  assert.equal(directoryHrefs.has('/collections/costume-belts'),false);
  for(const href of [
    '/collections/shoulder-armor',
    '/collections/bodysuits',
    '/collections/costume-masks',
    '/collections/costume-headpieces',
    '/collections/mens-chest-harnesses',
    '/collections/festival-outfits',
    '/collections/rave-outfits',
    '/collections/burning-man-outfits',
    '/collections/performance-costumes',
    '/collections/festival-skirts',
    '/collections/showgirl-costumes',
    '/collections/go-go-dancer-outfits',
    '/collections/cyberpunk-outfits',
    '/collections/rave-tops',
    '/collections/mens-rave-outfits',
    '/collections/edc-outfits',
    '/collections/carnival-costumes',
  ]) assert.equal(directoryHrefs.has(href),true,href);
  assert.deepEqual(
    EVENTS_PERFORMANCE_HUB_TILES.map((tile)=>tile.href),
    [
      '/collections/festival-outfits',
      '/collections/rave-outfits',
      '/collections/burning-man-outfits',
      '/collections/performance-costumes',
      '/collections/edc-outfits',
      '/collections/carnival-costumes',
      '/collections/showgirl-costumes',
      '/collections/go-go-dancer-outfits',
      '/collections/cosplay-costumes',
    ],
  );
});


test('Style hub uses one desktop shortcut row, hides zero-state shortcuts and opens the Style filter group',async()=>{
  const component=await readFile(new URL('../../components/DiscoveryHubPage.tsx',import.meta.url),'utf8');
  const style=await readFile(new URL('../../app/style/page.tsx',import.meta.url),'utf8');
  const server=await readFile(new URL('../../lib/discoveryHubServer.ts',import.meta.url),'utf8');
  assert.match(component,/tiles\.length>5\?'lg:grid-cols-8':'lg:grid-cols-5'/);
  assert.match(style,/readStyleTileAvailability/);
  assert.match(style,/availability\.map\(\(entry\)=>entry\.tile\)/);
  assert.match(style,/defaultOpenFilterSections=\{\['Style'\]\}/);
  assert.match(server,/filter\(\(entry\)=>entry\.count>0\)/);
});

test('discovery hub product data keeps closed-review auth outside the shared catalog cache',async()=>{
  const server=await readFile(new URL('../../lib/discoveryHubServer.ts',import.meta.url),'utf8');
  assert.match(server,/readClosedReviewPresentation/);
  assert.match(server,/if\(review\.status==='blocked'\)return null/);
  assert.match(server,/readCachedApprovedStorefrontCatalogV1/);
  assert.match(server,/review\.release\.entries/);
  assert.doesNotMatch(server,/'use cache'/);
});


test('curated directory exposes governed membership count evidence without inventing live metrics',()=>{
  const owners=COLLECTION_DIRECTORY_GROUPS.flatMap((group)=>group.tiles);
  assert.equal(owners.every((tile)=>'pieceCount' in tile&&Number(tile.pieceCount)>0),true);
  assert.deepEqual(
    Object.fromEntries(owners.map((tile)=>[tile.href,tile.pieceCount])),
    {
      '/collections/shoulder-armor':80,
      '/collections/bodysuits':30,
      '/collections/costume-masks':11,
      '/collections/costume-headpieces':34,
      '/collections/mens-chest-harnesses':7,
      '/collections/festival-outfits':111,
      '/collections/rave-outfits':40,
      '/collections/burning-man-outfits':45,
      '/collections/performance-costumes':94,
      '/collections/festival-skirts':56,
      '/collections/edc-outfits':21,
      '/collections/mens-rave-outfits':17,
      '/collections/carnival-costumes':26,
      '/collections/cosplay-costumes':52,
      '/collections/showgirl-costumes':22,
      '/collections/go-go-dancer-outfits':30,
      '/collections/rave-tops':42,
      '/collections/cyberpunk-outfits':28,
    },
  );
});
