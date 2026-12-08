export const instant = false;

import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {AccountConcepts,type ConceptVariant} from '@/components/customer/AccountConcepts';
import {isCustomerReviewPreview} from '@/lib/customer/customerPreviewPolicy';
import {SHARED_PREVIEW_PROJECT} from '@/lib/customer/sharedPreviewPolicy';

export const metadata:Metadata={title:{absolute:'Account concepts | TheFEYA'},robots:{index:false,follow:false}};

/** Owner design review only: exists solely on the protected customer review deployment. Demo data. */
export default async function AccountConceptsPage({searchParams}:{searchParams:Promise<{v?:string}>}){
  if(!isCustomerReviewPreview(process.env)||process.env.VERCEL_PROJECT_ID!==SHARED_PREVIEW_PROJECT)notFound();
  const v=(await searchParams).v;
  const variant:ConceptVariant=v==='b'||v==='c'?v:'a';
  return <main className="visual-commerce-shell relative min-h-screen">
    <Header coutureLogo/>
    <section className="container-feya pt-24 pb-10 lg:pt-28 lg:pb-14"><AccountConcepts variant={variant}/></section>
    <Footer/>
  </main>;
}
