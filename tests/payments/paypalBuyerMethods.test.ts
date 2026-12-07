import assert from 'node:assert/strict';
import test from 'node:test';
import {openPayPalMethod, type HostedOrder, type PaymentCallbacks, type PayPalWebSdk} from '../../lib/payments/paypalWebSdk.ts';
import {googlePaymentRequest, googleSheetFailure} from '../../lib/payments/googleWallet.ts';

const order: HostedOrder = {kind: 'redirect', provider_order_id: 'ORDER12345', url: 'https://www.paypal.com/checkoutnow?token=ORDER12345'};

test('Google Pay authorization shows the server-priced order, including packaging and custom extras', () => {
  const config = {apiVersion: 2, apiVersionMinor: 0, countryCode: 'US', allowedPaymentMethods: [{}],
    merchantInfo: {merchantId:'merchant', merchantOrigin:'thefeya.com'}};
  const quote = {merchandise_minor:108916, shipping_minor:1900, handling_minor:500, extras_minor:4500,
    remote_minor:0, total_minor:115816};
  const request = googlePaymentRequest(config, quote);
  assert.deepEqual(request.transactionInfo.displayItems.map(i => [i.type, i.price]),
    [['LINE_ITEM','1089.16'], ['LINE_ITEM','19.00'], ['LINE_ITEM','5.00'], ['LINE_ITEM','45.00']]);
  assert.equal(request.transactionInfo.totalPrice, '1158.16');
  assert.equal(request.transactionInfo.totalPriceLabel, 'Total to pay');
  assert.equal(request.transactionInfo.countryCode, 'US');
  assert.equal('countryCode' in request, false);
  assert.equal(request.merchantInfo, config.merchantInfo);
  assert.throws(() => googlePaymentRequest(config, {...quote, total_minor:115817}), /quote_mismatch/);
});

test('a provider integration error is distinct from a shopper closing the Google sheet', () => {
  assert.equal(googleSheetFailure({statusCode:'CANCELED', statusMessage:'[OR_BIBED_06]'}), 'merchant');
  assert.equal(googleSheetFailure({statusCode:'MERCHANT_ACCOUNT_ERROR'}), 'merchant');
  assert.equal(googleSheetFailure({statusCode:'CANCELED'}), 'cancelled');
  assert.equal(googleSheetFailure({statusCode:'BUYER_ACCOUNT_ERROR'}), 'failed');
});

test('native card and Pay Later each use the server order once and accept only its approval', async () => {
  for (const method of ['card', 'paylater'] as const) {
    let created = 0;
    const calls: string[] = [];
    const session = (callbacks: PaymentCallbacks) => ({async start(_options: unknown, pending: Promise<{orderId: string}>) {
      const {orderId} = await pending;
      assert.equal(orderId, order.provider_order_id);
      await callbacks.onApprove({orderId});
      callbacks.onCancel(); // A closed popup after approval must not cancel the order.
    }});
    const sdk = {createPayPalGuestOneTimePaymentSession: async (cb: PaymentCallbacks) => {calls.push('card'); return session(cb);},
      createPayLaterOneTimePaymentSession: (cb: PaymentCallbacks) => {calls.push('paylater'); return session(cb);}} as PayPalWebSdk;
    await openPayPalMethod(sdk, method, async () => {created++; return order;}, {
      approved: id => calls.push(id), cancelled: () => assert.fail('cancelled approval'), failed: () => assert.fail('failed approval'),
    });
    assert.deepEqual(calls, [method, order.provider_order_id]);
    assert.equal(created, 1);
  }
});

test('an unrelated approval falls back to the same hosted order without capture', async () => {
  const sdk = {createPayLaterOneTimePaymentSession: (cb: PaymentCallbacks) => ({
    async start(_options: unknown, created: Promise<{orderId: string}>) {await created; await cb.onApprove({orderId:'OTHER12345'});}
  })} as PayPalWebSdk;
  const failed = Promise.withResolvers<HostedOrder | undefined>();
  await openPayPalMethod(sdk, 'paylater', async () => order, {
    approved: () => assert.fail('approved wrong order'), cancelled: () => assert.fail(), failed: failed.resolve,
  });
  assert.equal(await failed.promise, order);
});
