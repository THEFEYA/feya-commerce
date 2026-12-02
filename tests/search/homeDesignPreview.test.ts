import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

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
 assert.match(p,/home-hero-dsc4953-v1\.webp/);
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

test('collection arc: semicircle geometry, autoplay with pause, reduced motion and keyboard',()=>{
 const arc=readFileSync('app/home-design-preview/CollectionArc.tsx','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 assert.match(arc,/AUTOPLAY_MS=3200/);
 assert.match(arc,/prefers-reduced-motion: reduce/);
 assert.match(arc,/document\.hidden/);
 assert.match(arc,/onPointerEnter=\{\(\)=>setPaused\(true\)\}/);
 assert.match(arc,/aria-roledescription="carousel"/);
 assert.match(arc,/event\.key==='ArrowRight'/);
 assert.match(arc,/tabIndex=\{visible\?undefined:-1\}/);
 assert.match(css,/translateX\(calc\(var\(--d\) \* var\(--gap\) \+ var\(--push\)\)\)/);
 assert.match(css,/rotateY\(var\(--ry\)\)/);
 // Narrow screens hide the far tiles in CSS so the server render never shifts.
 assert.match(css,/\.arcTile\[data-offset="2"\]/);
});
