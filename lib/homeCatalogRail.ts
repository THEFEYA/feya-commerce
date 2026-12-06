import {DIRECTORY_SECTIONS} from '../config/collectionDirectoryEdits.ts';
import {mainRegularPrice} from './storefront.ts';
import type {StorefrontProduct} from './types.ts';

/** A bounded, editable merchandising selection, not an unverified best-seller ranking.
 * One slot per approved collection, with reserves drawn only from that collection. */
export const HOME_CATALOG_RAIL_COLLECTIONS = [
  'festival-outfits', 'mens-rave-outfits', 'performance-costumes', 'rave-outfits',
  'costume-masks', 'shoulder-armor', 'costume-headpieces', 'bodysuits',
  'festival-skirts', 'rave-tops', 'cyberpunk-outfits', 'mens-chest-harnesses',
] as const;

const directory = new Map(DIRECTORY_SECTIONS.flatMap(section => section.collections.map(collection => [collection.slug, collection] as const)));

export function homeCatalogRailCandidateIds(): string[] {
  return [...new Set(HOME_CATALOG_RAIL_COLLECTIONS.flatMap(slug => directory.get(slug)?.productIds ?? []))];
}

function available(product: StorefrontProduct) {
  const price = mainRegularPrice(product);
  return Boolean(product.product_slug && product.primary_image_url && (product.card_title || product.h1))
    && product.storefront_candidate_flag !== false && !product.needs_price_review && !product.needs_label_review
    && price != null && Number.isFinite(price) && price > 0;
}

export function selectHomeCatalogRail(products: readonly StorefrontProduct[]): StorefrontProduct[] {
  const byId = new Map(products.filter(available).map(product => [product.canonical_product_id,product]));
  const selected: StorefrontProduct[] = [];
  const used = new Set<string>();
  for (const slug of HOME_CATALOG_RAIL_COLLECTIONS) {
    for (const id of directory.get(slug)?.productIds ?? []) {
      const product = byId.get(id);
      if (!product || used.has(id)) continue;
      selected.push(product);
      used.add(id);
      break;
    }
  }
  return selected;
}
