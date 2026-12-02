import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {buildCollectionEditTiles,collectionEditAnchor,collectionEditObjectPosition,collectionEditTilesWithCover} from '../../lib/collectionEditTiles.ts';

const products=[
  {canonical_product_id:'a',product_slug:'gold-armor-1',primary_image_url:'https://i.etsystatic.com/x/a.jpg',primary_image_alt:'Gold armor'},
  {canonical_product_id:'b',product_slug:'silver-armor-2',primary_image_url:'https://i.etsystatic.com/x/b.jpg',primary_image_alt:'Silver armor'},
  {canonical_product_id:'c',product_slug:'skirt-set-3',primary_image_url:null,primary_image_alt:null},
];

test('edit tiles keep module order, member-only picks and the first photographed pick as cover',()=>{
  const entries=buildCollectionEditTiles([
    {heading:'Desert warrior armor',body:'Layered shoulders.',picks:[{product_id:'zz',label:'Not a member'},{product_id:'a',label:'Gold armor'},{product_id:'b',label:'Silver armor'}]},
    {heading:'Goddess and skirt sets',body:'Gold skirts.',picks:[{product_id:'c',label:'Skirt set'},{product_id:'b',label:'Silver armor'}]},
    {heading:'Text only',body:'No picks here.'},
  ],products);
  assert.deepEqual(entries.map(e=>e.id),['edit-desert-warrior-armor','edit-goddess-and-skirt-sets','edit-text-only']);
  assert.deepEqual(entries[0].picks.map(p=>p.slug),['gold-armor-1','silver-armor-2']);
  assert.equal(entries[0].imageUrl,'https://i.etsystatic.com/x/a.jpg');
  assert.equal(entries[1].imageUrl,'https://i.etsystatic.com/x/b.jpg');
  assert.equal(entries[2].imageUrl,null);
  assert.equal(entries[2].body,'No picks here.');
  assert.deepEqual(collectionEditTilesWithCover(entries).map(e=>e.id),['edit-desert-warrior-armor','edit-goddess-and-skirt-sets']);
});

test('anchors are stable ASCII slugs and tile crops follow the edited garment',()=>{
  assert.equal(collectionEditAnchor('Men’s Burning Man costumes'),'edit-mens-burning-man-costumes');
  assert.equal(collectionEditAnchor('Outfits for New Year’s Eve and indoor winter raves'),'edit-outfits-for-new-years-eve-and-indoor-winter-raves');
  assert.equal(collectionEditObjectPosition('Goddess and skirt sets'),'50% 68%');
  assert.equal(collectionEditObjectPosition('Horned headpieces'),'50% 12%');
  assert.equal(collectionEditObjectPosition('Electric glow pieces'),'50% 30%');
});

test('collection layout D: tiles beside the title, edit copy below the catalog, nothing dropped',()=>{
  const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
  const tiles=page.indexOf('data-testid="collection-edit-tiles"');
  const snapshot=page.indexOf('data-testid="collection-snapshot-summary"');
  // The owner-approved Shoulder Armor editorial (b664499) branches first; the shared
  // look section is then the `:hasEditTiles&&…` arm. Both must stay below the catalog.
  const guideAfter=page.search(/[{:]hasEditTiles&&editEntries\.length\?<section/);
  const shoulderLooks=page.indexOf('<ShoulderArmorLooks ');
  const guideBefore=page.indexOf('{!hasEditTiles&&editEntries.length?<section');
  const related=page.indexOf('data-testid="collection-related-links"');
  assert.ok(tiles>0&&tiles<snapshot,'edit tiles render in the hero, before the catalog');
  assert.doesNotMatch(page,/filterLayout/);
  assert.doesNotMatch(page,/ORDER_FACTS|How ordering works/);
  assert.match(page,/publicEyebrow\(candidate\.eyebrow\)/);
  assert.doesNotMatch(page,/Current collection snapshot/);
  assert.ok(guideBefore>0&&guideBefore<snapshot,'pages without tiles keep their module copy above the catalog');
  assert.ok(guideAfter>snapshot&&guideAfter<related,'edit copy and picks render after the catalog');
  assert.ok(shoulderLooks>snapshot&&shoulderLooks<related,'approved Shoulder Armor looks render after the catalog');
  assert.match(page,/<CollectionIntroText text=\{content\?\.intro \|\| candidate\.description\}\/>/);
  assert.match(page,/href:lookHrefs\.get\(tile\.id\)\?\.href\|\|`#\$\{tile\.id\}`/);
  assert.match(page,/href=\{tile\.href\}/);
  assert.match(page,/id=\{tile\.id\}/);
  assert.match(page,/const eligibleEditTiles=collectionEditTilesWithCover\(editEntries\)/);
  assert.match(page,/const editTiles=\(art\?\.heroOrder\?art\.heroOrder\.flatMap\(id=>eligibleEditTiles\.filter\(tile=>tile\.id===id\)\):eligibleEditTiles\)\.slice\(0,4\)/);
  const intro=readFileSync('components/CollectionIntroText.tsx','utf8');
  assert.match(intro,/max-sm:line-clamp-3/);
  assert.doesNotMatch(intro,/sm:line-clamp-none/);
  assert.match(intro,/\{text\}/);
});

test('ShopClient keeps the filter sidebar and adds a compact filtered hero',()=>{
  const shop=readFileSync('components/ShopClient.tsx','utf8');
  assert.doesNotMatch(shop,/filterLayout|drawerFilters/);
  assert.match(shop,/<aside className="hidden lg:block col-span-3 xl:col-span-2 pr-1" data-testid="filter-sidebar">/);
  assert.match(shop,/grid grid-cols-2 gap-x-2\.5/);
  assert.match(shop,/data-testid="shop-filtered-hero"/);
  assert.match(shop,/Find your piece\./);
});

test('armor edits crop to the shoulders and arm guards',()=>{
  assert.equal(collectionEditObjectPosition('Desert warrior armor'),'50% 24%');
  assert.equal(collectionEditObjectPosition('Men’s desert armor'),'50% 24%');
});

test('hero tiles: thin bottom caption, one line, gold arrow, governed related tile',()=>{
  const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
  assert.match(page,/absolute inset-x-0 bottom-0 z-10 flex h-8 /);
  assert.match(page,/font-tall min-w-0 truncate/);
  assert.match(page,/<ArrowUpRight size=\{14\}/);
  assert.doesNotMatch(page,/rounded-full bg-\[#f1ecdf\]/);
  assert.match(page,/relatedLinks\.some\(link=>link\.href===relatedTile\.href\)/);
  assert.match(page,/'festival-outfits':\{href:'\/collections\/burning-man-outfits'/);
});

test('looks: tiles and look headings re-assemble the catalog; picks use catalog cards',()=>{
  const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
  assert.match(page,/collectionEditFilters\(editEntries\.map\(entry=>\(\{id:entry\.id,heading:entry\.heading,pickIds:entry\.picks\.map\(pick=>pick\.productId\)\}\)\),products,content\?\.h1\|\|candidate\.title/);
  assert.match(page,/catalogPageHref\(1,filter\.filters,path\)\}#catalog/);
  assert.match(page,/<section id="catalog" className="container-feya scroll-mt-24/);
  assert.match(page,/<ProductCard product=\{product\} index=\{index\}\/>/);
  assert.doesNotMatch(page,/group-hover:underline/);
  assert.equal((page.match(/<CollectionLook /g)||[]).length,2);
});
