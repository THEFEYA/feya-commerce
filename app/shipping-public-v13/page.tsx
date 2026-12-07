export const instant = false;

import type {Metadata} from 'next';
import Link from 'next/link';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {readPaymentsPublicActive} from '@/lib/payments/publicState';
import {OwnerSellerOnlinePartnerDetails} from '@/components/OwnerSellerOnlinePartnerDetails';
import {ShippingPlanner} from './ShippingPlanner';
import {TrackingLookup} from './TrackingLookup';
import styles from './shipping.module.css';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Shipping & Payment',
    description: 'TheFEYA handmade production timing, Standard and Express worldwide shipping costs, customs and secure payment partner information.',
    alternates: {canonical:'/shipping'},
    robots: await releaseRobotsForPath('/shipping'),
  };
}

const makingOptions = [
  {name: 'Simple pieces', min: 1, max: 3},
  {name: 'Most designs', min: 3, max: 5},
  {name: 'Complex costumes', min: 5, max: 7},
  {name: 'Exceptional custom pieces', min: 7, max: 14},
];

export default async function ShippingPage() {
  const live = await readPaymentsPublicActive();
  return <div className={styles.shell}>
    <Header coutureLogo/>
    <main className={styles.page}>
      <ShippingPlanner makingOptions={makingOptions} costsCopy={<div className={styles.copy}>
        <p>International orders add €5 for each different design after the first to cover extra packing space. Several sizes or quantities of one design count once.</p>
        <p>Australia, Mexico and New Zealand add €20 per order. Delivery within Ukraine is free with Nova Poshta.</p>
      </div>} payment={<section className={styles.payment} aria-labelledby="shipping-payment">
        <h2 id="shipping-payment">Payment <em>PayPal</em></h2>
        {live
          ? <p>You can check the currency and exact amount in your bag before paying securely with PayPal. You can pay by card without an account when PayPal offers guest checkout.</p>
          : <p>Online checkout is currently unavailable. <Link href="/contact">Contact the studio</Link> about your order.</p>}
        <p>We’re adding more ways to pay. <Link href="/contact">Ask about another method.</Link></p>
        <OwnerSellerOnlinePartnerDetails live={live}/>
      </section>}/>
      <noscript><div className={styles.wrap}><p>Standard Shipping is €19 and takes 10–14 working days after dispatch. Express Shipping is €35 and takes 6–9 working days after dispatch, with priority preparation. Delivery within Ukraine is free with Nova Poshta for any number of designs. See the making time on your product page. Enable JavaScript for calendar dates and a shipping total.</p></div></noscript>
      <section className={styles.tracking + ' ' + styles.wrap} aria-labelledby="tracking-title">
        <div className={styles.trackBar}>
          <h2 id="tracking-title">Tracking <em>&amp; customs</em></h2>
          <p>Use the number from your dispatch email. Results open on 17TRACK.</p>
          <TrackingLookup/>
        </div>
        <div className={styles.faq}>
          <details><summary>Import charges</summary>
            <p>We prepare the export documents and cover applicable import duties, import taxes and customs clearance fees for orders placed on thefeya.com. Your checkout total includes delivery and any extras you choose.</p>
          </details>
          <details><summary>Courier or address changes</summary>
            <p>We regularly ship with Nova Post. The carrier varies by route. To change an address or request a courier, <Link href="/contact">contact the studio</Link> before dispatch.</p>
            <p>17TRACK looks for the carrier automatically. If it finds several matches, use the carrier link from your dispatch email or ask us to confirm the service.</p>
          </details>
          <details><summary>Delayed or damaged parcels</summary>
            <p>Allow a few extra days before your event. If your parcel is late, missing or damaged, <Link href="/contact">contact the studio</Link> with your order number so we can follow up. See <Link href="/returns">Returns &amp; Exchanges</Link> for cancellations and remedies.</p>
            <p>For EU and UK orders, when we arrange the carrier, the seller remains responsible until you or your chosen recipient receives the parcel. For US orders, if we cannot ship on time, we will notify you and offer the choice to accept a delay or cancel for a prompt refund.</p>
          </details>
        </div>
      </section>
    </main>
    <Footer/>
  </div>;
}
