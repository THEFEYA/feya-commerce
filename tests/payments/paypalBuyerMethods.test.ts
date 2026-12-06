import assert from 'node:assert/strict';
import test from 'node:test';
import {openPayPalMethod, type HostedOrder, type PaymentCallbacks, type PayPalWebSdk} from '../../lib/payments/paypalWebSdk.ts';

const order: HostedOrder = {kind: 'redirect', provider_order_id: 'ORDER12345', url: 'https://www.paypal.com/checkoutnow?token=ORDER12345'};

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
