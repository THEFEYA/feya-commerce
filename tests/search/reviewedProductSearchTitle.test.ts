import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { reviewedProductSearchTitle } from '../../lib/storefrontReviewedProductSearchTitle.ts';

const manifest = JSON.parse(readFileSync(new URL('../../config/approved-content-review-bindings.json', import.meta.url), 'utf8'));
const releases = [
  {
    productId: 'df030151-5853-46c1-be89-06f059224a44',
    previous: 'Gold and Black Stage Outfit',
    approved: 'Gold and Black Dance Bodysuit with Leg Covers',
  },
  {
    productId: '51487104-166f-45e0-a528-d8b27a6258d6',
    previous: 'Gold Skirt And Top Set Festival',
    approved: 'Gold Fringe Skirt and Matching Top',
  },
  {
    productId: '596c5ec2-e59e-484f-8f73-89221f2b4171',
    previous: 'Black Harness Outfit for Pride',
    approved: "Men's Black Studded Chest Harness Set for Pride",
  },
  {
    productId: '12111ddc-2364-4861-bd93-4bbc27ae4b28',
    previous: 'Silver Metallic Top and Skirt Set for Stage',
    approved: 'Silver Skirt Set with a Sculpted Top and Pointed Shoulders',
  },
];

for (const {productId, previous, approved} of releases) {
  test(`only the reviewed product receives ${approved}`, () => {
    const changed = [];
    for (const entry of manifest.entries) {
      const product = {
        canonicalProductId: entry.canonical_product_id,
        slug: entry.url_path.slice('/shop/'.length),
        contentHash: entry.content_sha256,
      };
      const title = reviewedProductSearchTitle(product, previous);
      if (title !== previous) {
        assert.equal(title, approved);
        changed.push(product.canonicalProductId);
      }
    }
    assert.deepEqual(changed, [productId]);
  });

  test(`a change in the reviewed source for ${productId} retires the override`, () => {
    const entry = manifest.entries.find((row: {canonical_product_id: string}) => row.canonical_product_id === productId);
    assert.ok(entry);
    const product = {
      canonicalProductId: productId,
      slug: entry.url_path.slice('/shop/'.length),
      contentHash: entry.content_sha256,
    };
    assert.equal(reviewedProductSearchTitle(product, 'Revised source title'), 'Revised source title');
    assert.equal(reviewedProductSearchTitle({...product, slug: 'another-model'}, previous), previous);
    assert.equal(reviewedProductSearchTitle({...product, canonicalProductId: 'another-product'}, previous), previous);
    assert.equal(reviewedProductSearchTitle({...product, contentHash: '0'.repeat(64)}, previous), previous);
  });
}
