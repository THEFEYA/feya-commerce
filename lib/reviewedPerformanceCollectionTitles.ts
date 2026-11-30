type CollectionCard = {
  canonical_product_id: string;
  product_slug: string | null;
  card_title: string | null;
};

const reviewedTitles = new Map([
  ['e46d7064-6d80-42db-b321-beb8bbdccc69', {
    slug: 'silver-gogo-dress-women-s-futuristic-outfit-chrome-skirt-and-top-pole-dance-wear-metallic-dance-costume-showgirl-performance-clothing-4397331078',
    previousTitle: "Silver GoGo Dress, Women's Futuristic Outfit, Chrome Skirt and Top, Pole Dance Wear, Metallic Dance Costume, Showgirl Performance Clothing",
    title: 'Silver Go-Go Dancer Outfit with Harness Top and Skirt',
  }],
  ['f473fb62-0440-473c-a7fb-a52dccafebc6', {
    slug: 'red-burlesque-dress-with-spine-tail-outrageous-costume-showgirl-theme-party-wear-for-women-drag-queen-outfit-fashion-leather-armor-1867311867',
    previousTitle: 'Red Burlesque Dress with Spine-Tail: Outrageous Costume Showgirl, Theme Party Wear for Women, Drag Queen Outfit, Fashion Leather Armor',
    title: 'Red Stage Outfit with a Spine-Tail Backpiece',
  }],
]);

export function applyReviewedPerformanceCollectionTitles<T extends CollectionCard>(collectionCode: string, cards: T[]): T[] {
  if (collectionCode !== 'PERFORMANCE_COSTUMES') return cards;
  return cards.map(card => {
    const review = reviewedTitles.get(card.canonical_product_id);
    if (!review || review.slug !== card.product_slug || review.previousTitle !== card.card_title) return card;
    return { ...card, card_title: review.title };
  });
}
