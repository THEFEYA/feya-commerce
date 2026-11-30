import assert from 'node:assert/strict';
import test from 'node:test';
import {applyReviewedPerformanceCollectionTitles} from '../../lib/reviewedPerformanceCollectionTitles.ts';

const silver = {
  canonical_product_id: 'e46d7064-6d80-42db-b321-beb8bbdccc69',
  product_slug: 'silver-gogo-dress-women-s-futuristic-outfit-chrome-skirt-and-top-pole-dance-wear-metallic-dance-costume-showgirl-performance-clothing-4397331078',
  card_title: "Silver GoGo Dress, Women's Futuristic Outfit, Chrome Skirt and Top, Pole Dance Wear, Metallic Dance Costume, Showgirl Performance Clothing",
  h1: 'Silver GoGo Dancer Outfit for Women',
};
const red = {
  canonical_product_id: 'f473fb62-0440-473c-a7fb-a52dccafebc6',
  product_slug: 'red-burlesque-dress-with-spine-tail-outrageous-costume-showgirl-theme-party-wear-for-women-drag-queen-outfit-fashion-leather-armor-1867311867',
  card_title: 'Red Burlesque Dress with Spine-Tail: Outrageous Costume Showgirl, Theme Party Wear for Women, Drag Queen Outfit, Fashion Leather Armor',
  h1: 'Red Stage Outfit',
};
const other = { ...silver, canonical_product_id: 'another-product' };

test('stage tiles and their ItemList receive the two reviewed captions in the original order', () => {
  const cards = [red, other, silver];
  const result = applyReviewedPerformanceCollectionTitles('PERFORMANCE_COSTUMES', cards);
  assert.deepEqual(result, [
    { ...red, card_title: 'Red Stage Outfit with a Spine-Tail Backpiece' },
    other,
    { ...silver, card_title: 'Silver Go-Go Dancer Outfit with Harness Top and Skirt' },
  ]);
  assert.equal(result[1], other);
  assert.equal(applyReviewedPerformanceCollectionTitles('RAVE_OUTFITS', cards), cards);
});

test('updated source captions and other product identities keep their original data', () => {
  for (const card of [{ ...silver, card_title: 'New source caption' }, { ...red, product_slug: 'different-slug' }, other]) {
    assert.equal(applyReviewedPerformanceCollectionTitles('PERFORMANCE_COSTUMES', [card])[0], card);
  }
});
