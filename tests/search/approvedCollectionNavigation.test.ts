import assert from 'node:assert/strict';
import test from 'node:test';

test('the shared review opens the approved home and links every approved collection from the menu and directory', async () => {
  process.env.VERCEL_ENV = 'preview';
  process.env.VERCEL_GIT_COMMIT_REF = 'preview/cosplay-editorial-20261203';
  const {default: config} = await import('../../next.config.ts');
  const rewrites = await config.rewrites!();
  assert.ok(!Array.isArray(rewrites));
  assert.ok(rewrites.beforeFiles?.some(rule => rule.source === '/' && rule.destination === '/home-design-preview'));
  const flag = config.env?.NEXT_PUBLIC_FEYA_COLLECTION_REVIEW;
  assert.equal(flag, '1');
  process.env.NEXT_PUBLIC_FEYA_COLLECTION_REVIEW = flag;

  const {enabledNavigationGroups} = await import('../../config/storefrontNavigation.ts');
  const {COLLECTION_DIRECTORY_GROUPS} = await import('../../config/discoveryHubs.ts');
  const {OWNER_EVENTS_HUB_TILES} = await import('../../config/ownerDiscoveryTilesV8.ts');
  const {EVENTS_PERFORMANCE_MEGA_PREVIEWS} = await import('../../config/megaMenuPresentation.ts');
  const {HOME_PRESENTATION} = await import('../../config/homePresentation.ts');
  const {HOME_COLLECTIONS} = await import('../../app/home-design-preview/collections.ts');
  const {COLLECTION_DISCOVERY_PATHS: paths} = await import('../../config/collectionDiscoveryPaths.ts');

  const groups = ['shop','events_performance','style'].flatMap(enabledNavigationGroups);
  const menu = groups.flatMap(group => [group.href, ...group.items.filter(item => item.enabled).map(item => item.href)]);
  const directory = COLLECTION_DIRECTORY_GROUPS.flatMap(group => group.tiles);
  assert.equal(new Set(directory.map(tile => tile.href)).size, 18);
  assert.ok(directory.every(tile => menu.includes(tile.href)));
  assert.equal(menu.includes('/collections/costume-belts'), false);
  const cosplay = groups.find(group => group.code === 'other_events')?.items.find(item => item.code === 'cosplay');
  assert.equal(cosplay?.href, paths.cosplay);
  assert.equal(cosplay?.role, 'support');
  assert.ok(directory.some(tile => tile.href === paths.cosplay && tile.role === 'support'));
  assert.equal(OWNER_EVENTS_HUB_TILES.find(tile => tile.code === 'cosplay')?.href, paths.cosplay);
  assert.equal(HOME_PRESENTATION.eventTiles.find(tile => tile.code === 'cosplay')?.href, paths.cosplay);
  assert.equal(HOME_COLLECTIONS.find(tile => tile.id === 'cosplay-costumes')?.href, paths.cosplay);
  assert.equal(HOME_COLLECTIONS.find(tile => tile.id === 'go-go-dancer')?.href, paths.goGo);
  assert.match(EVENTS_PERFORMANCE_MEGA_PREVIEWS.Cosplay.imageUrl, /6255675971_4lum\.jpg$/);
  assert.match(EVENTS_PERFORMANCE_MEGA_PREVIEWS.Cosplay.productSlug, /1780729637$/);
});

test('production and unrelated previews retain their own homepage', async () => {
  for (const [environment, branch] of [['production','main'], ['preview','another-preview']]) {
    process.env.VERCEL_ENV = environment;
    process.env.VERCEL_GIT_COMMIT_REF = branch;
    const url = new URL('../../next.config.ts', import.meta.url);
    url.searchParams.set('environment', environment);
    const {default: config}: typeof import('../../next.config.ts') = await import(url.href);
    assert.equal(config.env?.NEXT_PUBLIC_FEYA_COLLECTION_REVIEW, '0');
    const rewrites = await config.rewrites!();
    assert.ok(!Array.isArray(rewrites));
    assert.equal(rewrites.beforeFiles?.some(rule => rule.source === '/'), false);
  }
});
