'use client';

import {useEffect, useRef} from 'react';
import {checkoutApi} from '@/lib/payments/checkoutBrowser';
import {confirmGooglePayment, googlePaymentRequest, googleSheetFailure, makeGoogleClient, walletError, type GoogleQuote} from '@/lib/payments/googleWallet';
import type {GoogleConfig, GoogleSession} from '@/lib/payments/paypalWebSdk';
import {trackCartStageOnce} from '@/lib/measurementClient';
import type {CartFunnelEvent} from '@/lib/measurementContract';

type Props = {
  config: GoogleConfig; session: GoogleSession; clientId: string; quote: GoogleQuote; enabled: boolean;
  createOrder: () => Promise<string | undefined>; showReceipt: (id: string) => void; reset: (message?: string) => void;
};

export function GoogleWalletButton(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  useEffect(() => { latest.current = props; });
  const {config, session, clientId, quote} = props;
  const merchantRejected = useRef(false);
  const reported = useRef(new Set<CartFunnelEvent>());
  useEffect(() => {
    let active = true;
    let open = false;
    let order: Promise<string | undefined> | undefined;
    let confirmedId: string | undefined;
    let captureStarted = false;
    const mount = host.current;
    async function setup() {
      if (merchantRejected.current || !config.merchantInfo?.merchantId || !config.allowedPaymentMethods.length) return;
      const request = googlePaymentRequest(config, quote);
      const client = await makeGoogleClient(config.merchantInfo, async data => {
        if (!open || !active || latest.current.quote.total_minor !== quote.total_minor || latest.current.quote.currency !== quote.currency || (!order && !latest.current.enabled))
          return walletError('Please review the current order total in your bag.');
        try {
          order ??= latest.current.createOrder();
          const id = await order;
          if (!id) return walletError('Please review the delivery details and total in your bag.');
          if (!confirmedId) {
            await confirmGooglePayment(session, clientId, id, data.paymentMethodData, quote.currency ?? 'EUR');
            confirmedId = id;
          }
          captureStarted = true;
          const result = await checkoutApi.complete(id);
          if (!result.ok || result.status !== 'paid') {
            trackCartStageOnce('cart_google_pay_failed', reported.current);
            latest.current.showReceipt(id);
            return walletError('Please check your payment status on TheFEYA.');
          }
          return {transactionState: 'SUCCESS'};
        } catch {
          trackCartStageOnce('cart_google_pay_failed', reported.current);
          if (captureStarted && confirmedId) latest.current.showReceipt(confirmedId);
          return walletError('The payment could not be confirmed. Please review your payment method.');
        }
      });
      const ready = await client.isReadyToPay({apiVersion: config.apiVersion, apiVersionMinor: config.apiVersionMinor,
        allowedPaymentMethods: config.allowedPaymentMethods});
      if (!ready.result || !active || !mount) return;
      const button = client.createButton({buttonSizeMode: 'fill', buttonColor: 'black', buttonType: 'plain', buttonRadius: 6, onClick: () => {
        if (!latest.current.enabled || open) return;
        open = true; order = undefined; confirmedId = undefined; captureStarted = false;
        trackCartStageOnce('cart_google_pay_open', reported.current);
        void client.loadPaymentData(request)
          .then(() => { if (confirmedId) latest.current.showReceipt(confirmedId); })
          .catch(async err => {
            if (captureStarted && confirmedId) { latest.current.showReceipt(confirmedId); return; }
            const id = await order?.catch(() => undefined);
            if (id && !confirmedId) await checkoutApi.cancel(id).catch(() => undefined);
            const reason = googleSheetFailure(err);
            if (reason === 'merchant') {
              merchantRejected.current = true;
              mount.replaceChildren();
              trackCartStageOnce('cart_google_pay_merchant_error', reported.current);
            } else if (reason === 'failed') {
              trackCartStageOnce('cart_google_pay_failed', reported.current);
            }
            latest.current.reset(reason === 'cancelled' ? undefined : 'Google Pay is unavailable for this checkout. Choose another payment method.');
          }).finally(() => { open = false; });
      }});
      mount.replaceChildren(button);
    }
    void setup().catch(() => { /* Keep the hosted checkout if Google Pay is unavailable. */ });
    return () => { active = false; mount?.replaceChildren(); };
  }, [config, session, clientId, quote]);
  return <div ref={host} data-testid="google-wallet" className="h-[45px] empty:hidden [&>div]:h-full"/>;
}
