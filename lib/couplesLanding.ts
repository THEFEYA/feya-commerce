import type {StorefrontProduct} from './types.ts';
import {catalogPageHref,defaultShopFilters,filterShopProducts,type ShopFilters} from './shopCatalogNavigation.ts';

export const COUPLES_PATH='/collections/matching-couple-outfits';
export const COUPLES_TITLE='Matching Couple Festival Outfits';
// Search title follows the real demand ("couples rave outfits" ~1,000/mo US; "matching couple festival outfits" ~70).
export const COUPLES_SEO_TITLE='Couples Rave & Festival Outfits';
export const COUPLES_DESCRIPTION='Handmade matching outfits for two: gold and silver armor, harness and skirt sets for Burning Man, raves and festival stages. Order the couple set or one look.';
export const COUPLES_INTRO='Handmade matching outfits for two, built from gold and silver armor, harnesses and skirt sets that are designed to be worn together at Burning Man, raves and festival stages. Order the couple set, or choose her look or his look alone where the listing offers it. Each design is made to order in the sizes you choose.';
export const COUPLES_FAQ=[
 {q:'Can I order only her look or his look?',a:'Most couple designs list a couple set plus separate women’s and men’s options. Check the configurations on each product page: the listing shows exactly what each option includes.'},
 {q:'How do sizes work for two people?',a:'Couple sets ask you to choose a women’s size and a men’s size on the product page. Use the size guide to measure, and write to us if either of you is between sizes.'},
 {q:'Which events are these outfits made for?',a:'The gold and silver armor looks are styled for desert festivals such as Burning Man, raves and stage performances. Materials and included pieces are described on each listing.'},
 {q:'Can I order for a fixed event date?',a:'Send us the event date, destination, preferred design and both sets of measurements before ordering. We will confirm what is feasible for your deadline.'},
] as const;

// Product-number suffixes of the cover photographs (owner review 2026-12-07).
const GOLD_TILE='1765624488';
const SILVER_TILE='4489232697';
const PORTRAIT='4488185754';

const bySuffix=(products:readonly StorefrontProduct[],suffix:string)=>products.find(p=>(p.product_slug||'').endsWith('-'+suffix));

export function couplesProducts(products:StorefrontProduct[]){
 return filterShopProducts(products,{...defaultShopFilters(),audience:['Couples']});
}

const photo=(p:StorefrontProduct|undefined)=>p?.primary_image_url?{imageUrl:p.primary_image_url,imageAlt:p.primary_image_alt||p.card_title||p.h1||'',hoverImageUrl:(p.secondary_image_url||p.hover_image_url)&&(p.secondary_image_url||p.hover_image_url)!==p.primary_image_url?(p.secondary_image_url||p.hover_image_url):null}:null;

export function buildCouplesLanding(all:StorefrontProduct[]){
 const products=couplesProducts(all);
 const specs:{key:string;label:string;color:string;suffix:string}[]=[
  {key:'edit-gold-couple-sets',label:'Gold couple outfits',color:'Gold',suffix:GOLD_TILE},
  {key:'edit-silver-couple-sets',label:'Silver couple outfits',color:'Silver',suffix:SILVER_TILE},
 ];
 const tiles=specs.flatMap(spec=>{
  const filters:ShopFilters={...defaultShopFilters(),audience:['Couples'],color:[spec.color]};
  const matches=filterShopProducts(products,filters);
  const art=photo(bySuffix(matches,spec.suffix)||matches.find(p=>p.primary_image_url));
  if(!matches.length||!art)return [];
  const href=catalogPageHref(1,filters,COUPLES_PATH)+'#catalog';
  return [{key:spec.key,label:spec.label,sub:`${spec.color} · ${matches.length} ${matches.length===1?'piece':'pieces'}`,href,filter:href.split('?')[1]?.split('#')[0]||'',imageUrl:art.imageUrl,imageAlt:art.imageAlt,objectPosition:'50% 18%',hoverImageUrl:art.hoverImageUrl}];
 });
 const portraitProduct=bySuffix(products,PORTRAIT)||products.find(p=>p.primary_image_url);
 const portrait=portraitProduct?.primary_image_url?{imageUrl:portraitProduct.primary_image_url,imageAlt:portraitProduct.primary_image_alt||portraitProduct.card_title||'',objectPosition:'50% 18%'}:null;
 return {products,tiles,portrait};
}
