import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {checkSwissOrder} from '../../lib/payments/swissOrderCheck.ts';

const receiver = {payee_email: 'merchant@example.test', payee_merchant_id: 'TESTMERCHANT', config_version: 12};
const unit = {
  reference_id: 'feya-chf-receiving-check',
  amount: {currency_code: 'CHF', value: '1.00'},
  payee: {email_address: receiver.payee_email, merchant_id: receiver.payee_merchant_id},
};
const order = {id: 'TESTORDER1234', intent: 'CAPTURE', status: 'CREATED', purchase_units: [unit]};
function provider(readback: Record<string, unknown> = order) {
  return {
    async createOrder() { return {id: order.id}; },
    async getOrder() { return readback; },
  };
}

test('reads an unpaid CHF order for the configured recipient; repeated checks use the same request ID', async () => {
  const methods: string[] = [];
  const requestIds: string[] = [];
  const client = {
    async createOrder(body: unknown, key: string) {
      methods.push('create'); requestIds.push(key);
      assert.deepEqual(body, {intent: 'CAPTURE', purchase_units: [{
        reference_id: unit.reference_id, description: 'TheFEYA Swiss franc receiving check',
        amount: unit.amount, payee: {email_address: receiver.payee_email},
      }]});
      return {id: order.id};
    },
    async getOrder(id: string) { methods.push('get'); assert.equal(id, order.id); return order; },
  };
  for (const hour of ['00:01', '00:02']) {
    assert.equal(await checkSwissOrder(client, receiver, new Date('2026-12-07T' + hour + ':00Z')), true);
  }
  assert.equal(requestIds[0], requestIds[1]);
  assert.deepEqual(methods, ['create', 'get', 'create', 'get']);
});

test('declines wrong or ambiguous amount, currency, receiver and payment state', async () => {
  const suspectUnits = [
    {...unit, amount: {...unit.amount, currency_code: 'EUR'}},
    {...unit, amount: {...unit.amount, value: '10.00'}},
    {...unit, payee: {}},
    {...unit, payee: {...unit.payee, email_address: 'another@example.test'}},
    {...unit, payee: {...unit.payee, merchant_id: 'OTHER'}},
    {...unit, payments: {captures: [{}]}},
    {...unit, payments: {authorizations: [{}]}},
  ];
  for (const candidate of suspectUnits) {
    assert.equal(await checkSwissOrder(provider({...order, purchase_units: [candidate]}), receiver), false);
  }
  for (const changed of [{status: 'APPROVED'}, {id: 'ANOTHERORDER'}, {purchase_units: [unit, unit]}]) {
    assert.equal(await checkSwissOrder(provider({...order, ...changed}), receiver), false);
  }
});

test('handles readback with verified merchant ID only', async () => {
  const readback = {...order, status: 'PAYER_ACTION_REQUIRED', purchase_units: [{...unit, payee: {merchant_id: receiver.payee_merchant_id}}]};
  assert.equal(await checkSwissOrder(provider(readback), receiver), true);
  assert.equal(await checkSwissOrder(provider(readback), {...receiver, payee_merchant_id: null}), false);
});
