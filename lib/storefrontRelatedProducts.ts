import type { StorefrontProduct } from './types';

/** One governed collection the product belongs to, with its eligible members. */
export type CollectionMembers = {
  readonly slug: string;
  readonly title: string;
  readonly productIds: readonly string[];
};

/**
 * Related products for the existing "Complete the look" block.
 * A product shares more with pieces from small, specific collections (Men's Chest Harnesses, 7)
 * than from broad ones (Festival Outfits, 111), so each shared collection counts 1/size.
 * Only approved storefront cards are returned, never the product itself; ties keep catalog order.
 */
export function selectRelatedProducts(
  productId: string,
  collections: readonly CollectionMembers[],
  catalog: readonly StorefrontProduct[],
  limit = 4,
): StorefrontProduct[] {
  if (!productId || !collections.length || !catalog.length) return [];
  const score = new Map<string, number>();
  for (const collection of collections) {
    const members = new Set(collection.productIds);
    if (!members.has(productId) || members.size < 2) continue;
    for (const id of members) {
      if (id !== productId) score.set(id, (score.get(id) ?? 0) + 1 / members.size);
    }
  }
  const order = new Map(catalog.map((card, index) => [String(card.canonical_product_id || ''), index]));
  // Same audience first (a men's piece suggests men's pieces), then collection specificity.
  const audienceOf = (card: StorefrontProduct | undefined) => new Set(card?.facets?.audience ?? []);
  const own = audienceOf(catalog[order.get(productId) ?? -1]);
  const sameAudience = (id: string) => {
    if (!own.size) return 0;
    for (const value of audienceOf(catalog[order.get(id)!])) if (own.has(value)) return 1;
    return 0;
  };
  return [...score.entries()]
    .filter(([id]) => order.has(id))
    .sort((a, b) => sameAudience(b[0]) - sameAudience(a[0]) || b[1] - a[1] || order.get(a[0])! - order.get(b[0])!)
    .slice(0, limit)
    .map(([id]) => catalog[order.get(id)!]);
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
