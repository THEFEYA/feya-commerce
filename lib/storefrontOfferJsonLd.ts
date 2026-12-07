import {landingCurrency, marketAmount, type PaymentCurrency} from './payments/marketMoney.ts';
import type { StorefrontProduct } from './types.ts';
import {selectedOptionPrice} from './storefrontSizePrice.ts';
import { isFullSetOption, optionKey, optionPrice, sortedOptions } from './storefront.ts';
import { verifiedColorPriceRows } from './bonanzaColorPriceExceptions.ts';
import { colorChoiceLabel } from './bonanzaColorChoices.ts';
import {pdpLandingParams, resolvePdpLandingSelection, type PdpLandingSelection} from './pdpLandingSelection.ts';
import {resolvePdpLandingMedia} from './pdpLandingMedia.ts';

/**
 * Offer markup for a PDP, derived from the same option list and the same
 * initial-selection rule as `ProductDetailClient` (verified photographed color
 * for the three color-priced products, otherwise Full Set or the single option).
 * The price is therefore exactly the
 * price the server-rendered page shows and the checkout charges for that
 * configuration (`optionPrice`, EUR).
 *
 * - A page that preselects one configuration gets a single `Offer` (Google
 *   merchant listings require `Offer`, not `AggregateOffer`).
 * - A page that asks the buyer to choose first (no Full Set, several options,
 *   or no verified price for the photographed color) gets an `AggregateOffer` low/high range
 *   so no specific price is claimed for an unselected variant.
 * - Made-to-order pieces are orderable now and ship within the published
 *   3–5 business-day handling time, so availability is InStock (Google
 *   availability spec; matches the Merchant Center feed).
 */
export type PdpOfferJsonLd =
  | {
      '@type': 'Offer';
      url: string;
      price: string;
      priceCurrency: PaymentCurrency;
      availability: 'https://schema.org/InStock';
      itemCondition: 'https://schema.org/NewCondition';
      sku?: string;
    }
  | {
      '@type': 'AggregateOffer';
      url: string;
      lowPrice: string;
      highPrice: string;
      offerCount: number;
      priceCurrency: PaymentCurrency;
      availability: 'https://schema.org/InStock';
      itemCondition: 'https://schema.org/NewCondition';
    };

function money(amount: number) {
  return (Math.round(amount * 100) / 100).toFixed(2);
}

function positive(amount: number | null | undefined): amount is number {
  return typeof amount === 'number' && Number.isFinite(amount) && amount > 0;
}

export function pdpOfferJsonLd(product: StorefrontProduct, url: string, landingSelection:PdpLandingSelection|null=null, currency: PaymentCurrency = landingCurrency(landingSelection?.deliveryCountry)): PdpOfferJsonLd | null {
  if (String(product.currency || 'EUR').toUpperCase() !== 'EUR') return null;
  const options = sortedOptions(product);
  const id = String(product.canonical_product_id || '');
  const pricedColors = verifiedColorPriceRows(id, options);
  // Mirror the existing initial selection in ProductDetailClient. A different
  // color's cheaper price must never replace the photographed color's quote.
  const photographedPriceRow = pricedColors?.find(option =>
    option.configuration_color?.toLowerCase() === colorChoiceLabel(product.default_color_choice || '').toLowerCase()
  ) || null;

  const full = options.find((option, index) => isFullSetOption(option, index));
  const landing=landingSelection?resolvePdpLandingSelection(product,pdpLandingParams(landingSelection)):null;
  if(landing&&landing.status!=='selected')return null;
  if(landing?.selection&&resolvePdpLandingMedia(product,landing.selection).status==='invalid')return null;
  const countryForCurrency: Partial<Record<PaymentCurrency, string>> = {CHF:'CH', SEK:'SE', MXN:'MX', HUF:'HU', NZD:'NZ'};
  const defaultMarket = countryForCurrency[currency];
  const offerUrl=landing?.selection
    ? url.split('?')[0]+'?'+new URLSearchParams(pdpLandingParams(landing.selection)).toString() : defaultMarket ? url.split('?')[0] + '?ship_to=' + defaultMarket : url;
  const preselected = landing?.selection
    ? options.find((o,i)=>optionKey(o,i)===landing.selection!.configurationId)
    : pricedColors !== null ? photographedPriceRow : (full || (options.length === 1 ? options[0] : null));
  const preselectedPrice = selectedOptionPrice(preselected,landing?.selection?.size||product.published_reference_size);
  if (preselected && positive(preselectedPrice)) {
    return {
      '@type': 'Offer',
      url:offerUrl,
      price: money(marketAmount(preselectedPrice, currency)),
      priceCurrency: currency,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      sku: optionKey(preselected, options.indexOf(preselected)),
    };
  }

  const prices = (pricedColors ?? options).flatMap(option=> option.published_size_eur_minor
    ? Object.entries(option.published_size_eur_minor).filter(([size])=>size!=='Custom').map(([,amount])=>amount/100)
    : [optionPrice(option)]).filter(positive);
  if (!prices.length) return null;
  return {
    '@type': 'AggregateOffer',
    url: offerUrl,
    lowPrice: money(marketAmount(Math.min(...prices), currency)),
    highPrice: money(marketAmount(Math.max(...prices), currency)),
    offerCount: prices.length,
    priceCurrency: currency,
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
  };
}
