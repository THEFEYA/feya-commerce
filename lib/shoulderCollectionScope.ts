import type {StorefrontProduct} from './types.ts';
import type {ShopFilters} from './shopCatalogNavigation.ts';

/** Restrict only this collection, independently of customer facet selections.
 * Full Look + Shoulder is an intersection across the collection boundary, not
 * two OR values inside the global Piece group. Never mutate the release. */
export function shoulderCollectionProducts(products:StorefrontProduct[]){
  return products.filter(product=>product.facets?.subtypes?.includes('Shoulder'));
}

/** Display exactly the applied preset, including the permanent collection scope. */
export function shoulderPresetLabels(filters:ShopFilters){
  return [...new Set(['Shoulder',...filters.piece,...filters.audience,...filters.color,...filters.style,...filters.persona])];
}

/** Owner clarification of scope; preserve other governed FAQ content verbatim.
 * This is a presentation clarification, not a rewrite of the immutable release. */
export function clarifyShoulderFaq(faq:readonly {q:string;a:string}[]){
  return faq.map(item=>item.q==='Can I buy just the shoulders?'?{
    ...item,
    a:'This collection includes individual shoulder pieces and complete outfits featuring shoulder armor. '+item.a+' Check the selected option on the product page to see exactly what is included.',
  }:item);
}
