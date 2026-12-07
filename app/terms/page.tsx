export const instant = false;

import type {Metadata} from 'next';
import Link from 'next/link';
import {ROMANIAN_TERMS_URL} from '@/lib/romanianMarketInfo';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {getPublicLegalIdentity} from '@/lib/publicLegalIdentity';
import {isSellerOnlinePaymentsEnabled,SELLER_ONLINE_PROVIDER} from '@/lib/sellerOnlineProvider';
import {readPaymentsPublicActive} from '@/lib/payments/publicState';

const CONTACT_EMAIL='manager.feya@gmail.com';

export const metadata:Metadata={
  title:'Terms of Use & Sale',
  description:'TheFEYA website, products, live PayPal checkout, shipping and return conditions.',
  alternates:{canonical:'/terms'},
  // Terms are public for trust/OAuth review, but are not a Search Release owner yet.
  robots:{index:false,follow:true},
};

export default async function TermsPage(){
  const identity=getPublicLegalIdentity();
  // Live once Seller Online payments are activated on thefeya.com (verified live test payment).
  const sellerOnlineEnabled=isSellerOnlinePaymentsEnabled()||await readPaymentsPublicActive();

  return <main className="visual-commerce-shell relative min-h-screen">
    <Header/>
    <section className="container-feya pt-36 pb-14 lg:pt-44 lg:pb-20">
      <div className="max-w-4xl">
        <div className="eyebrow-gold mb-5">TheFEYA · Store terms</div>
        <h1 className="visual-display text-[clamp(48px,6vw,86px)] font-medium leading-[.94] tracking-[-.045em] text-[#f7f3ec]">Terms of Use & Sale</h1>
        <p className="mt-6 max-w-3xl text-[16px] leading-7 text-[#aaa2a0]">
          These terms describe the TheFEYA storefront and the conditions for the currently enabled ordering flow. Product-specific details shown on the selected product page remain part of the product information.
        </p>
      </div>
    </section>

    <section className="container-feya pb-16 lg:pb-24">
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-6 lg:p-7">
          <h2 className="text-bone text-xl">{identity?'Website operator':'Current storefront status'}</h2>
          <div className="mt-4 space-y-2 text-[15px] leading-7 text-[var(--bone-dim)]">
            {identity?<>
              <p>{identity.legalName}, trading as {identity.brandName}</p>
              <p>{identity.address.line1}</p>
              {identity.address.line2?<p>{identity.address.line2}</p>:null}
              <p>{[identity.address.city,identity.address.region,identity.address.postalCode].filter(Boolean).join(', ')}</p>
              <p>{identity.address.country}</p>
              <p className="pt-2">Email: <a className="text-bone hover:text-white" href={`mailto:${identity.contactEmail}`}>{identity.contactEmail}</a></p>
            </>:<>
              <p>TheFEYA is the public brand and studio contact for this catalog website.</p>
              {sellerOnlineEnabled
                ?<p>Online checkout is active. The legal seller of purchases is {SELLER_ONLINE_PROVIDER.legalName}, our authorized payment recipient and logistics partner. Buyers complete payment securely on PayPal&apos;s pages. TheFEYA is the design and production brand.</p>
                :<p>Online checkout and payment processing are not active. No inactive sole-proprietor registration is presented as the current seller, and no payment service is presented as an active transaction party before its integration is confirmed.</p>}
              <p>Storefront contact: <a className="text-bone hover:text-white" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
            </>}
          </div>
        </article>

        <article className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-6 lg:p-7">
          <h2 className="text-bone text-xl">Made-to-order products</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-7 text-[var(--bone-dim)]">
            <p>TheFEYA creates handmade stage, festival, performance and editorial pieces. Materials, included components, available configurations, size options and any displayed price are defined by the current product page and the option selected by the customer.</p>
            <p>Styled photographs may show a complete look. They do not add components that are not included in the selected configuration.</p>
          </div>
        </article>

        <article className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-6 lg:p-7">
          <h2 className="text-bone text-xl">Orders and checkout</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-7 text-[var(--bone-dim)]">
            <p>An online order exists only when checkout is active and the order has been submitted through the enabled ordering flow. The current catalog page or bag interface by itself does not create an online purchase contract.</p>
            <p>Before submission, an activated checkout must identify the transaction party and show the selected configuration, current quoted price, currency, shipping method and the policy versions applicable to the order.</p>
          </div>
        </article>

        <article className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-6 lg:p-7">
          <h2 className="text-bone text-xl">Cancellations, returns and remedies</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-7 text-[var(--bone-dim)]">
            <p>Returns & Exchanges explains how to give notice, return an eligible standard item or report a fault. A standard size, a listed colour or a sale price alone does not make an item personalised. A piece made to your individual measurements may be excluded from change-of-mind withdrawal where permitted by law.</p>
            <p>Nothing in these store terms removes rights that cannot legally be waived under applicable law.</p>
          </div>
          <Link href="/returns" className="btn-ghost mt-5">Returns & exchanges</Link>
        </article>

        <article className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-6 lg:p-7">
          <h2 className="text-bone text-xl">Shipping, customs and event dates</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-7 text-[var(--bone-dim)]">
            <p>Production and delivery estimates, customs responsibilities and event-date limitations are governed by the current Shipping & Delivery policy.</p>
            <p>If a particular delivery date is essential, tell us before ordering. You may have the right to end the contract if an essential deadline is missed or if delivery still has not occurred after an appropriate additional period.</p>
          </div>
          <Link href="/shipping" className="btn-ghost mt-5">Shipping policy</Link>
        </article>

        <article className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-6 lg:p-7">
          <h2 className="text-bone text-xl">Website content and intellectual property</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-7 text-[var(--bone-dim)]">
            <p>TheFEYA product photography, text, graphics, designs and branding are provided for viewing and shopping purposes. They may not be copied, republished or commercially exploited without permission except where applicable law permits.</p>
            <p>Links to third-party services are subject to the terms and privacy practices of those services.</p>
          </div>
        </article>

        {sellerOnlineEnabled?<article className="rounded-xl border border-[rgba(212,178,106,.28)] bg-[rgba(212,178,106,.06)] p-6 lg:p-7 lg:col-span-2">
          <h2 className="text-bone text-xl">Legal seller and payment service</h2>
          <div className="mt-4 space-y-3 text-[15px] leading-7 text-[var(--bone-dim)]">
            <p>Legal seller for orders placed through this checkout: {SELLER_ONLINE_PROVIDER.legalName}. Seller Online expressly confirmed its role as seller, authorized payment recipient and logistics partner for thefeya.com. TheFEYA is the brand that designs, produces and supports the handmade pieces. Seller Online is not described here using an unverified card-network designation.</p>
            <p>Orders are confirmed after PayPal verifies payment. Before paying, the checkout shows the selected items, options, delivery and extras in the selected payment currency. The buyer pays the stated checkout total without an additional tax surcharge from TheFEYA. Seller-Online LLC, as the legal seller, is responsible for determining, recording and remitting applicable sales taxes. Any separately required tax documentation is the seller's responsibility. For orders placed on thefeya.com, the seller covers applicable import duties, import taxes and customs clearance fees. The checkout total is the amount you pay for your order. Card details are entered only on PayPal&apos;s pages.</p>
            <p>{SELLER_ONLINE_PROVIDER.contactAddress.line1}, {SELLER_ONLINE_PROVIDER.contactAddress.city}, {SELLER_ONLINE_PROVIDER.contactAddress.region} {SELLER_ONLINE_PROVIDER.contactAddress.postalCode}, {SELLER_ONLINE_PROVIDER.contactAddress.country}.</p>
            <p>Seller support: <a className="text-bone underline underline-offset-4" href={`mailto:${SELLER_ONLINE_PROVIDER.usOfficeEmail}`}>{SELLER_ONLINE_PROVIDER.usOfficeEmail}</a> · {SELLER_ONLINE_PROVIDER.usOfficePhone}. TheFEYA order and sizing support: <a className="text-bone underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
          </div>
        </article>:<article className="rounded-xl border border-[rgba(212,178,106,.22)] bg-[rgba(212,178,106,.035)] p-6 lg:col-span-2 lg:p-7">
          <h2 className="text-bone text-xl">Planned payment &amp; logistics partner</h2>
          <div className="mt-4 grid gap-5 text-[15px] leading-7 text-[var(--bone-dim)] md:grid-cols-2">
            <div className="space-y-3">
              <p>Seller-Online LLC has confirmed that TheFEYA&apos;s custom website can be connected using its API v2, subject to account onboarding and activation.</p>
              <p>The intended role is authorized payment recipient and logistics partner. <strong className="font-medium text-bone">Online checkout and payment are not active yet.</strong></p>
              <p>This disclosure identifies the payment service partner, not the confirmed legal seller or manufacturer of TheFEYA products. Those transaction details must be confirmed before online sales.</p>
            </div>
            <div>
              <p className="font-medium text-bone">Payment &amp; shipping operator contact</p>
              <address className="mt-2 not-italic">{SELLER_ONLINE_PROVIDER.legalName}<br/>
                {SELLER_ONLINE_PROVIDER.contactAddress.line1}<br/>
                {SELLER_ONLINE_PROVIDER.contactAddress.city}, {SELLER_ONLINE_PROVIDER.contactAddress.region} {SELLER_ONLINE_PROVIDER.contactAddress.postalCode}<br/>
                {SELLER_ONLINE_PROVIDER.contactAddress.country}</address>
              <p className="mt-3">Email: <a className="break-all text-bone underline underline-offset-4 hover:text-white" href={`mailto:${SELLER_ONLINE_PROVIDER.usOfficeEmail}`}>{SELLER_ONLINE_PROVIDER.usOfficeEmail}</a></p>
            </div>
          </div>
        </article>}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/privacy" className="btn-ghost">Privacy</Link>
        <Link href="/contact" className="btn-ghost">Contact</Link>
        <a href={ROMANIAN_TERMS_URL} lang="ro" hrefLang="ro" className="self-center text-sm text-[var(--bone-dim)] underline underline-offset-4">Condiții în limba română</a>
      </div>
    </section>
    <Footer/>
  </main>;
}
