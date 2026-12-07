import type {PaymentCurrency} from './marketMoney.ts';
/** Only the public PayPal Web SDK is loaded in the buyer's browser. */
export type HostedOrder = {kind: 'redirect'; url: string; provider_order_id: string};
export type PaymentCallbacks = {
  onApprove: (data: {orderId: string}) => Promise<void>;
  onCancel: () => void;
  onError: () => void;
};

type PaymentSession = {
  start: (options: {presentationMode: 'auto'; targetElement?: HTMLElement}, order: Promise<{orderId: string}>) => Promise<void>;
};
export type EligibleMethods = {
  isEligible: (method: string) => boolean;
  getDetails(method: 'paylater'): {countryCode: string; productCode: string};
  getDetails(method: 'googlepay'): {config: unknown};
  getDetails(method: 'applepay'): {config: AppleConfig};
};
export type AppleConfig = {merchantCountry: string; merchantCapabilities: string[]; supportedNetworks: string[]};
export type ApplePayment = {token: object; billingContact?: object; shippingContact?: object};
export type AppleProviderSession = {
  validateMerchant: (input: {validationUrl: string; displayName: string}) => Promise<{merchantSession: object}>;
  confirmOrder: (input: ApplePayment & {orderId: string}) => Promise<{status?: string}>;
};
export type GoogleConfig = {
  apiVersion: number; apiVersionMinor: number; allowedPaymentMethods: object[]; countryCode: string;
  merchantInfo: {merchantId?: string; [field: string]: unknown};
};
export type GoogleSession = {
  formatConfigForPaymentRequest: (raw: unknown) => GoogleConfig;
  confirmOrder: (data: {orderId: string; paymentMethodData: object}) => Promise<{status: string}>;
};
export type PayPalWebSdk = {
  findEligibleMethods: (options: {currencyCode: PaymentCurrency; amount: string}) => Promise<EligibleMethods>;
  createPayPalGuestOneTimePaymentSession: (callbacks: PaymentCallbacks) => PaymentSession | Promise<PaymentSession>;
  createPayLaterOneTimePaymentSession: (callbacks: PaymentCallbacks) => PaymentSession;
  createGooglePayOneTimePaymentSession: () => GoogleSession;
  createApplePayOneTimePaymentSession: () => AppleProviderSession;
};
type PayPalGlobal = {createInstance: (options: {
  clientId: string; components: string[]; pageType: 'checkout';
}) => Promise<PayPalWebSdk>};

const scripts = new Map<string, Promise<void>>();
export function loadPaymentScript(src: string, namespace?: string): Promise<void> {
  const cached = scripts.get(src);
  if (cached) return cached;
  const work = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    if (namespace) script.dataset.namespace = namespace;
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); scripts.delete(src); reject(new Error('payment_script_unavailable')); };
    document.head.appendChild(script);
  });
  scripts.set(src, work);
  return work;
}
let sdkPromise: Promise<{sdk: PayPalWebSdk; clientId: string; apple: boolean}> | undefined;

export function loadPayPalWebSdk() {
  if (sdkPromise) return sdkPromise;
  sdkPromise = (async () => {
    const response = await fetch('/api/checkout/paypal-browser', {cache: 'no-store', credentials: 'same-origin'});
    const config = await response.json();
    if (!response.ok || typeof config.client_id !== 'string') throw new Error('paypal_browser_unavailable');
    const globals = window as Window & {paypal?: PayPalGlobal};
    if (!globals.paypal?.createInstance) {
      await loadPaymentScript('https://www.paypal.com/web-sdk/v6/core');
    }
    const apple = config.apple_pay_domain === 'thefeya.com' && location.hostname === 'thefeya.com'
      && 'ApplePaySession' in window;
    const components = ['paypal-guest-payments', 'paypal-payments', 'googlepay-payments'];
    if (apple) components.push('applepay-payments');
    const sdk = await globals.paypal!.createInstance({clientId: config.client_id, components, pageType: 'checkout'});
    return {sdk, clientId: config.client_id as string, apple};
  })().catch(error => { sdkPromise = undefined; throw error; });
  return sdkPromise;
}

/** Reuse the existing Orders v2 checkout, amount, order token and verified receipt. */
export async function openPayPalMethod(
  sdk: PayPalWebSdk, method: 'card' | 'paylater', createOrder: () => Promise<HostedOrder | undefined>,
  handlers: {approved: (id: string) => void; cancelled: (id?: string) => void; failed: (order?: HostedOrder) => void},
  targetElement?: HTMLElement,
) {
  let order: HostedOrder | undefined;
  let pending: Promise<{orderId: string}> | undefined;
  let settled = false;
  const callbacks: PaymentCallbacks = {
    onApprove: async ({orderId}) => {
      if (settled) return;
      if (!order || order.provider_order_id !== orderId) { callbacks.onError(); return; }
      settled = true;
      handlers.approved(orderId);
    },
    onCancel: () => {
      if (settled) return;
      settled = true;
      void Promise.resolve(pending).catch(() => undefined).then(() => handlers.cancelled(order?.provider_order_id));
    },
    onError: () => {
      if (settled) return;
      settled = true;
      void Promise.resolve(pending).catch(() => undefined).then(() => handlers.failed(order));
    },
  };
  try {
    const session = method === 'card' ? await sdk.createPayPalGuestOneTimePaymentSession(callbacks)
      : sdk.createPayLaterOneTimePaymentSession(callbacks);
    pending = createOrder().then(result => {
      if (!result) throw new Error('shop_checkout_unavailable');
      order = result;
      return {orderId: result.provider_order_id};
    });
    await session.start({presentationMode: 'auto', ...(method === 'card' ? {targetElement} : {})}, pending);
  } catch { callbacks.onError(); }
}
