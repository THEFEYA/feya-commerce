import type {StorefrontConfiguration, StorefrontProduct} from './types.ts';
import {isFullSetOption, optionPrice} from './storefront.ts';
import {publishedCardConfiguration, publishedSeparateConfigurations} from './storefrontPublishedPrices.ts';
import {storefrontSaleMinor, storefrontPriorMinor} from './storefrontSaleMath.ts';
import {resolveMinimumSeparatePurchaseTotal} from './storefrontPriceComparison.ts';

type PricedCard = Pick<StorefrontProduct,'canonical_product_id'|'currency'|'min_price'|'max_price'> & {
  card_display_price_amount?: number | null;
  full_set_display_price_amount?: number | null;
  storefront_sale_applied?: boolean;
};

function saleAmount(value: number | null | undefined) {
  return value == null ? null : storefrontSaleMinor(Math.round(value * 100)) / 100;
}

/** Applies last, after release prices and merchandising corrections. No database rows are overwritten. */
export function applyStorefrontCardSale<T extends PricedCard>(card: T) {
  if (card.storefront_sale_applied || card.currency !== 'EUR') return card;
  const displayed = card.card_display_price_amount ?? card.full_set_display_price_amount ?? card.max_price ?? card.min_price;
  const reference = displayed == null ? null : storefrontPriorMinor(Math.round(displayed * 100), publishedCardConfiguration(card.canonical_product_id)) / 100;
  return {...card, storefront_sale_applied: true, previous_card_price_amount: displayed, card_compare_at_price_amount: reference,
    min_price: saleAmount(card.min_price), max_price: saleAmount(card.max_price),
    ...('card_display_price_amount' in card ? {card_display_price_amount: saleAmount(card.card_display_price_amount)} : {}),
    ...('full_set_display_price_amount' in card ? {full_set_display_price_amount: saleAmount(card.full_set_display_price_amount)} : {})} as T & Partial<StorefrontProduct>;
}

function applyOptionSale(option: StorefrontConfiguration): StorefrontConfiguration {
  const regular = optionPrice(option);
  if (regular == null || regular <= 0) return option;
  const id = option.configuration_id || option.configuration_price_id;
  const cents = Math.round(regular * 100);
  const sale = storefrontSaleMinor(cents) / 100;
  const prior = storefrontPriorMinor(cents, id) / 100;
  const schedule = option.published_size_eur_minor;
  return {...option, display_price_amount: sale, sale_price_amount: sale, previous_unit_price_amount: regular, compare_at_price_amount: prior,
    discount_percent: prior > sale ? Math.round((1 - sale / prior) * 100) : null,
    ...(schedule ? {
      published_size_eur_minor: Object.fromEntries(Object.entries(schedule).map(([size, value]) => [size, storefrontSaleMinor(value)])),
      regular_size_eur_minor: schedule,
      prior_size_eur_minor: Object.fromEntries(Object.entries(schedule).map(([size, value]) => [size, storefrontPriorMinor(value, id, size)])),
    } : {})};
}

export function applyStorefrontProductSale(product: StorefrontProduct): StorefrontProduct {
  if (product.storefront_sale_applied || product.currency !== 'EUR' || !Array.isArray(product.configurations)) return product;
  const configurations = (product.configurations as StorefrontConfiguration[]).map(applyOptionSale);
  const card = applyStorefrontCardSale(product);
  const full = configurations.find(isFullSetOption);
  const components = publishedSeparateConfigurations(product.canonical_product_id);
  let separate: number | null = null;
  if (product.component_sum_display_price_amount && full) {
    if (components?.length) {
      const byId = new Map(configurations.map(row => [row.configuration_id || row.configuration_price_id, optionPrice(row)]));
      const values = components.map(id => byId.get(id));
      if (values.every((value): value is number => value != null)) separate = values.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100;
    } else {
      separate = resolveMinimumSeparatePurchaseTotal({targetMemberCodes: full.bundle_component_codes,
        candidates: configurations.filter((row,i) => !isFullSetOption(row,i)).map(row => ({
          price: optionPrice(row), memberCodes: row.bundle_component_codes?.length ? row.bundle_component_codes : [row.component_code],
        }))});
    }
  }
  const saving = Math.max(0, Math.round(((separate ?? 0) - (optionPrice(full) ?? 0)) * 100) / 100);
  return {...card, configurations, component_sum_display_price_amount: separate ?? 0,
    full_set_savings_amount: saving, full_set_savings_percent: separate ? Math.round(10000 * saving / separate) / 100 : null};
}
