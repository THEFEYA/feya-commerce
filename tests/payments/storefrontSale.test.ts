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
import {selectedOptionPrice,selectedCompareAtPrice,selectedPreviousPrice} from '../../lib/storefrontSizePrice.ts';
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
        assert.equal(selectedCompareAtPrice(option,size),original);
        assert.equal(option.discount_percent,30);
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

test('full sets compare exact sale prices of their own pieces, including size and quantity', async () => {
  const {compareStorefrontBundle} = await import('../../lib/storefrontBundleComparison.ts');
  const {resolveStorefrontSellableOffer, sellableOfferIncludedLabels} = await import('../../lib/storefrontSellableOffer.ts');
  const catalog: StorefrontProduct[] = [1,2].flatMap(part => JSON.parse(readFileSync(
    new URL('../fixtures/approved-product-selectors-20261026-part'+part+'.json',import.meta.url),'utf8')).products);
  function example(listing: string) {
    const raw = catalog.find(product => product.product_slug?.endsWith(listing))!;
    const p = applyStorefrontProductSale(applyPublishedProductPrices(projectReviewedBonanzaColors(
      restoreSourceProvenPurchaseOptions(applyOwnerReviewedStorefrontCorrections(raw)), 'detail')));
    const options = sortedOptions(p);
    const offer = resolveStorefrontSellableOffer(p);
    const selected = options.find(row => row.is_full_set)!;
    return {offer, options, selected};
  }
  const gold = example('4511817111');
  assert.deepEqual(sellableOfferIncludedLabels(gold.offer, gold.selected), ['Choker','Forearm Bracers','Shoulders','Bicep Armor']);
  assert.deepEqual(compareStorefrontBundle(gold), {savings:57.32, separateTotal:328.02, bestValue:true, basis:'pieces'});
  assert.equal(compareStorefrontBundle({...gold, selected:gold.options.find(row => row.public_label === 'Choker')}), null);
  const silver = example('4367470907');
  assert.deepEqual(compareStorefrontBundle(silver), {savings:59.54, separateTotal:318.78, bestValue:true, basis:'pieces'});
  const options = silver.options.map(row => ({...row, published_size_eur_minor:{M:row.is_full_set ? 12000 : row.is_bundle ? 5200 : 4000}}));
  const selected = options.find(row => row.is_full_set);
  assert.deepEqual(compareStorefrontBundle({...silver, options, selected, size:'M'}), {savings:40, separateTotal:160, bestValue:true, basis:'pieces'});
  assert.equal(compareStorefrontBundle({...silver, options, selected, size:'XS'}), null);
  const missing = options.filter(row => !['Top','Skirt'].includes(String(row.public_label)));
  assert.deepEqual(compareStorefrontBundle({...silver, options:missing, selected, size:'M'}), {savings:12, separateTotal:132, bestValue:true, basis:'options'});
  const cheaperCombination = options.map(row => row.public_label === 'Top + Skirt' ? {...row, published_size_eur_minor:{M:1500}} : row);
  assert.equal(compareStorefrontBundle({...silver, options:cheaperCombination, selected, size:'M'})?.bestValue, false);
  const variants = example('1792447742');
  const totals = variants.options.filter(row => row.is_full_set).map(selected => compareStorefrontBundle({...variants, selected})?.separateTotal);
  assert.deepEqual(totals.sort((a,b) => a! - b!), [263.37,312.81]);
  assert.equal(compareStorefrontBundle(example('1884800699'))?.separateTotal,331.17);
  assert.equal(compareStorefrontBundle(example('1786396925')),null); // the included bracelets are not sold separately
  assert.deepEqual(compareStorefrontBundle(example('1765624488')), {savings:19.11, separateTotal:448.41, bestValue:true, basis:'outfits'});
  const pair = example('4489232697');
  const separatePartnerSizes = pair.options.map(row => row.is_full_set ? row : {...row, published_size_eur_minor:{S:9000,L:12000}});
  assert.equal(compareStorefrontBundle({...pair,options:separatePartnerSizes, womenSize:'S',menSize:'L'})?.separateTotal,210);
});
