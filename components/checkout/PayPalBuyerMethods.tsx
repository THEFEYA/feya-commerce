'use client';

import {createElement, useEffect, useRef, useState, type MouseEvent} from 'react';
import {loadPayPalWebSdk, openPayPalMethod, type AppleConfig, type AppleProviderSession, type GoogleConfig, type GoogleSession, type HostedOrder, type PayPalWebSdk} from '@/lib/payments/paypalWebSdk';
import {GoogleWalletButton} from './GoogleWalletButton';
import {AppleWalletButton} from './AppleWalletButton';
import type {CheckoutWallet} from '@/lib/payments/checkoutRequest';

type Options = {sdk: PayPalWebSdk; clientId: string; total: number; country: string; card: boolean;
  google: {config: GoogleConfig; session: GoogleSession} | null;
  apple: {config: AppleConfig; provider: AppleProviderSession} | null;
  later: {productCode: string; countryCode: string} | null};

export function PayPalBuyerMethods({total, country, enabled, createOrder, createWalletOrder, approved, cancelled, failed, reset}: {
  total: number; country: string; enabled: boolean; createOrder: () => Promise<HostedOrder | undefined>;
  createWalletOrder: (wallet: CheckoutWallet) => Promise<string | undefined>; reset: (message?: string) => void;
  approved: (id: string) => void; cancelled: (id?: string) => void; failed: (order?: HostedOrder) => void;
}) {
  const [options, setOptions] = useState<Options | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    let active = true;
    loadPayPalWebSdk().then(async ({sdk, clientId, apple: appleRegistered}) => {
      // PayPal determines buyer location and lender terms. Shipping country can differ.
      const methods = await sdk.findEligibleMethods({currencyCode: 'EUR', amount: (total / 100).toFixed(2)});
      const later = methods.isEligible('paylater') ? methods.getDetails('paylater') : null;
      let google: Options['google'] = null;
      if (methods.isEligible('googlepay')) {
        try {
          const session = sdk.createGooglePayOneTimePaymentSession();
          const config = session.formatConfigForPaymentRequest(methods.getDetails('googlepay').config);
          if (config?.merchantInfo?.merchantId) google = {session, config};
        } catch { /* The other eligible methods can still be used. */ }
      }
      let apple: Options['apple'] = null;
      if (appleRegistered && methods.isEligible('applepay')) {
        try {
          const config = methods.getDetails('applepay').config;
          if (config?.merchantCountry && config.merchantCapabilities?.length && config.supportedNetworks?.length)
            apple = {config, provider: sdk.createApplePayOneTimePaymentSession()};
        } catch { /* An unsupported Apple device can use the other listed methods. */ }
      }
      if (active) setOptions({sdk, clientId, total, country, google, apple,
        card: methods.isEligible('card') && !!customElements.get('paypal-basic-card-button'),
        later: later?.productCode && later.countryCode && customElements.get('paypal-pay-later-button') ? later : null});
    }).catch(() => { if (active) setOptions(null); });
    return () => { active = false; };
  }, [total, country]);
  if (!options || options.total !== total || options.country !== country || (!options.card && !options.later && !options.google && !options.apple)) return null;

  function choose(method: 'card' | 'paylater', element: HTMLElement) {
    if (!enabled || busy.current || !options) return;
    busy.current = true;
    void openPayPalMethod(options.sdk, method, createOrder, {
      approved,
      cancelled: id => { busy.current = false; cancelled(id); },
      failed: order => { busy.current = false; failed(order); },
    }, element);
  }
  return <div data-testid="paypal-buyer-methods" inert={!enabled} aria-disabled={!enabled}
    className={'mt-2 grid gap-2' + (enabled ? '' : ' opacity-60')}>
    {options.card && <div className="grid gap-1">
      <span className="text-[12px] text-[#c9c1b6]">Debit or credit card</span>
      {createElement('paypal-basic-card-container', {style: {width:'100%'}},
        createElement('paypal-basic-card-button', {onClick: (event: MouseEvent<HTMLElement>) => choose('card', event.currentTarget), 'data-testid': 'guest-card'}))}
    </div>}
    {options.google && <GoogleWalletButton {...options.google} total={total} clientId={options.clientId}
      enabled={enabled} createOrder={()=>createWalletOrder('google_pay')} showReceipt={approved} reset={reset}/>}
    {options.apple && <AppleWalletButton {...options.apple} total={total} enabled={enabled}
      createOrder={()=>createWalletOrder('apple_pay')} showReceipt={approved} reset={reset}/>}
    {options.later && createElement('paypal-pay-later-button', {onClick: (event: MouseEvent<HTMLElement>) => choose('paylater', event.currentTarget), style: {width:'100%'},
      productCode: options.later.productCode, countryCode: options.later.countryCode, 'data-testid': 'pay-later'})}
  </div>;
}
