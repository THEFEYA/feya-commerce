import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {editorialCollectionJsonLd,jsonLdScript} from '../../lib/editorialCollectionJsonLd.ts';

// The explicit editorial routes must follow the same active-release authority
// as the dynamic collection template. Never index query variants merely
// because their base collection is approved.
test('approved editorial collection roots use their own canonical and release-gated indexation',()=>{
 for(const [slug,constant] of [['go-go-dancer-outfits','GO_GO_PREVIEW_PATH'],['cosplay-costumes','COSPLAY_PREVIEW_PATH']]){
  const page=readFileSync('app/collections/'+slug+'/page.tsx','utf8');
  assert.ok(page.includes('export async function generateMetadata'));
  assert.ok(page.includes('alternates:{canonical:path}'));
  assert.ok(page.includes('path==='+constant+'?await releaseRobotsForPath(path):{index:false,follow:true}'));
  assert.ok(!page.includes("canonical:'/shop?"));
 }
 const sitemap=readFileSync('app/sitemap.ts','utf8');
 assert.ok(sitemap.includes('readActiveSearchReleaseIndexItems'));
});

test('editorial root schema describes only server-rendered approved cards and canonical breadcrumb',()=>{
 const products=Array.from({length:30},(_,i)=>({product_slug:'sku-'+i,canonical_product_id:String(i),card_title:'Piece '+i,h1:'Piece '+i}));
 const input={origin:'https://thefeya.com',path:'/collections/go-go-dancer-outfits',title:'Go-Go Dancer Outfits',description:'Made to order stage costumes',parent:{path:'/collections/performance-costumes',title:'Stage & Performance'},products,pageSize:20};
 const [breadcrumb,collection]=editorialCollectionJsonLd(input);
 const b=JSON.parse(JSON.stringify(breadcrumb));const c=JSON.parse(JSON.stringify(collection));
 assert.equal(b['@type'],'BreadcrumbList');assert.equal(b.itemListElement[2].item,'https://thefeya.com/collections/go-go-dancer-outfits');
 assert.equal(c['@type'],'CollectionPage');assert.equal(c.mainEntity.numberOfItems,30);assert.equal(c.mainEntity.itemListElement.length,20);
 assert.deepEqual(c.mainEntity.itemListElement.map((x:{url:string})=>x.url),products.slice(0,20).map(p=>input.origin+'/shop/'+p.product_slug));
 assert.ok(!jsonLdScript({name:'<script>'}).__html.includes('<'));
 for(const [slug,constant] of [['go-go-dancer-outfits','GO_GO_PREVIEW_PATH'],['cosplay-costumes','COSPLAY_PREVIEW_PATH']]){
  const page=readFileSync('app/collections/'+slug+'/page.tsx','utf8');
  assert.ok(page.includes('href==='+constant+'?editorialCollectionJsonLd'));
  assert.ok(page.includes('products:filterShopProducts(products,navigation.filters),pageSize:SHOP_PAGE_SIZE'));
 }
});
