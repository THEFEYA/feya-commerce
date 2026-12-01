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
  const guideAfter=page.indexOf('{hasEditTiles&&editEntries.length?<section');
  const guideBefore=page.indexOf('{!hasEditTiles&&editEntries.length?<section');
  const related=page.indexOf('data-testid="collection-related-links"');
  assert.ok(tiles>0&&tiles<snapshot,'edit tiles render in the hero, before the catalog');
  assert.match(page,/filterLayout="drawer"/);
  assert.match(page,/ORDER_FACTS/);
  assert.match(page,/publicEyebrow\(candidate\.eyebrow\)/);
  assert.doesNotMatch(page,/Current collection snapshot/);
  assert.ok(guideBefore>0&&guideBefore<snapshot,'pages without tiles keep their module copy above the catalog');
  assert.ok(guideAfter>snapshot&&guideAfter<related,'edit copy and picks render after the catalog');
  assert.match(page,/<CollectionIntroText text=\{content\?\.intro \|\| candidate\.description\}\/>/);
  assert.match(page,/href=\{`#\$\{tile\.id\}`\}/);
  assert.match(page,/id=\{tile\.id\}/);
  assert.match(page,/collectionEditTilesWithCover\(editEntries\)\.slice\(0,4\)/);
  const intro=readFileSync('components/CollectionIntroText.tsx','utf8');
  assert.match(intro,/max-sm:line-clamp-3/);
  assert.doesNotMatch(intro,/sm:line-clamp-none/);
  assert.match(intro,/\{text\}/);
});

test('collection panel facts reuse approved fulfilment copy only',()=>{
  const page=readFileSync('app/collections/[slug]/page.tsx','utf8');
  const doctrine=readFileSync('lib/thefeyaSeoDoctrine.ts','utf8');
  assert.match(doctrine,/Production usually takes 3–5 days\./);
  assert.match(page,/Production 3–5 days/);
  assert.match(doctrine,/For custom measurements or a special fit request, add the details to your order note\./);
  assert.match(page,/Measurements in your order note/);
  assert.match(page,/6–9 business days after dispatch/);
});

test('ShopClient drawer layout and compact filtered hero',()=>{
  const shop=readFileSync('components/ShopClient.tsx','utf8');
  assert.match(shop,/filterLayout = 'sidebar'/);
  assert.match(shop,/drawerFilters \? null : <aside/);
  assert.match(shop,/data-testid="shop-filtered-hero"/);
  assert.match(shop,/Find your piece\./);
});

test('armor edits crop to the shoulders and arm guards',()=>{
  assert.equal(collectionEditObjectPosition('Desert warrior armor'),'50% 24%');
  assert.equal(collectionEditObjectPosition('Men’s desert armor'),'50% 24%');
});
