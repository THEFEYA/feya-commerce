import type { ApprovedCopyPayload } from './seoApprovedContentProjection';
import { applyReviewedPrimaryImageAlt } from './storefrontReviewedPrimaryImageAlts.ts';

export const danceCostumeReview = {
  productId: 'df030151-5853-46c1-be89-06f059224a44',
  slug: 'fashion-dancer-costume-set-mirror-bodysuit-over-the-knee-boots-for-stage-shows-performance-and-parties-1797355053',
  sourceDraftId: 'df078502-283e-40ce-bf8b-5a7a33bb84d1',
  contentHash: '604587d1114e64348c62bb9be7143068f12957a8f2502e26c02137a96fb5ce8b',
  previousTitle: 'Gold and Black Stage Outfit',
  previousCollectionTitle: 'Fashion Dancer Costume Set – Mirror Bodysuit & Over-the-Knee Boots for Stage Shows Performance and Parties',
  title: 'Gold and Black Dance Bodysuit with Leg Covers',
  fitNote: 'Wear the fabric leg covers over your own shoes. Elastic bands keep them in place.',
} as const;

type ReviewedCard = {
  canonical_product_id: string;
  product_slug?: string | null;
  card_title?: string | null;
  h1?: string | null;
  primary_image_url?: string | null;
  primary_image_alt?: string | null;
};

export function applyReviewedDanceCostumeCard<T extends ReviewedCard>(card: T, sourceHash: string): T {
  const review = danceCostumeReview;
  if (card.canonical_product_id !== review.productId || card.product_slug !== review.slug ||
      sourceHash !== review.contentHash || card.h1 !== card.card_title ||
      (card.card_title !== review.previousTitle && card.card_title !== review.previousCollectionTitle)) return card;

  const withAlt = applyReviewedPrimaryImageAlt(card, review.sourceDraftId);
  return { ...withAlt, card_title: review.title, h1: review.title };
}

export function applyReviewedDanceCostumeCopy(id: string, sourceHash: string, copy: ApprovedCopyPayload): ApprovedCopyPayload {
  const review = danceCostumeReview;
  if (id !== review.productId || sourceHash !== review.contentHash ||
      copy.metadata.canonical_path !== '/shop/' + review.slug ||
      copy.metadata.title !== review.previousTitle || copy.draft.h1 !== review.previousTitle) return copy;

  return {
    metadata: { ...copy.metadata, title: review.title },
    draft: {
      ...copy.draft,
      h1: review.title,
      pdp_blocks: copy.draft.pdp_blocks.map(block => block.block_key === 'about_this_piece'
        ? { ...block, body: block.body + ' ' + review.fitNote }
        : block),
    },
  };
}
