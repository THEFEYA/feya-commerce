import type { StorefrontProduct } from './types';

/** One governed collection the product belongs to, with its eligible members. */
export type CollectionMembers = {
  readonly slug: string;
  readonly title: string;
  readonly productIds: readonly string[];
};

const shared = (left: readonly string[] = [], right: readonly string[] = []) =>
  left.filter(value => right.includes(value)).length;
const specificPieces = (product: StorefrontProduct) => product.facets?.subtypes?.filter(value => value !== 'Full Look');

export function selectRelatedProducts(
  productId: string,
  collections: readonly CollectionMembers[],
  catalog: readonly StorefrontProduct[],
  limit = 8,
): StorefrontProduct[] {
  const product = catalog.find(card => card.canonical_product_id === productId);
  if (!product || limit <= 0) return [];
  const own = product.facets;
  const collectionScore = new Map<string, number>();
  for (const collection of collections) {
    const members = new Set(collection.productIds);
    if (!members.has(productId) || members.size < 2) continue;
    for (const id of members) collectionScore.set(id, (collectionScore.get(id) ?? 0) + 32 / members.size);
  }

  const ownPieces = specificPieces(product);
  const candidates = [];
  for (const card of catalog) {
    if (card.canonical_product_id === productId) continue;
    const facets = card.facets;
    const audience = shared(own?.audience, facets?.audience);
    if (!audience && own?.audience?.length && facets?.audience?.length &&
        !own.audience.includes('Unisex') && !facets.audience.includes('Unisex')) continue;

    const collection = collectionScore.get(card.canonical_product_id) ?? 0;
    const pieces = shared(ownPieces, specificPieces(card));
    const styles = shared(own?.styles, facets?.styles);
    const personas = shared(own?.personas, facets?.personas);
    const performance = shared(own?.performance, facets?.performance) + shared(own?.dance, facets?.dance);
    const event = shared(own?.events, facets?.events);
    const colors = shared(product.photo_color_filter_values, card.photo_color_filter_values);
    const matchingPieces = audience && colors && (pieces >= 2 || (pieces && event));
    const matchingCouples = own?.audience?.includes('Couples') && facets?.audience?.includes('Couples') &&
      styles && (styles >= 2 || personas || event);
    if (!(collection >= 1 || (collection > 0 && (pieces || styles || personas || performance)) ||
        (pieces && (styles || personas || performance)) || matchingPieces || matchingCouples)) continue;

    const score = Math.min(12, collection) + Math.min(3, pieces) * 2.5 + Math.min(2, styles) * 2 +
      Math.min(2, personas) * 3 + Math.min(2, performance) * 2 + Math.min(2, event) + Math.min(2, colors) * 2.5 + (audience ? 2 : 0);
    candidates.push({card, score});
  }
  return candidates.sort((a, b) => b.score - a.score).slice(0, limit).map(entry => entry.card);
}

/** The most specific governed collection that contains the product: the breadcrumb parent. */
export function breadcrumbCollection(
  productId: string,
  collections: readonly CollectionMembers[],
): { slug: string; title: string } | null {
  const own = collections.filter(collection => collection.productIds.includes(productId) && collection.productIds.length > 0);
  if (!own.length) return null;
  const best = [...own].sort((a, b) => a.productIds.length - b.productIds.length || a.slug.localeCompare(b.slug, 'en'))[0];
  return { slug: best.slug, title: best.title };
}
