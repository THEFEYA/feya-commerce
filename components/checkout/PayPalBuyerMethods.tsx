'use client';

import {createElement, useEffect, useRef, useState, type MouseEvent} from 'react';
import {loadPayPalWebSdk, openPayPalMethod, type AppleConfig, type AppleProviderSession, type GoogleConfig, type GoogleSession, type HostedOrder, type PayPalWebSdk} from '@/lib/payments/paypalWebSdk';
import {GoogleWalletButton} from './GoogleWalletButton';
import {AppleWalletButton} from './AppleWalletButton';
import type {CheckoutWallet} from '@/lib/payments/checkoutRequest';
import {trackCartStageOnce} from '@/lib/measurementClient';
import type {CartFunnelEvent} from '@/lib/measurementContract';
import type {PaymentCurrency} from '@/lib/payments/marketMoney';
import type {GoogleQuote} from '@/lib/payments/googleWallet';

type Options = {sdk: PayPalWebSdk; clientId: string; total: number; country: string; currency: PaymentCurrency; card: boolean;
  google: {config: GoogleConfig; session: GoogleSession} | null;
  apple: {config: AppleConfig; provider: AppleProviderSession} | null;
  later: {productCode: string; countryCode: string} | null};

export function PayPalBuyerMethods({quote, country, enabled, createOrder, createWalletOrder, approved, cancelled, failed, reset}: {
  quote: GoogleQuote; country: string; enabled: boolean; createOrder: () => Promise<HostedOrder | undefined>;
  createWalletOrder: (wallet: CheckoutWallet) => Promise<string | undefined>; reset: (message?: string) => void;
  approved: (id: string) => void; cancelled: (id?: string) => void; failed: (order?: HostedOrder) => void;
}) {
  const [options, setOptions] = useState<Options | null>(null);
  const busy = useRef(false);
  const [cardOpen, setCardOpen] = useState(false);
  const reported = useRef(new Set<CartFunnelEvent>());
  const total = quote.total_minor;
  const currency = quote.currency ?? 'EUR';
  useEffect(() => {
    let active = true;
    loadPayPalWebSdk().then(async ({sdk, clientId, apple: appleRegistered}) => {
      // PayPal determines buyer location and lender terms. Shipping country can differ.
      const methods = await sdk.findEligibleMethods({currencyCode: currency, amount: (total / 100).toFixed(2)});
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
      if (active) setOptions({sdk, clientId, total, country, currency, google, apple,
        card: methods.isEligible('card') && !!customElements.get('paypal-basic-card-button'),
        later: later?.productCode && later.countryCode && customElements.get('paypal-pay-later-button') ? later : null});
    }).catch(() => { if (active) setOptions(null); });
    return () => { active = false; };
  }, [total, country, currency]);
  if (!options || options.total !== total || options.country !== country || options.currency !== currency || (!options.card && !options.later && !options.google && !options.apple)) return null;

  function choose(method: 'card' | 'paylater', element: HTMLElement) {
    if (!enabled || busy.current || !options) return;
    busy.current = true;
    setCardOpen(method === 'card');
    trackCartStageOnce(method === 'card' ? 'cart_guest_card_open' : 'cart_pay_later_open', reported.current);
    function release() { busy.current = false; setCardOpen(false); }
    void openPayPalMethod(options.sdk, method, createOrder, {
      approved,
      cancelled: id => { release(); cancelled(id); },
      failed: order => {
        release();
        trackCartStageOnce(method === 'card' ? 'cart_guest_card_failed' : 'cart_pay_later_failed', reported.current);
        failed(order);
      },
    }, element);
  }
  // Creating an order disables the other launchers. PayPal's inline billing form
  // lives inside the card container and must still accept keyboard and pointer input.
  const blockLaunchers = !enabled && !cardOpen;
  return <div data-testid="paypal-buyer-methods" inert={blockLaunchers} aria-disabled={blockLaunchers}
    className={'mt-2 grid gap-2' + (blockLaunchers ? ' opacity-60' : '')}>
    {options.card && <div className="grid gap-1">
      <span className="text-[12px] font-medium text-[#51493e]">Debit or credit card</span>
      {cardOpen && <p className="mb-1 text-[12px] leading-5 text-[#51493e]" role="status">Use the billing country registered with your card. You can change it beside Billing address in the PayPal form.</p>}
      {createElement('paypal-basic-card-container', {style: {width:'100%'}},
        createElement('paypal-basic-card-button', {onClick: (event: MouseEvent<HTMLElement>) => choose('card', event.currentTarget), 'data-testid': 'guest-card'}))}
    </div>}
    <div hidden={cardOpen} className={cardOpen ? 'hidden' : 'grid gap-2 empty:hidden'}>
    {options.google && <GoogleWalletButton {...options.google} quote={quote} clientId={options.clientId}
      enabled={enabled} createOrder={()=>createWalletOrder('google_pay')} showReceipt={approved} reset={reset}/>}
    {options.apple && <AppleWalletButton key={currency} {...options.apple} total={total} currency={currency} enabled={enabled}
      createOrder={()=>createWalletOrder('apple_pay')} showReceipt={approved} reset={reset}/>}
    {options.later && createElement('paypal-pay-later-button', {className: 'paypal-white', onClick: (event: MouseEvent<HTMLElement>) => choose('paylater', event.currentTarget), style: {width:'100%'},
      productCode: options.later.productCode, countryCode: options.later.countryCode, 'data-testid': 'pay-later'})}
    </div>
  </div>;
}
