import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {HOME_CATALOG_RAIL_COLLECTIONS,homeCatalogRailCandidateIds,selectHomeCatalogRail} from '../../lib/homeCatalogRail.ts';
import type {StorefrontProduct} from '../../lib/types.ts';

const sample = (id:string, extra:Partial<StorefrontProduct>={}) => ({
  canonical_product_id:id, product_slug:'piece-'+id, card_title:'Approved piece',
  primary_image_url:'https://i.etsystatic.com/'+id+'.jpg', min_price:90, currency:'EUR',
  storefront_candidate_flag:true, ...extra
} as StorefrontProduct);

test('home rail is bounded to twelve distinct live, priced collection representatives',()=>{
  const candidates = homeCatalogRailCandidateIds().map(id=>sample(id));
  const picks = selectHomeCatalogRail(candidates);
  assert.equal(HOME_CATALOG_RAIL_COLLECTIONS.length,12);
  assert.equal(picks.length,12);
  assert.equal(new Set(picks.map(p=>p.canonical_product_id)).size,12);
  const blocked = picks[0].canonical_product_id;
  assert.ok(selectHomeCatalogRail(candidates.map(p=>p.canonical_product_id===blocked?{...p,needs_price_review:true}:p)).every(p=>p.canonical_product_id!==blocked));
  assert.deepEqual(selectHomeCatalogRail([]),[]);
  assert.deepEqual(selectHomeCatalogRail(candidates.map(p=>({...p,storefront_candidate_flag:false}))),[]);
});

test('home shares one cached catalog promise and adds the rail directly after editorial without eager media',()=>{
  const page=readFileSync('app/page.tsx','utf8');
  assert.equal(page.split('readCachedHomePresentationProducts()').length,2);
  assert.match(page,/<PublicHomeEditorial products=\{homeProducts\}\s*\/>\s*<\/Suspense>\s*<Suspense fallback=\{null\}>\s*<PublicHomeCatalogRail products=\{homeProducts\}/);
  assert.doesNotMatch(page,/<CoutureTrust\b/);
  const rail=readFileSync('components/home-editorial/HomeCatalogRail.tsx','utf8');
  assert.match(rail,/variant="pieces"/);
  assert.match(rail,/interval=\{3000\}/);
  assert.match(rail,/prefetch=\{false\}/);
  assert.match(rail,/Browse full catalog/);
  assert.match(readFileSync('components/ProductCard.tsx','utf8'),/loading="lazy"/);
});

test('the four editorial home section headings share the approved readable serif and fading rule',()=>{
  const editorial=readFileSync('components/home-editorial/HomeEditorial.tsx','utf8');
  const directory=readFileSync('components/CollectionsDirectoryV13.tsx','utf8');
  const rail=readFileSync('components/home-editorial/HomeCatalogRail.tsx','utf8');
  const css=readFileSync('components/home-editorial/HomeSectionHeading.module.css','utf8');
  assert.equal((editorial.match(/className=\{homeHeading\.heading\}/g)||[]).length,2);
  assert.match(directory,/homeProducts \? homeHeading\.heading : styles\.sectionTitle/);
  assert.match(rail,/className=\{homeHeading\.heading\}/);
  assert.match(css,/font: 500[^\n]*'Cormorant Garamond'/);
  assert.match(css,/color: #f2dfbe/);
  assert.match(css,/\.heading::after[\s\S]*?linear-gradient\(90deg, #ae8a55a6, #a9885d18\)/);
  assert.match(css,/\.rail:global\(\.container-feya\)\s*\{\s*padding-block: 0/);
  assert.match(css,/@media \(max-width: 650px\)/);
});
