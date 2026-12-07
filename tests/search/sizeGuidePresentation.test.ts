import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WOMEN,MEN,SIZE_CHART_SOURCE,cmRange,inchRange} from '../../app/size-guide/sizeChart.ts';

test('Size guide keeps all published reference chart rows without speculative height or men XS ranges',()=>{
  const values=(rows:typeof WOMEN)=>rows.map(r=>[r.size,r.eu,r.uk??null,r.us,...r.chest,...r.waist,...r.hips]);
  assert.deepEqual(values(WOMEN),[
    ['XS',34,6,2,78,82,62,66,86,90],['S',36,8,4,82,86,66,70,90,94],
    ['M',38,10,6,86,90,70,74,94,98],['L',40,12,8,90,94,74,78,98,102],
    ['XL',42,14,10,94,98,78,82,102,106],['XXL',44,16,12,98,102,82,86,106,110],
    ['XXXL',46,18,14,102,106,86,90,110,114]]);
  assert.deepEqual(values(MEN),[
    ['S',48,null,38,94,98,82,86,96,100],['M',50,null,40,98,102,86,90,100,104],
    ['L',52,null,42,102,106,90,94,104,108],['XL',54,null,44,106,110,94,98,108,112],
    ['XXL',56,null,46,110,114,98,102,112,116],['XXXL',58,null,48,114,118,102,106,116,120]]);
  assert.equal(cmRange(WOMEN[0].chest),'78–82');
  assert.equal(inchRange(WOMEN[0].chest),'30.7–32.3');
  assert.equal(inchRange(MEN[5].hips),'45.7–47.2');
  assert.ok([...WOMEN,...MEN].every(r=>!('height' in r)));
  assert.ok(readFileSync('public'+SIZE_CHART_SOURCE).length>0);
});
test('Size guide has four diagrams and accessible responsive tables without additional client runtime',()=>{
  const page=readFileSync('app/size-guide/page.tsx','utf8');
  const css=readFileSync('app/size-guide/sizeGuide.module.css','utf8');
  const art=readFileSync('app/size-guide/MeasureFigure.tsx','utf8');
  assert.deepEqual([...page.matchAll(/kind:'(bust|waist|hips|height)'/g)].map(x=>x[1]),['bust','waist','hips','height']);
  assert.match(page,/<h1 id="size-guide-title">Size Guide<\/h1>/);
  assert.match(page,/<SizeChart kind="women" rows=\{WOMEN\}/);
  assert.match(page,/<SizeChart kind="men" rows=\{MEN\}/);
  assert.match(page,/scope="row"/);
  assert.match(page,/Height is measured separately/);
  assert.match(page,/releaseRobotsForPath\('\/size-guide'\)/);
  assert.match(art,/data-measure-art=\{kind\}/);
  assert.match(art,/width=\{photo\.width\} height=\{photo\.height\} unoptimized/);
  assert.match(page,/<svg className=\{s\.chartSymbol\}/);
  assert.match(css,/\.chartSymbol \{[^}]*width:42px; height:42px/);
  assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(art,/<svg/);
  assert.match(page,/src="\/editorial\/size-guide\/hero-v3\.webp"/);
  assert.match(page,/href="#women-chart"/);
  assert.match(page,/href="#men-chart"/);
  for(const [name,bytes] of [['hero-v3.webp',25712],['bust-v3.webp',18682],['waist-v3.webp',14350],['hips-v3.webp',17350],['height-v3.webp',9168]] as const){
    const raster=readFileSync('public/editorial/size-guide/'+name);
    assert.equal(raster.length,bytes);
    assert.equal(raster.subarray(0,4).toString(),'RIFF');
    assert.equal(raster.subarray(8,12).toString(),'WEBP');
  }
  assert.doesNotMatch(page+art,/'use client'/);
  assert.match(css,/\.mobileTable \{ display:none; \}/);
  assert.match(css,/\.desktopTable \{ display:none; \}/);
  assert.match(css,/\.mobileTable \{ display:table; \}/);
});

test('Size Guide release keeps the hero bottom-aligned and existing shared footer link',()=>{
  const css=readFileSync('app/size-guide/sizeGuide.module.css','utf8');
  const footer=readFileSync('components/Footer.tsx','utf8');
  assert.match(css,/\.heroRibbon img \{ object-fit:cover; object-position:center bottom; \}/);
  assert.match(css,/object-position:76% bottom; transform:scale\(1\.22\); transform-origin:76% 100%/);
  assert.match(footer,/\['Measurements & sizing', '\/size-guide'\]/);
});
