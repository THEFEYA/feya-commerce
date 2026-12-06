import {connection} from 'next/server';
import {json} from '@/lib/payments/access';
import {isPaidCommerceReleaseApproved} from '@/lib/payments/commerceRelease';
import {loadProviderRuntime, paymentsKillSwitch} from '@/lib/payments/runtime';

/** PayPal's browser SDK uses the public ID of the same installed live app as Orders v2. */
export async function GET() {
  await connection();
  if (!paymentsKillSwitch() && isPaidCommerceReleaseApproved()) {
    try {
      const provider = await loadProviderRuntime();
      if (provider.active && provider.environment === 'live' && provider.engine === 'paypal_checkout'
        && provider.credential_source === 'installer' && /^[\w-]{25,180}$/.test(provider.client_id ?? '')) {
        return json({client_id: provider.client_id});
      }
    } catch { /* The hosted PayPal button uses its independent checkout path. */ }
  }
  return json({client_id: null});
}
