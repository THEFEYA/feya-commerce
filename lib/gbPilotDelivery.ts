import {checkoutDeliveryCharges} from './payments/pricing.ts';

// Only this photographed full set and its two reviewed sizes are in the GB pilot.
const goldGoddessFullSet = '0693fead-19f6-401e-beaf-6d0d95462e7f';
export const gbBagDestinationKey = 'feya_gb_offer_destination_v1';

export function isGbPilotOffer(destination: unknown, configuration: string | null | undefined, size: string | null | undefined) {
  return destination === 'GB' && configuration === goldGoddessFullSet && (size === 'M' || size === 'XL');
}

/** One selected listing, in EUR cents. The parcel is charged once regardless of quantity. */
export function gbStandardCheckoutMinor(unitMinor: number, quantity: number) {
  const {shipping} = checkoutDeliveryCharges('standard', 'GB', 1);
  return unitMinor * quantity + shipping;
}
