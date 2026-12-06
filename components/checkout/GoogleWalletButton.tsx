'use client';

import {useEffect, useRef} from 'react';
import {checkoutApi} from '@/lib/payments/checkoutBrowser';
import {confirmGooglePayment, makeGoogleClient, walletError} from '@/lib/payments/googleWallet';
import type {GoogleConfig, GoogleSession} from '@/lib/payments/paypalWebSdk';

type Props = {
  config: GoogleConfig; session: GoogleSession; clientId: string; total: number; enabled: boolean;
  createOrder: () => Promise<string | undefined>; showReceipt: (id: string) => void; reset: (message?: string) => void;
};

export function GoogleWalletButton(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  useEffect(() => { latest.current = props; });
  const {config, session, clientId, total} = props;
  useEffect(() => {
    let active = true;
    let open = false;
    let order: Promise<string | undefined> | undefined;
    let confirmedId: string | undefined;
    let captureStarted = false;
    const mount = host.current;
    async function setup() {
      if (!config.merchantInfo?.merchantId || !config.allowedPaymentMethods.length) return;
      const client = await makeGoogleClient(async data => {
        if (!open || !active || latest.current.total !== total || (!order && !latest.current.enabled))
          return walletError('Please review the current order total in your bag.');
        try {
          order ??= latest.current.createOrder();
          const id = await order;
          if (!id) return walletError('Please review the delivery details and total in your bag.');
          if (!confirmedId) {
            await confirmGooglePayment(session, clientId, id, data.paymentMethodData);
            confirmedId = id;
          }
          captureStarted = true;
          const result = await checkoutApi.complete(id);
          if (!result.ok || result.status !== 'paid') {
            latest.current.showReceipt(id);
            return walletError('Please check your payment status on TheFEYA.');
          }
          return {transactionState: 'SUCCESS'};
        } catch {
          if (captureStarted && confirmedId) latest.current.showReceipt(confirmedId);
          return walletError('The payment could not be confirmed. Please review your payment method.');
        }
      });
      const ready = await client.isReadyToPay({apiVersion: config.apiVersion, apiVersionMinor: config.apiVersionMinor,
        allowedPaymentMethods: config.allowedPaymentMethods});
      if (!ready.result || !active || !mount) return;
      const button = client.createButton({buttonSizeMode: 'fill', buttonColor: 'white', buttonType: 'plain', onClick: () => {
        if (!latest.current.enabled || open) return;
        open = true; order = undefined; confirmedId = undefined; captureStarted = false;
        void client.loadPaymentData({...config, transactionInfo: {currencyCode: 'EUR', countryCode: config.countryCode,
          totalPriceStatus: 'FINAL', totalPrice: (total / 100).toFixed(2)}, callbackIntents: ['PAYMENT_AUTHORIZATION']})
          .then(() => { if (confirmedId) latest.current.showReceipt(confirmedId); })
          .catch(async (err: {statusCode?: string}) => {
            if (captureStarted && confirmedId) { latest.current.showReceipt(confirmedId); return; }
            const id = await order?.catch(() => undefined);
            if (id && !confirmedId) await checkoutApi.cancel(id).catch(() => undefined);
            latest.current.reset(err?.statusCode === 'CANCELED' ? undefined : 'Google Pay could not open. You can continue with PayPal.');
          }).finally(() => { open = false; });
      }});
      mount.replaceChildren(button);
    }
    void setup().catch(() => { /* Keep the hosted checkout if Google Pay is unavailable. */ });
    return () => { active = false; mount?.replaceChildren(); };
  }, [config, session, clientId, total]);
  return <div ref={host} data-testid="google-wallet" className="empty:hidden"/>;
}
