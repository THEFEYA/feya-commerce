import {SELLER_ONLINE_PROVIDER} from '@/lib/sellerOnlineProvider';

/** Contact for the payment/logistics operator on the public Shipping page. */
export function OwnerSellerOnlinePartnerDetails({live}: {live: boolean}) {
  const op = SELLER_ONLINE_PROVIDER;
  return <details>
    <summary>Payment partner details</summary>
    <p>{op.legalName} {live
      ? 'is our authorized payment recipient and logistics partner.'
      : 'is our designated payment and logistics partner. Online payments on thefeya.com are not active yet.'}</p>
    <address>
      {op.contactAddress.line1}, {op.contactAddress.city}, {op.contactAddress.region} {op.contactAddress.postalCode}, {op.contactAddress.country}<br/>
      <a href={'mailto:' + op.usOfficeEmail}>{op.usOfficeEmail}</a> · <a href="tel:+12678009048">{op.usOfficePhone}</a>
    </address>
    <p>For help with an order or parcel, contact TheFEYA.</p>
  </details>;
}
