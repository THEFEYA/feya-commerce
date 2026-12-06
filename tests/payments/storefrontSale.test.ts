import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyOwnerReviewedStorefrontCorrections} from '../../lib/storefrontOwnerReviewedCorrections.ts';
import {projectReviewedBonanzaColors} from '../../lib/bonanzaReviewedColorProjection.ts';
import {restoreSourceProvenPurchaseOptions} from '../../lib/storefrontSourceOptionLabels.ts';
import {applyPublishedProductPrices} from '../../lib/storefrontPublishedPrices.ts';
import {applyStorefrontProductSale,applyStorefrontCardSale} from '../../lib/storefrontSalePricing.ts';
import {storefrontSaleMinor} from '../../lib/storefrontSaleMath.ts';
import {optionPrice,optionKey,sortedOptions} from '../../lib/storefront.ts';
import {selectedOptionPrice,selectedPreviousPrice} from '../../lib/storefrontSizePrice.ts';
import type {StorefrontProduct,StorefrontConfiguration} from '../../lib/types.ts';

test('every catalog configuration and size uses 70% of its last saved price, once per unit',()=>{
  const products: StorefrontProduct[] = [1,2].flatMap(part => JSON.parse(readFileSync(
    new URL('../fixtures/approved-product-selectors-20261026-part'+part+'.json',import.meta.url),'utf8')).products);
  assert.equal(products.length,207);
  for (const source of products) {
    const regular = applyPublishedProductPrices(projectReviewedBonanzaColors(
      restoreSourceProvenPurchaseOptions(applyOwnerReviewedStorefrontCorrections(source)), 'detail'));
    const sale = applyStorefrontProductSale(regular);
    assert.deepEqual(applyStorefrontProductSale(sale),sale);
    const originalRows = regular.configurations as StorefrontConfiguration[];
    const discounted = sortedOptions(sale);
    assert.equal(discounted.length,originalRows.length);
    for(const [index,row] of originalRows.entries()){
      const option = discounted.find((candidate,i)=>optionKey(candidate,i)===optionKey(row,index))!;
      assert.ok(option);
      for(const size of [null, ...Object.keys(row.published_size_eur_minor ?? {})]){
        const original=selectedOptionPrice(row,size);
        if(original==null || original<=0)continue;
        const expected=Math.round(Math.round(original*100)*7/10);
        assert.equal(Math.round(selectedOptionPrice(option,size)!*100),expected);
        assert.equal(selectedPreviousPrice(option,size),original);
      }
    }
    const card=applyStorefrontCardSale({...regular,card_display_price_amount:regular.full_set_display_price_amount});
    assert.equal(card.card_display_price_amount ?? null,sale.full_set_display_price_amount ?? null);
    assert.deepEqual(applyStorefrontCardSale(card),card);
  }
  assert.equal(storefrontSaleMinor(50045),35032);
  assert.equal(storefrontSaleMinor(38672),27070);
  assert.equal(optionPrice(null),null);
});
