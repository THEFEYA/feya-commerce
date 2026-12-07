export type PaymentCurrency = 'EUR' | 'CHF' | 'USD';

// Retail price release. Source: https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/2026/12/20261204.pdf
// Publish any rate change together with the Merchant files and the checkout.
export const MARKET_PRICE_VERSION = 'eur-base-2026-12-04-v1';
const tenThousandthsPerEuro = {EUR: 10_000, CHF: 9_223, USD: 10_801} as const;

export function isPaymentCurrency(value: unknown): value is PaymentCurrency {
  return value === 'EUR' || value === 'CHF' || value === 'USD';
}

/** Round the unit price once, before multiplying by quantity. All currencies use two decimal places. */
export function fromEurMinor(eurMinor: number, currency: PaymentCurrency): number {
  const scaled = eurMinor * tenThousandthsPerEuro[currency] + 5_000;
  if (!Number.isSafeInteger(eurMinor) || eurMinor < 0 || !Number.isSafeInteger(scaled)) {
    throw new Error('market_price_invalid');
  }
  return Math.floor(scaled / 10_000);
}

export function marketAmount(eur: number, currency: PaymentCurrency) {
  return fromEurMinor(Math.round(eur * 100), currency) / 100;
}

const formats = new Map<string, Intl.NumberFormat>();
export function formatMinor(minor: number, currency: PaymentCurrency, locale = 'en-IE') {
  const key = locale + '/' + currency;
  let formatter = formats.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {style: 'currency', currency});
    formats.set(key, formatter);
  }
  return formatter.format(minor / 100);
}
