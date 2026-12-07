export type PaymentCurrency = 'EUR' | 'CHF' | 'USD' | 'SEK' | 'CAD' | 'MXN' | 'HUF' | 'NZD';
export type DisplayCurrency = PaymentCurrency | 'RON';
export type LocalPriceTotal = {currency: 'RON' | 'SEK' | 'HUF' | 'MXN' | 'NZD'; total_minor: number};

// Retail price release. Source: https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/2026/12/20261204.pdf
// Publish any rate change together with the Merchant files and the checkout.
export const MARKET_PRICE_VERSION = 'eur-base-2026-12-04-v1';
const tenThousandthsPerEuro = {EUR: 10_000, CHF: 9_223, USD: 10_801, SEK: 112_360, CAD: 15_412, RON: 53_496, MXN: 213_902, HUF: 3_696_500, NZD: 20_117} as const;

export function isPaymentCurrency(value: unknown): value is PaymentCurrency {
  return value === 'EUR' || value === 'CHF' || value === 'USD' || value === 'CAD' || value === 'SEK' || value === 'MXN' || value === 'HUF' || value === 'NZD';
}

export function paymentCurrenciesFor(country: string): readonly PaymentCurrency[] {
  if (country === 'CH') return ['CHF'];
  if (country === 'SE') return ['SEK', 'EUR', 'USD'];
  if (country === 'CA') return ['EUR', 'CAD', 'USD'];
  if (country === 'MX') return ['MXN', 'EUR', 'USD'];
  if (country === 'HU') return ['HUF', 'EUR', 'USD'];
  if (country === 'NZ') return ['NZD', 'EUR', 'USD'];
  return ['EUR', 'USD'];
}

export function landingCurrency(country: unknown): PaymentCurrency {
  if (country === 'CH') return 'CHF';
  if (country === 'SE') return 'SEK';
  if (country === 'MX') return 'MXN';
  if (country === 'HU') return 'HUF';
  if (country === 'NZ') return 'NZD';
  return 'EUR';
}

/** Amounts are stored in hundredths. PayPal accepts HUF in whole forints only. */
export function fromEurMinor(eurMinor: number, currency: DisplayCurrency): number {
  const increment = currency === 'HUF' ? 100 : 1;
  const divisor = 10_000 * increment;
  const scaled = eurMinor * tenThousandthsPerEuro[currency] + divisor / 2;
  if (!Number.isSafeInteger(eurMinor) || eurMinor < 0 || !Number.isSafeInteger(scaled)) {
    throw new Error('market_price_invalid');
  }
  return Math.floor(scaled / divisor) * increment;
}

export function marketAmount(eur: number, currency: DisplayCurrency) {
  return fromEurMinor(Math.round(eur * 100), currency) / 100;
}

const formats = new Map<string, Intl.NumberFormat>();
export function formatMinor(minor: number, currency: DisplayCurrency, locale = 'en-IE') {
  const key = locale + '/' + currency;
  let formatter = formats.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {style: 'currency', currency,
      ...(currency === 'HUF' ? {minimumFractionDigits: 0, maximumFractionDigits: 0} : {})});
    formats.set(key, formatter);
  }
  return formatter.format(minor / 100);
}
