export const instant = false;

import type {Metadata} from 'next';
import Link from 'next/link';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {SavedPiecesList} from '@/components/SavedPiecesClient';
import {CustomerAccountPreview} from '@/components/customer/CustomerAccountPreview';
import {customerPreviewConfig,isCustomerReviewPreview} from '@/lib/customer/customerPreviewPolicy';
import {sharedCustomerPreviewConfig} from '@/lib/customer/sharedPreviewPolicy';
import {isSavedLooksEnabled} from '@/lib/customer/savedLooksContract';
import {isAccountDataEnabled} from '@/lib/customer/accountDataContract';

export const metadata:Metadata={
  title:{absolute:'Account | TheFEYA'},
  description:'Your TheFEYA pieces saved in this browser.',
  alternates:{canonical:'/account'},
  robots:{index:false,follow:false},
};

export default function AccountPage(){
  if(isCustomerReviewPreview(process.env))return <main className="visual-commerce-shell relative min-h-screen">
    <Header coutureLogo/>
    <section className="container-feya pt-24 pb-10 lg:pt-28 lg:pb-14"><CustomerAccountPreview configured={Boolean(sharedCustomerPreviewConfig(process.env)||customerPreviewConfig(process.env))} savedLooksEnabled={isSavedLooksEnabled(process.env)} accountDataEnabled={isAccountDataEnabled(process.env)}/></section>
    <Footer/>
  </main>;
  return <main className="visual-commerce-shell relative min-h-screen">
    <Header/>
    <section className="container-feya pt-36 pb-16 lg:pt-44 lg:pb-24">
      <div className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.025)] p-7 lg:p-10">
        <div className="eyebrow-gold">TheFEYA · Your shortlist</div>
        <h1 className="visual-display mt-4 text-[clamp(46px,5.5vw,76px)] font-medium leading-[.94] tracking-[-.045em] text-[#f7f3ec]">Account</h1>
        <p className="mt-6 text-[15px] leading-7 text-[var(--bone-dim)]">
          Customer account sign-in is not active yet. You can save pieces in this browser and place an order as a guest through the Bag without creating an account.
        </p>
        <SavedPiecesList/>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/shop" className="btn-chrome">Shop catalog</Link>
          <Link href="/contact" className="btn-ghost">Contact TheFEYA</Link>
        </div>
      </div>
    </section>
    <Footer/>
  </main>;
}
