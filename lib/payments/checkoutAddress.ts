export type CheckoutAddress = {
  country: string; region: string | null; city: string; postal_code: string | null;
  line1: string; line2: string | null;
};

/** Neither Hong Kong nor the United Arab Emirates uses domestic postal codes. */
export function checkoutUsesPostalCode(country: string): boolean {
  return country !== 'HK' && country !== 'AE';
}

/** Old checkout versions collected a code for every destination. */
export function shippingPostalCode(address: CheckoutAddress): string | null {
  return checkoutUsesPostalCode(address.country) ? address.postal_code : null;
}

export function checkoutPostalCodeValid(country: string, value: string): boolean {
  if (country === 'JP') return /^[0-9]{3}-?[0-9]{4}$/.test(value.trim());
  if (country === 'SA') return /^[0-9]{5}$/.test(value.trim());
  return !checkoutUsesPostalCode(country) || Boolean(value.trim());
}

export function saudiShortAddressValid(value: string): boolean {
  return /^[A-Z]{4}[0-9]{4}$/i.test(value.trim());
}
