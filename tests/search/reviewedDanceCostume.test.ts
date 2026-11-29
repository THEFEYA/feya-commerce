import assert from 'node:assert/strict';
import test from 'node:test';
import {applyReviewedDanceCostumeCard, applyReviewedDanceCostumeCopy, danceCostumeReview as review} from '../../lib/storefrontReviewedDanceCostume.ts';
import type {ApprovedCopyPayload} from '../../lib/seoApprovedContentProjection';

const card = {
  canonical_product_id: review.productId,
  product_slug: review.slug,
  primary_image_url: 'https://i.etsystatic.com/54033853/r/il/dc32b1/6286475262/il_fullxfull.6286475262_5z6r.jpg',
  primary_image_alt: review.previousCollectionTitle,
  card_title: review.previousCollectionTitle,
  h1: review.previousCollectionTitle,
  full_set_display_price_amount: 300.27,
};
const copy: ApprovedCopyPayload = {
  metadata: {title: review.previousTitle, canonical_path: '/shop/'+review.slug, description: 'Description'},
  draft: {h1:review.previousTitle, intro:'Intro', meta_description:'Description', pdp_blocks:[
    {block_key:'about_this_piece', placement:'left_description',heading:'About this piece',body:'Source text.'},
    {block_key:'ideal_for', placement:'left_description',heading:'Ideal for',body:'Source audience.'},
  ]},
};

test('the public correction applies to Shop and legacy collection titles, including the reviewed image', () => {
  for (const previous of [review.previousCollectionTitle, review.previousTitle]) {
    const before = {...card, h1:previous, card_title:previous};
    const after = applyReviewedDanceCostumeCard(before, review.contentHash);
    assert.equal(after.h1, review.title);
    assert.equal(after.card_title, review.title);
    assert.match(after.primary_image_alt, /leg covers/);
    assert.equal(after.full_set_display_price_amount, before.full_set_display_price_amount);
    assert.equal(before.card_title, previous);
  }
  for (const changed of [{...card,canonical_product_id:'other'}, {...card,product_slug:'other'}, {...card,h1:'New name'}]) {
    assert.equal(applyReviewedDanceCostumeCard(changed, review.contentHash), changed);
  }
  assert.equal(applyReviewedDanceCostumeCard(card, '0'.repeat(64)), card);
});

test('the pinned customer copy names both items and explains how to wear the leg covers', () => {
  const result = applyReviewedDanceCostumeCopy(review.productId, review.contentHash, copy);
  assert.equal(result.metadata.title, review.title);
  assert.equal(result.draft.h1, review.title);
  assert.equal(result.draft.pdp_blocks[0].body, 'Source text. '+review.fitNote);
  assert.equal(result.draft.pdp_blocks[1], copy.draft.pdp_blocks[1]);
  assert.equal(copy.draft.pdp_blocks[0].body, 'Source text.');
  assert.equal(applyReviewedDanceCostumeCopy(review.productId, '0'.repeat(64), copy), copy);
  const renamed = {...copy, draft:{...copy.draft, h1:'New source title'}};
  assert.equal(applyReviewedDanceCostumeCopy(review.productId, review.contentHash, renamed), renamed);
});
