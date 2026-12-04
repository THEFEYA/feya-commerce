import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {enabledNavigationGroups, type StorefrontNavigationItem} from '../../config/storefrontNavigation.ts';
import {COLLECTION_DIRECTORY_GROUPS} from '../../config/discoveryHubs.ts';
import {OWNER_EVENTS_HUB_TILES} from '../../config/ownerDiscoveryTilesV8.ts';
import {EVENTS_PERFORMANCE_MEGA_PREVIEWS} from '../../config/megaMenuPresentation.ts';
import {HOME_PRESENTATION} from '../../config/homePresentation.ts';
import {COLLECTION_DISCOVERY_PATHS as paths, RELATED_COLLECTION_FEATURES} from '../../config/collectionDiscoveryPaths.ts';

function destinations(items: StorefrontNavigationItem[]): string[] {
  return items.filter(item => item.enabled).flatMap(item =>
    [...(item.href ? [item.href] : []), ...destinations(item.children ?? [])]);
}

for (const mode of ['0','1']) {
  test('the directory owns all curated edits and the menu keeps broad product families in presentation '+mode, () => {
    const previous=process.env.NEXT_PUBLIC_FEYA_V13_PUBLIC_DESIGN;
    try {
      process.env.NEXT_PUBLIC_FEYA_V13_PUBLIC_DESIGN=mode;
      const groups=['shop','events_performance','style'].flatMap(enabledNavigationGroups);
      const dir=COLLECTION_DIRECTORY_GROUPS.flatMap(group => group.tiles.map(tile=>tile.href));
      assert.equal(new Set(dir).size,18);
      const links=groups.flatMap(group=>[group.href,...destinations(group.items)]);
      const featured = new Set(Object.values(RELATED_COLLECTION_FEATURES).flatMap(values=>values || []));
      assert.equal(featured.size,4);
      assert.ok(links.includes('/collections'));
      assert.deepEqual([...new Set(links.filter((href):href is string=>Boolean(href?.startsWith('/collections/'))))].sort(),
        dir.filter(href=>!featured.has(href)).sort());
      for (const [piece,code] of [['Skirt','skirts'],['Harness','harnesses'],['Tops & Bras','tops_bras']] as const) {
        const parent=groups.flatMap(group=>group.items).find(item=>item.code===code);
        assert.equal(new URL(parent!.href!,'https://thefeya.com').searchParams.get('piece'),piece);
        assert.equal(parent?.children,undefined);
      }
      const festival=groups.find(group=>group.code==='festival');
      assert.equal(festival?.href,'/collections/festival-outfits');
      assert.equal(festival?.items.find(item=>item.code==='rave')?.href,'/collections/rave-outfits');
    } finally {
      if(previous===undefined)delete process.env.NEXT_PUBLIC_FEYA_V13_PUBLIC_DESIGN;
      else process.env.NEXT_PUBLIC_FEYA_V13_PUBLIC_DESIGN=previous;
    }
  });
}

test('the public event hub and Home point to approved collections', () => {
  for(const href of ['/collections/festival-outfits','/collections/rave-outfits',paths.goGo,paths.cosplay])
    assert.ok(OWNER_EVENTS_HUB_TILES.some(tile=>tile.href===href),href);
  assert.equal(HOME_PRESENTATION.eventTiles.find(tile=>tile.code==='cosplay')?.href,paths.cosplay);
  assert.match(EVENTS_PERFORMANCE_MEGA_PREVIEWS.Cosplay.imageUrl,/6255675971_4lum\.jpg$/);
});

test('V13 hides the announcement independently of the collection navigation row',()=>{
  const header=readFileSync('components/Header.tsx','utf8');
  const css=readFileSync('app/v13Public.css','utf8');
  assert.match(header,/!compactShoulder\?<div data-header-announcement/);
  assert.match(css,/\[data-testid="site-header"\] > \[data-header-announcement\]/);
  assert.doesNotMatch(css,/\[data-testid="site-header"\] > div:first-child/);
  assert.match(css,/main\.visual-commerce-shell:not\(\[data-editorial-collection\]\):has/);
});
