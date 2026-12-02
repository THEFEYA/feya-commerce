import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AUTOPLAY_MS,offsetOf,projectOffset,rangeForWidth} from '../../app/home-design-preview/arcGeometry.ts';

test('approved couture home study is isolated and real',()=>{
 const p=readFileSync('app/home-design-preview/page.tsx','utf8');
 const rail=readFileSync('app/home-design-preview/CoutureRails.tsx','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const families=readFileSync('app/home-design-preview/families.ts','utf8');
 assert.match(p,/export const instant = false/);
 assert.match(p,/robots:\{index:false,follow:false\}/);
 assert.match(p,/process\.env\.VERCEL_ENV!=='preview'\)notFound\(\)/);
 for(const component of ['Header','Footer','ProductCard','CollectionArc','FamilyStrip','ProductRail'])assert.ok(p.includes('<'+component),component);
 for(const block of ['eventTiles','selectedProductIds','findTiles'])assert.ok(p.includes('HOME_PRESENTATION.'+block),block);
 assert.match(p,/readCachedApprovedStorefrontCatalogV1\(\)/);
 assert.match(p,/COUTURE FOR<Sparkle\/><\/span><span>PERFORMANCE ERA/);
 assert.match(p,/home-hero-editorial-v3\.webp/);
 assert.match(p,/data-testid="home-editorial-portrait"/);
 assert.match(p,/width=\{950\} height=\{1196\}/);
 assert.match(css,/\.heroPortrait\{[^}]*mask-image:linear-gradient/);
 assert.match(css,/\.heroPortrait\{[^}]*top:clamp\(82px/);
 assert.match(families,/filterShopProducts\(products,filters\)/);
 assert.match(families,/shopPageHref\(1,filters\)/);
 assert.match(families,/piece:\['Full Body Harness','Harness'\]/);
 assert.doesNotMatch(families,/audience:/);
 assert.match(rail,/aria-expanded=\{expanded\}/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(css,/thefeya-approved-logo-transparent\.webp/);
});

test('collection arc links only to existing collections and shop facets',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const hrefs=[...collections.matchAll(/href:'([^']+)'/g)].map(m=>m[1]);
 assert.ok(hrefs.length>=7);
 for(const href of hrefs)assert.match(href,/^\/(collections\/[a-z-]+|shop\?(dance|performance)=[A-Za-z%0-9-]+)$/,href);
 assert.match(collections,/HOME_COLLECTION_START='go-go-dancer'/);
});

test('collection arc has one projected rail and a shared floor',()=>{
 assert.equal(AUTOPLAY_MS,6000);
 for(let d=1;d<=4;d++){
  const left=projectOffset(-d),right=projectOffset(d);
  assert.equal(left.x,-right.x);
  assert.equal(left.scale,right.scale);
  assert.equal(left.y,right.y);
  assert.ok(right.scale<projectOffset(d-1).scale);
  assert.ok(right.x>projectOffset(d-1).x);
  assert.equal(right.y,0);
 }
 assert.equal(projectOffset(0).x,0);
 assert.equal(projectOffset(0).scale,1.15);
 assert.ok(projectOffset(3).x<3);
 assert.equal(offsetOf(8,0,9),-1);
 assert.equal(offsetOf(0,8,9),1);
 for(let a=0;a<9;a++){
  const d=offsetOf(a,(a+1)%9,9);
  assert.equal(d,-1);
 }
 assert.equal(rangeForWidth(390),1);
 assert.equal(rangeForWidth(820),2);
 assert.equal(rangeForWidth(1440),3);
});
test('collection arc controls and responsive visibility',()=>{
 const arc=readFileSync('app/home-design-preview/CollectionArc.tsx','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 assert.match(arc,/prefers-reduced-motion: reduce/);
 assert.match(arc,/document\.hidden/);
 assert.match(arc,/Pause collection rotation/);
 assert.match(arc,/aria-roledescription="carousel"/);
 assert.match(arc,/event\.key==='ArrowRight'/);
 assert.match(arc,/tabIndex=\{visible\?undefined:-1\}/);
 assert.match(arc,/setPointerCapture/);
 assert.match(arc,/onPointerCancel/);
 assert.match(arc,/suppressClick/);
 const geometry=css.slice(css.indexOf('.arc{position:relative;'),css.indexOf('/* ---------- product families strip'));
 assert.doesNotMatch(geometry,/rotate[YZ]\(/);
 assert.match(geometry,/translateX\(calc\(var\(--x\) \* var\(--gap\)\)\)/);
 assert.match(geometry,/touch-action:pan-y/);
 assert.match(css,/\.arcTile\[data-offset="2"\]/);
});
