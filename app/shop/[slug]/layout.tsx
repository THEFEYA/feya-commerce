export const instant = false;

import type {ReactNode} from 'react';
import {ProductFaq} from '@/components/ProductFaq';
import {Footer} from '@/components/Footer';
import {isApprovedV13Presentation} from '@/lib/approvedV13Presentation';
import './ownerPdpPolishV2.css';
import {OwnerPdpMobileInfoScope} from '@/components/OwnerPdpMobileInfoToggle';

/** Owner-only presentation wrapper. The original ProductDetailClient + source
 * pins + right-side price/options/media remain byte-frozen; production output
 * is unchanged until a separately approved visual release.
 */
export default function ProductReviewLayout({children}:{children:ReactNode}){
  const review=isApprovedV13Presentation(process.env);
  if(!review)return children;
  return <div className="owner-pdp-polish-v2">
    <OwnerPdpMobileInfoScope>{children}</OwnerPdpMobileInfoScope>
    <ProductFaq/>
    <Footer/>
  </div>;
}
