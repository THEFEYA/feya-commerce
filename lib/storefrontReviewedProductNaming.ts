import type { ApprovedCopyPayload } from './seoApprovedContentProjection';
import { REVIEWED_PRODUCT_NAMING_20261130, type ReviewedProductNaming } from './storefrontReviewedProductNamingCatalog.ts';

export type { ReviewedProductNaming };

/**
 * Owner-approved product naming release (30 November 2026).
 * Each name applies only to the exact canonical product, its pinned slug and approved content hash,
 * and only while the source still shows the exact previous H1/title. Anything else fails closed and
 * keeps the approved source name. No description, block, price, media or layout is changed here.
 */

const NAMING_BY_PRODUCT = new Map<string, ReviewedProductNaming>();
for (const entry of REVIEWED_PRODUCT_NAMING_20261130) {
  if (NAMING_BY_PRODUCT.has(entry.canonicalProductId) || !entry.h1.trim() || !entry.title.trim()) {
    throw new Error('REVIEWED_PRODUCT_NAMING_BINDING_INVALID');
  }
  NAMING_BY_PRODUCT.set(entry.canonicalProductId, entry);
}

export function reviewedProductNaming(canonicalProductId: string): ReviewedProductNaming | undefined {
  return NAMING_BY_PRODUCT.get(canonicalProductId);
}

/** PDP copy: H1 (also Product JSON-LD name and breadcrumb) and the title tag. */
export function applyReviewedProductNamingCopy(id: string, sourceHash: string, copy: ApprovedCopyPayload): ApprovedCopyPayload {
  const entry = NAMING_BY_PRODUCT.get(id);
  if (!entry || sourceHash !== entry.contentHash ||
      copy.metadata.canonical_path !== '/shop/' + entry.productSlug ||
      copy.metadata.title !== entry.previousTitle || copy.draft.h1 !== entry.previousH1) return copy;
  if (entry.h1 === entry.previousH1 && entry.title === entry.previousTitle) return copy;
  return {
    metadata: { ...copy.metadata, title: entry.title },
    draft: { ...copy.draft, h1: entry.h1 },
  };
}

type NamedCard = {
  canonical_product_id: string;
  product_slug?: string | null;
  card_title?: string | null;
  h1?: string | null;
  seo_title?: string | null;
};

/** Home/Shop cards built from the approved card snapshot (card title = approved H1). */
export function applyReviewedProductNamingCard<T extends NamedCard>(card: T, sourceHash: string): T {
  const entry = NAMING_BY_PRODUCT.get(card.canonical_product_id);
  if (!entry || card.product_slug !== entry.productSlug || sourceHash !== entry.contentHash ||
      card.h1 !== entry.previousH1 || card.card_title !== entry.previousH1) return card;
  if (entry.h1 === entry.previousH1 && entry.title === entry.previousTitle) return card;
  return { ...card, card_title: entry.h1, h1: entry.h1, ...(card.seo_title === entry.previousTitle ? { seo_title: entry.title } : {}) };
}

/** Collection cards (their source caption is the long marketplace listing title): show the PDP name instead. */
export function applyReviewedProductNamingCollectionCard<T extends NamedCard>(card: T): T {
  const entry = NAMING_BY_PRODUCT.get(card.canonical_product_id);
  if (!entry || card.product_slug !== entry.productSlug || !card.card_title) return card;
  if (card.card_title === entry.collectionCaption && card.h1 === entry.collectionCaption) return card;
  return { ...card, card_title: entry.collectionCaption, h1: entry.collectionCaption };
}

/** Title tag when the PDP metadata comes from the slim metadata read model instead of the pinned copy. */
export function reviewedProductNamingTitle(
  product: { canonicalProductId: string; slug: string; contentHash: string },
  sourceTitle: string,
): string | undefined {
  const entry = NAMING_BY_PRODUCT.get(product.canonicalProductId);
  if (!entry || entry.productSlug !== product.slug || entry.contentHash !== product.contentHash ||
      entry.previousTitle !== sourceTitle || entry.title === entry.previousTitle) return undefined;
  return entry.title;
}
