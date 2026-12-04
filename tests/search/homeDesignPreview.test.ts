import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AUTOPLAY_MS,offsetOf,projectOffset,rangeForWidth,indexOfPhase,easeArc,ARC_FRONT_SCALE,ARC_EDGE_SCALE,projectDepthAppearance} from '../../app/home-design-preview/arcGeometry.ts';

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
 for(const href of hrefs)assert.match(href,/^\/(collections\/[a-z-]+|shop\?(dance|performance|style)=[A-Za-z%0-9-]+)$/,href);
 assert.match(collections,/HOME_COLLECTION_START='go-go-dancer'/);
});

test('collection arc follows a continuous ellipse with perspective depth',()=>{
 assert.equal(AUTOPLAY_MS,6000);
 const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
 for(const range of [1,2,3]){
  const center=projectOffset(0,range);
  close(center.x,0);close(center.y,0);close(center.scale,ARC_FRONT_SCALE);
  const edge=projectOffset(range,range);
  close(edge.x,range);close(edge.y,-1);close(edge.scale,ARC_EDGE_SCALE);
  assert.equal(edge.opacity,1);
  assert.equal(projectOffset(range+1,range).opacity,0);
  for(let j=1;j<=range*100;j++){
   const d=j/100,left=projectOffset(-d,range),right=projectOffset(d,range),before=projectOffset(d-.01,range);
   close(left.x,-right.x);close(left.y,right.y);close(left.scale,right.scale);
   assert.ok(right.scale<before.scale);assert.ok(right.x>before.x);assert.ok(right.y<before.y);
   // Normalized ellipse identity.
   close((right.x/range*Math.sin(Math.PI/3))**2+(1+.5*right.y)**2,1);
  }
 }
 assert.equal(offsetOf(8,0,9),-1);
 assert.equal(offsetOf(0,8,9),1);
 for(let a=0;a<9;a++)assert.equal(offsetOf(a,(a+1)%9,9),-1);
 assert.equal(indexOfPhase(-1,9),8);assert.equal(indexOfPhase(9,9),0);
 assert.equal(easeArc(0),0);assert.equal(easeArc(1),1);close(easeArc(.5),.5);
 assert.equal(rangeForWidth(390),1);assert.equal(rangeForWidth(820),2);assert.equal(rangeForWidth(1440),3);
 assert.equal(projectOffset(offsetOf(0,4.49,9),3).opacity,0);
 assert.equal(projectOffset(offsetOf(0,4.51,9),3).opacity,0);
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
 // Check the exact selector, not merely a matching substring elsewhere in the stylesheet.
 const baseTile=geometry.match(/^\.arcTile\{([^}]+)\}/m)?.[1];
 assert.ok(baseTile,'base tile rule');
 assert.match(baseTile,/transform:translate3d\(calc\(var\(--x\) \* var\(--gap\)\),calc\(var\(--y\) \* var\(--arc-rise\)\),0\) scale\(var\(--s\)\)/);
 assert.doesNotMatch(baseTile,/translateY\(var\(--y\)\)|transition:transform/);
 const dragging=geometry.match(/^\.arc\[data-dragging=true\] \.arcTrack,\.arc\[data-dragging=true\] \.arcTile\{([^}]+)\}/m)?.[1];
 assert.equal(dragging,'cursor:grabbing','drag must not transform or resize track');
 assert.match(arc,/requestAnimationFrame\(tick\)/);
 assert.match(arc,/projectOffset\(d,range\)/);
 assert.match(geometry,/\.arcFloor\{/);
 assert.match(geometry,/touch-action:pan-y/);
 assert.match(css,/\.arcTile\[data-offset="2"\]/);
});

test('carousel lighting layers and reusable cutout pop are independent of orbital transforms',()=>{
 const arc=readFileSync('app/home-design-preview/CollectionArc.tsx','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 assert.match(arc,/className=\{s\.arcFloorShadow\}[^>]*translate\(0 -14\)/);
 assert.match(arc,/className=\{s\.arcFloorLight\}/);
 assert.match(arc,/<span className=\{s\.arcShadow\} aria-hidden="true"\/>\s*<span className=\{s\.arcReflection\} aria-hidden="true"\/>\s*<span className=\{s\.arcArt\}>/);
 const shadow=css.match(/^\.arcShadow\{([^}]+)\}/m)?.[1];
 assert.ok(shadow);assert.match(shadow,/radial-gradient/);assert.match(shadow,/pointer-events:none/);
 assert.match(arc,/className=\{s\.arcAmbientShadow\}[^>]*translate\(0 -133\)/);
 assert.match(arc,/projectDepthAppearance\(d,range\)/);
 assert.match(arc,/'--figure-boost':appearance\.figureScale/);
 assert.match(css,/--figure-scale:var\(--figure-boost,1\.09\)/);
 assert.match(css,/\.arcCutout img\{[^}]*transform:scale\(var\(--figure-scale,1\)\)/);
 assert.match(css,/\.arcMedia\{[^}]*filter:brightness\(var\(--art-light,1\)\)/);
 assert.doesNotMatch(css,/data-collection="bodysuits"/);
 assert.match(css,/\.arcCutout img\{[^}]*transform-origin:50% 100%/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{[^\n]*\.arcCutout img\{transform:none\}/);
});

test('depth appearance is symmetric, continuous and strongest in the center',()=>{
 for(const r of [1,2,3]){
  const center=projectDepthAppearance(0,r),edge=projectDepthAppearance(r,r);
  assert.ok(Math.abs(center.figureScale-1.09)<1e-9);
  assert.ok(Math.abs(edge.figureScale-1.025)<1e-9);
  assert.ok(center.hoverScale>edge.hoverScale&&edge.hoverScale>1);
  assert.ok(center.light>edge.light&&edge.light>=.8);
  assert.deepEqual(edge,projectDepthAppearance(-r,r));
  for(let i=1;i<=r*100;i++){
   const d=i/100,p=projectDepthAppearance(d,r),last=projectDepthAppearance(d-.01,r);
   assert.deepEqual(p,projectDepthAppearance(-d,r));
   for(const key of ['light','hoverScale','figureScale','photoScale','reflection','hoverReflection','hoverLight'] as const){
    assert.ok(p[key]<last[key],key+' should decrease continuously');
   }
   assert.ok(p.hoverLight>p.light);
  }
  assert.deepEqual(projectDepthAppearance(r+1,r),edge);
 }
});

test('collection heading and carousel move together while the hero keeps its framing and the family strip sits closer',()=>{
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 assert.match(css,/^\.stage\{--home-collection-drop:clamp\(24px,2\.5vw,40px\);--collection-menu-gap:clamp\(18px,2\.25vw,32px\);/m);
 assert.match(css,/^\.collectionSection\{[^}]*padding:var\(--collection-menu-gap\) clamp\(26px,4vw,76px\) 10px/m);
 assert.match(css,/^\.atmosphere\{[^}]*height:calc\(100% - var\(--home-collection-drop\) - var\(--collection-menu-gap\)\)/m);
 assert.match(css,/^\.heroPortrait\{[^}]*bottom:var\(--collection-menu-gap\)/m);
 assert.match(css,/^\.arc\{[^}]*margin-top:var\(--home-collection-drop\);height:clamp\(285px,22vw,400px\)/m);
 assert.match(css,/^ \.stage\{--home-collection-drop:0px;--collection-menu-gap:10px;/m);
 assert.match(css,/^ \.collectionSection\{padding:var\(--collection-menu-gap\) 12px 6px\}/m);
 assert.match(css,/^ \.arc\{height:clamp\(300px,89vw,390px\);margin-top:10px;/m);
 assert.match(css,/^\.familyStripSection\{[^}]*padding-top:0!important/m);
 assert.match(css,/^ \.familyStripSection\{padding-top:10px!important\}/m);
});

test('Cyberpunk uses independent approved alpha artwork on its own two-tone studio background',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const cyber=collections.split('\n').find(line=>line.includes("id:'cyberpunk-outfits'"));
 assert.ok(cyber);
 assert.match(cyber,/href:'\/collections\/cyberpunk-outfits'/);
 assert.match(cyber,/cutout:'\/editorial\/home-couture\/cyberpunk-card-cutout-v1\.webp'/);
 assert.doesNotMatch(collections,/id:'bodysuits'/);
 const families=readFileSync('app/home-design-preview/families.ts','utf8');
 assert.match(families,/id:'bodysuits'/);
 assert.match(families,/src:'\/editorial\/home-couture\/bodysuit-provisional\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="cyberpunk-outfits"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/cyberpunk-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,127352);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Shoulder Armor leaves the upper carousel only; its approved artwork and lower arms family remain',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 assert.doesNotMatch(collections,/id:'shoulder-armor'/);
 const families=readFileSync('app/home-design-preview/families.ts','utf8');
 assert.match(families,/id:'arms',label:'Arms & Shoulders'/);
 assert.match(css,/\.arcTile\[data-collection="shoulder-armor"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/shoulder-armor-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,118958);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Go-Go Dancer uses its separate approved alpha character and scoped champagne plum studio background',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const gogo=collections.split('\n').find(line=>line.includes("id:'go-go-dancer'"));
 assert.ok(gogo);
 assert.match(gogo,/href:COLLECTION_DISCOVERY_PATHS\.goGo/);
 assert.match(gogo,/cutout:'\/editorial\/home-couture\/go-go-dancer-card-cutout-v1\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="go-go-dancer"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/go-go-dancer-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,163072);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Festival Outfits uses its separate approved alpha character and scoped champagne plum studio background',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const festival=collections.split('\n').find(line=>line.includes("id:'festival-outfits'"));
 assert.ok(festival);
 assert.match(festival,/href:'\/collections\/festival-outfits'/);
 assert.match(festival,/cutout:'\/editorial\/home-couture\/festival-card-cutout-v2\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="festival-outfits"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/festival-card-cutout-v2.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,167106);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Rave Outfits uses its separate approved alpha character and scoped violet champagne studio background',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const rave=collections.split('\n').find(line=>line.includes("id:'rave-outfits'"));
 assert.ok(rave);
 assert.match(rave,/href:'\/collections\/rave-outfits'/);
 assert.match(rave,/cutout:'\/editorial\/home-couture\/rave-card-cutout-v1\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="rave-outfits"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/rave-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,121532);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Drag Queen uses its separate approved alpha character and scoped silver blue studio background',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const drag=collections.split('\n').find(line=>line.includes("id:'drag-queen'"));
 assert.ok(drag);
 assert.match(drag,/href:'\/shop\?performance=Drag%20Queen'/);
 assert.match(drag,/cutout:'\/editorial\/home-couture\/drag-queen-card-cutout-v1\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="drag-queen"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/drag-queen-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,171548);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Stage & Fashion uses independent alpha portrait and scoped red velvet tonal lighting',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const stage=collections.split('\n').find(line=>line.includes("id:'stage-fashion'"));
 assert.ok(stage);
 assert.match(stage,/href:'\/collections\/performance-costumes'/);
 assert.match(stage,/cutout:'\/editorial\/home-couture\/stage-fashion-card-cutout-v2\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="stage-fashion"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/stage-fashion-card-cutout-v2.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,136360);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Futuristic Outfits replaces only the homepage Men’s Harnesses tile and uses the existing style filter',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const future=collections.split('\n').find(line=>line.includes("id:'futuristic-outfits'"));
 assert.ok(future);
 assert.match(future,/href:'\/shop\?style=Futuristic'/);
 assert.match(future,/cutout:'\/editorial\/home-couture\/futuristic-card-cutout-v1\.webp'/);
 assert.doesNotMatch(collections,/id:'mens-harnesses'/);
 assert.equal([...collections.matchAll(/\{id:'[^']+'/g)].length,10);
 assert.match(css,/\.arcTile\[data-collection="futuristic-outfits"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/futuristic-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,155542);
 assert.ok(asset.includes(Buffer.from('ALPH')),'WebP includes an alpha channel');
});

test('Burning Man Outfits retains its independent silhouette and full category label',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const bm=collections.split('\n').find(line=>line.includes("id:'burning-man-outfits'"));
 assert.ok(bm);
 assert.match(bm,/label:'Burning Man Outfits',lines:\['Burning Man','Outfits'\]/);
 assert.match(bm,/href:'\/collections\/burning-man-outfits'/);
 assert.match(bm,/cutout:'\/editorial\/home-couture\/burning-man-card-cutout-v2\.webp'/);
 assert.equal([...collections.matchAll(/\{id:'[^']+'/g)].length,10);
 assert.match(css,/\.arcTile\[data-collection="burning-man-outfits"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/burning-man-card-cutout-v2.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,141250);
 assert.ok(asset.includes(Buffer.from('ALPH')));
 for(let i=0;i<10;i++)assert.equal(offsetOf(i,(i+1)%10,10),-1);
 assert.equal(indexOfPhase(-1,10),9);assert.equal(indexOfPhase(10,10),0);
 assert.equal(projectOffset(offsetOf(0,4.99,10),3).opacity,0);
 assert.equal(projectOffset(offsetOf(0,5.01,10),3).opacity,0);
});

test('top carousel contains ten broad style and occasion categories in approved order',()=>{
 const source=readFileSync('app/home-design-preview/collections.ts','utf8');
 assert.deepEqual([...source.matchAll(/\{id:'([^']+)'/g)].map(m=>m[1]),['futuristic-outfits','go-go-dancer','drag-queen','stage-fashion','festival-outfits','rave-outfits','cyberpunk-outfits','burning-man-outfits','carnival-costumes','cosplay-costumes']);
 for(const range of [1,2,3]){
  for(let phase=0;phase<10;phase++){
   assert.equal(Array.from({length:10},(_,i)=>projectOffset(offsetOf(i,phase,10),range)).filter(p=>p.opacity===1).length,range*2+1);
   assert.equal(offsetOf(phase,(phase+1)%10,10),-1);
  }
  assert.equal(projectOffset(offsetOf(0,4.99,10),range).opacity,0);
  assert.equal(projectOffset(offsetOf(0,5.01,10),range).opacity,0);
 }
 assert.equal(indexOfPhase(-1,10),9);assert.equal(indexOfPhase(10,10),0);
});

test('Carnival Costumes uses the approved independent alpha portrait and existing collection route',()=>{
 const collections=readFileSync('app/home-design-preview/collections.ts','utf8');
 const css=readFileSync('app/home-design-preview/homeDesign.module.css','utf8');
 const carnival=collections.split('\n').find(line=>line.includes("id:'carnival-costumes'"));
 assert.ok(carnival);
 assert.match(carnival,/label:'Carnival Costumes',lines:\['Carnival','Costumes'\]/);
 assert.match(carnival,/href:'\/collections\/carnival-costumes'/);
 assert.match(carnival,/cutout:'\/editorial\/home-couture\/carnival-card-cutout-v1\.webp'/);
 assert.match(css,/\.arcTile\[data-collection="carnival-costumes"\] \.arcMedia\{background:radial-gradient/);
 const asset=readFileSync('public/editorial/home-couture/carnival-card-cutout-v1.webp');
 assert.equal(asset.subarray(0,4).toString(),'RIFF');
 assert.equal(asset.subarray(8,12).toString(),'WEBP');
 assert.equal(asset.length,175554);
 assert.ok(asset.includes(Buffer.from('ALPH')));
});

 test('Cosplay is appended to the approved homepage and uses the same owner-original artwork as the landing',()=>{
 const source=readFileSync('app/home-design-preview/collections.ts','utf8');const tile=source.split('\n').find(l=>l.includes("id:'cosplay-costumes'"));assert.ok(tile);assert.match(tile,/href:'\/collections\/cosplay-costumes'/);assert.ok(tile.includes("cutout:'/editorial/home-couture/cosplay-owner-cutout-v1.webp'"));
 const bytes=readFileSync('public/editorial/home-couture/cosplay-owner-cutout-v1.webp');assert.equal(bytes.length,185252);assert.equal(createHash('sha256').update(bytes).digest('hex'),'f07a282e830c2f32d5fa195d5601af7455c12e5f0c15b69b751443f96945b714');assert.ok(bytes.includes(Buffer.from('ALPH')));
 });
