import {loadPaymentScript, type GoogleConfig, type GoogleSession} from './paypalWebSdk.ts';

type WalletResponse = {transactionState: 'SUCCESS'} | {transactionState: 'ERROR'; error: {
  intent: 'PAYMENT_AUTHORIZATION'; reason: 'PAYMENT_DATA_INVALID'; message: string;
}};
export type GoogleClient = {
  isReadyToPay: (config: Pick<GoogleConfig, 'apiVersion' | 'apiVersionMinor' | 'allowedPaymentMethods'>) => Promise<{result: boolean}>;
  createButton: (config: {onClick: () => void; buttonSizeMode: 'fill'; buttonColor: 'white'; buttonType: 'plain'}) => HTMLElement;
  loadPaymentData: (data: object) => Promise<unknown>;
};
type WalletGlobals = Window & {
  google?: {payments: {api: {PaymentsClient: new (input: {environment: 'PRODUCTION';
    paymentDataCallbacks: {onPaymentAuthorized: (data: {paymentMethodData: object}) => Promise<WalletResponse>};
  }) => GoogleClient}}};
  feyaPayPalSca?: {Googlepay: () => {initiatePayerAction: (data: {orderId: string}) => Promise<unknown>}};
};

export async function makeGoogleClient(authorize: (data: {paymentMethodData: object}) => Promise<WalletResponse>) {
  await loadPaymentScript('https://pay.google.com/gp/p/js/pay.js');
  const api = (window as WalletGlobals).google?.payments.api;
  if (!api) throw new Error('google_pay_unavailable');
  return new api.PaymentsClient({environment: 'PRODUCTION', paymentDataCallbacks: {onPaymentAuthorized: authorize}});
}

export const walletError = (message: string): WalletResponse => ({
  transactionState: 'ERROR', error: {intent: 'PAYMENT_AUTHORIZATION', reason: 'PAYMENT_DATA_INVALID', message},
});

export async function confirmGooglePayment(session: GoogleSession, clientId: string, orderId: string, data: object) {
  const confirmation = await session.confirmOrder({orderId, paymentMethodData: data});
  if (confirmation.status === 'APPROVED') return;
  if (confirmation.status !== 'PAYER_ACTION_REQUIRED') throw new Error('google_pay_not_approved');
  // PayPal documents initiatePayerAction on its v5 Google Pay component. Only
  // load it for a bank challenge, in a separate namespace from the v6 SDK.
  await loadPaymentScript('https://www.paypal.com/sdk/js?components=googlepay&currency=EUR&client-id='
    + encodeURIComponent(clientId), 'feyaPayPalSca');
  const sca = (window as WalletGlobals).feyaPayPalSca;
  if (!sca) throw new Error('google_pay_challenge_unavailable');
  await sca.Googlepay().initiatePayerAction({orderId});
}
