import {checkoutDeliveryCharges} from './payments/pricing.ts';

/** One selected listing, in EUR cents. The parcel is charged once regardless of quantity. */
export function gbStandardCheckoutMinor(unitMinor: number, quantity: number) {
  const {shipping} = checkoutDeliveryCharges('standard', 'GB', 1);
  return unitMinor * quantity + shipping;
}
