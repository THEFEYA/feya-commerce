import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('homepage concepts preserve the existing storefront data and components and stay preview-only',()=>{
 const p=readFileSync('app/home-design-preview/page.tsx','utf8');
 assert.match(p,/export const instant = false/);
 assert.match(p,/robots:\{index:false,follow:false\}/);
 assert.match(p,/process\.env\.VERCEL_ENV!=='preview'\)notFound\(\)/);
 for(const component of ['Header','Footer','ProductCard','HomePieceCarousel'])assert.ok(p.includes('<'+component),component);
 for(const block of ['pieceTiles','eventTiles','selectedProductIds','findTiles'])assert.ok(p.includes('HOME_PRESENTATION.'+block),block);
 assert.match(p,/readCachedHomePresentationProducts\(\)/);
 assert.match(p,/variant==='atelier'/);assert.match(p,/variant==='stage'/);
 assert.match(p,/variant=p\.variant==='stage'/);
 assert.doesNotMatch(p,/\$[0-9]+\.[0-9]+|Bestseller|New In/);
});
