import {minorToDecimal} from './pricing.ts';
import {loadPaymentScript, type GoogleConfig, type GoogleSession} from './paypalWebSdk.ts';
import type {PaymentCurrency} from './marketMoney.ts';
import type {QuoteResult} from './checkoutBrowser.ts';

export type GoogleQuote = NonNullable<QuoteResult['amounts']>;

/** Google requires the order breakdown and total label for PAYMENT_AUTHORIZATION.
 * The acquiring country and signed merchant information come directly from PayPal. */
export function googlePaymentRequest(config: GoogleConfig, quote: GoogleQuote) {
  const entries: [string, number][] = [
    ['Merchandise', quote.merchandise_minor], ['Shipping', quote.shipping_minor],
    ['Remote area delivery', quote.remote_minor], ['Additional packaging', quote.handling_minor],
    ['Finishing touches', quote.extras_minor],
  ];
  if (!Number.isSafeInteger(quote.total_minor) || quote.total_minor <= 0 ||
      entries.some(([, cents]) => !Number.isSafeInteger(cents) || cents < 0) ||
      entries.reduce((sum, [, cents]) => sum + cents, 0) !== quote.total_minor) {
    throw new Error('google_pay_quote_mismatch');
  }
  return {
    apiVersion: config.apiVersion, apiVersionMinor: config.apiVersionMinor,
    merchantInfo: config.merchantInfo, allowedPaymentMethods: config.allowedPaymentMethods,
    callbackIntents: ['PAYMENT_AUTHORIZATION'],
    transactionInfo: {
      countryCode: config.countryCode, currencyCode: quote.currency ?? 'EUR', totalPriceStatus: 'FINAL',
      totalPrice: minorToDecimal(quote.total_minor, quote.currency ?? 'EUR'), totalPriceLabel: 'Total to pay',
      checkoutOption: 'COMPLETE_IMMEDIATE_PURCHASE',
      displayItems: entries.filter(([, cents]) => cents > 0).map(([label, cents]) =>
        ({label, type: 'LINE_ITEM', price: minorToDecimal(cents, quote.currency ?? 'EUR')})),
    },
  };
}

export function googleSheetFailure(error: {statusCode?: string; statusMessage?: string; message?: string} | null) {
  const description = String(error?.statusMessage ?? '') + ' ' + String(error?.message ?? '');
  if (/\bOR_BIBED_06\b/i.test(description) || error?.statusCode === 'MERCHANT_ACCOUNT_ERROR' ||
      error?.statusCode === 'DEVELOPER_ERROR') return 'merchant';
  return error?.statusCode === 'CANCELED' ? 'cancelled' : 'failed';
}

type WalletResponse = {transactionState: 'SUCCESS'} | {transactionState: 'ERROR'; error: {
  intent: 'PAYMENT_AUTHORIZATION'; reason: 'PAYMENT_DATA_INVALID'; message: string;
}};
export type GoogleClient = {
  isReadyToPay: (config: Pick<GoogleConfig, 'apiVersion' | 'apiVersionMinor' | 'allowedPaymentMethods'>) => Promise<{result: boolean}>;
  createButton: (config: {onClick: () => void; buttonSizeMode: 'fill'; buttonColor: 'black'; buttonType: 'plain'; buttonRadius: number}) => HTMLElement;
  loadPaymentData: (data: object) => Promise<unknown>;
};
type WalletGlobals = Window & {
  google?: {payments: {api: {PaymentsClient: new (input: {environment: 'PRODUCTION'; merchantInfo: GoogleConfig['merchantInfo'];
    paymentDataCallbacks: {onPaymentAuthorized: (data: {paymentMethodData: object}) => Promise<WalletResponse>};
  }) => GoogleClient}}};
  feyaPayPalSca?: {Googlepay: () => {initiatePayerAction: (data: {orderId: string}) => Promise<unknown>}};
};

export async function makeGoogleClient(merchantInfo: GoogleConfig['merchantInfo'], authorize: (data: {paymentMethodData: object}) => Promise<WalletResponse>) {
  await loadPaymentScript('https://pay.google.com/gp/p/js/pay.js');
  const api = (window as WalletGlobals).google?.payments.api;
  if (!api) throw new Error('google_pay_unavailable');
  return new api.PaymentsClient({environment: 'PRODUCTION', merchantInfo, paymentDataCallbacks: {onPaymentAuthorized: authorize}});
}

export const walletError = (message: string): WalletResponse => ({
  transactionState: 'ERROR', error: {intent: 'PAYMENT_AUTHORIZATION', reason: 'PAYMENT_DATA_INVALID', message},
});

export async function confirmGooglePayment(session: GoogleSession, clientId: string, orderId: string, data: object, currency: PaymentCurrency = 'EUR') {
  const confirmation = await session.confirmOrder({orderId, paymentMethodData: data});
  if (confirmation.status === 'APPROVED') return;
  if (confirmation.status !== 'PAYER_ACTION_REQUIRED') throw new Error('google_pay_not_approved');
  // PayPal documents initiatePayerAction on its v5 Google Pay component. Only
  // load it for a bank challenge, in a separate namespace from the v6 SDK.
  const namespace = `feyaPayPalSca${currency}` as const;
  await loadPaymentScript('https://www.paypal.com/sdk/js?components=googlepay&currency=' + currency + '&client-id='
    + encodeURIComponent(clientId), namespace);
  const sca = (window as Window & Partial<Record<typeof namespace, WalletGlobals['feyaPayPalSca']>>)[namespace];
  if (!sca) throw new Error('google_pay_challenge_unavailable');
  await sca.Googlepay().initiatePayerAction({orderId});
}
