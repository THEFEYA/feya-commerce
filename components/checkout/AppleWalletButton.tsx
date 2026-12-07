'use client';

import {useRef, type CSSProperties} from 'react';
import {checkoutApi} from '@/lib/payments/checkoutBrowser';
import type {PaymentCurrency} from '@/lib/payments/marketMoney';
import type {AppleConfig, ApplePayment, AppleProviderSession} from '@/lib/payments/paypalWebSdk';

type Sheet = {
  begin(): void; abort(): void; completeMerchantValidation(session: object): void; completePayment(result: {status: number}): void;
  onvalidatemerchant: (event: {validationURL: string}) => void; onpaymentauthorized: (event: {payment: ApplePayment}) => void;
  oncancel: () => void;
};
type AppleConstructor = {new (version: number, request: object): Sheet; supportsVersion(version: number): boolean;
  canMakePayments(): boolean; STATUS_SUCCESS: number; STATUS_FAILURE: number};

export function AppleWalletButton({config, provider, total, currency, enabled, createOrder, showReceipt, reset}: {
  config: AppleConfig; provider: AppleProviderSession; total: number; currency: PaymentCurrency; enabled: boolean; createOrder: () => Promise<string | undefined>;
  showReceipt: (id: string) => void; reset: (message?: string) => void;
}) {
  const active = useRef(false);
  const Apple = (window as Window & {ApplePaySession?: AppleConstructor}).ApplePaySession;
  if (!Apple?.supportsVersion(4) || !Apple.canMakePayments()) return null;
  function start() {
    if (!Apple || !enabled || active.current) return;
    active.current = true;
    let order: Promise<string | undefined> | undefined;
    let capturing = false;
    try {
      const sheet = new Apple(4, {countryCode: config.merchantCountry, currencyCode: currency,
        merchantCapabilities: config.merchantCapabilities, supportedNetworks: config.supportedNetworks,
        requiredBillingContactFields: ['name', 'postalAddress'], requiredShippingContactFields: [],
        total: {label: 'TheFEYA', amount: (total / 100).toFixed(2), type: 'final'}});
      sheet.onvalidatemerchant = async ({validationURL}) => {
        try {
          const result = await provider.validateMerchant({validationUrl: validationURL, displayName: 'TheFEYA'});
          sheet.completeMerchantValidation(result.merchantSession);
        } catch {sheet.abort(); active.current = false; reset('Apple Pay could not verify the shop. You can continue with PayPal.');}
      };
      sheet.onpaymentauthorized = async ({payment}) => {
        let id: string | undefined;
        try {
          order ??= createOrder();
          id = await order;
          if (!id) throw new Error('order_unavailable');
          await provider.confirmOrder({orderId: id, token: payment.token, billingContact: payment.billingContact,
            shippingContact: payment.shippingContact});
          capturing = true;
          const result = await checkoutApi.complete(id);
          sheet.completePayment({status: result.ok && result.status === 'paid' ? Apple.STATUS_SUCCESS : Apple.STATUS_FAILURE});
          showReceipt(id);
        } catch {
          sheet.completePayment({status: Apple.STATUS_FAILURE});
          if (capturing && id) showReceipt(id);
          else reset('The payment could not be confirmed. Please review your payment method.');
        } finally {active.current = false;}
      };
      sheet.oncancel = () => {active.current = false; reset();};
      sheet.begin();
    } catch {active.current = false; reset('Apple Pay could not open. You can continue with PayPal.');}
  }
  return <button type="button" aria-label="Buy with Apple Pay" disabled={!enabled} onClick={start}
    className="h-11 w-full rounded" style={{WebkitAppearance: '-apple-pay-button', WebkitApplePayButtonType: 'buy',
      WebkitApplePayButtonStyle: 'white'} as CSSProperties}/>;
}
