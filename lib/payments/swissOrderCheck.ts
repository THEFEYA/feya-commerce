import type {PayPalClient} from './paypalRest.ts';

type Receiver = {payee_email: string; payee_merchant_id: string | null; config_version: number};
type Unit = {
  reference_id?: string;
  amount?: {currency_code?: string; value?: string};
  payee?: {email_address?: string; merchant_id?: string};
  payments?: {authorizations?: unknown[]; captures?: unknown[]};
};

/** Verify the amount and receiver by reading back an unapproved PayPal order. */
export async function checkSwissOrder(client: Pick<PayPalClient, 'createOrder' | 'getOrder'>, receiver: Receiver, now = new Date()) {
  const reference = 'feya-chf-receiving-check';
  const result = await client.createOrder({
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: reference,
      description: 'TheFEYA Swiss franc receiving check',
      amount: {currency_code: 'CHF', value: '1.00'},
      payee: {email_address: receiver.payee_email},
    }],
  }, reference + '-' + receiver.config_version + '-' + now.toISOString().slice(0, 10));
  if (typeof result.id !== 'string' || !/^[A-Za-z0-9-]{6,64}$/.test(result.id)) return false;
  const order = await client.getOrder(result.id);
  if (order.id !== result.id || order.intent !== 'CAPTURE' ||
      (order.status !== 'CREATED' && order.status !== 'PAYER_ACTION_REQUIRED') ||
      !Array.isArray(order.purchase_units) || order.purchase_units.length !== 1) return false;
  const unit = order.purchase_units[0] as Unit | null;
  if (!unit || unit.reference_id !== reference || unit.amount?.currency_code !== 'CHF' ||
      unit.amount.value !== '1.00' || unit.payments?.captures?.length || unit.payments?.authorizations?.length) return false;
  const email = unit.payee?.email_address?.toLowerCase();
  const id = unit.payee?.merchant_id;
  if (email && email !== receiver.payee_email.toLowerCase()) return false;
  if (id && receiver.payee_merchant_id && id !== receiver.payee_merchant_id) return false;
  return Boolean(email || (id && id === receiver.payee_merchant_id));
}
