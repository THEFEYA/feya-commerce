import type {StorefrontProduct} from './types.ts';

export const STAGE_DRAG_GOLD_SET_ID = 'a9fa4b69-4f79-4669-bd60-783a05d12296'; // Gold Top and Skirt Set

const excludedStageIds = new Set([
  '481ca9fa-1100-439d-b52b-80caadba52a9', // Gold Goddess Festival Skirt and Top Set
  'afdb0aea-7a68-45e8-bbdb-5b7b03ec71ea', // Gold Rave Outfit with Skirt for Festivals
]);

export function isStagePerformanceProduct(id:string) {
  return !excludedStageIds.has(id);
}

// Keep the featured gold set in the same Stage selection as its editorial card.
export function stagePerformanceFacets(product:StorefrontProduct):StorefrontProduct {
  const facets=product.facets;
  if(product.canonical_product_id!==STAGE_DRAG_GOLD_SET_ID || !facets || facets.performance.includes('Drag Queen')) return product;
  return {...product,facets:{...facets,performance:[...facets.performance,'Drag Queen']}};
}
