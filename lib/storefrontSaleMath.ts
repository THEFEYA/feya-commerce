import prior from '../config/storefrontSalePriorPrices.json' with {type:'json'};

const priorPrices: Record<string, number | Record<string,number>> = prior.priorLowerEurMinor;

export const STOREFRONT_SALE_PERCENT = 30;

/** Product amounts only. Round once per sellable unit, before multiplying by quantity. */
export function storefrontSaleMinor(regular: number) {
  if (!Number.isSafeInteger(regular) || regular < 0) throw new Error('Invalid merchandise price');
  return Math.floor((regular * (100 - STOREFRONT_SALE_PERCENT) + 50) / 100);
}

export function storefrontPriorMinor(regular: number, configurationId?: string | null, size?: string | null) {
  const prior = configurationId ? priorPrices[configurationId] : undefined;
  const amount = typeof prior === 'number' ? prior : prior?.[size || 'default'] ?? prior?.default;
  return amount == null ? regular : Math.min(amount, regular);
}
