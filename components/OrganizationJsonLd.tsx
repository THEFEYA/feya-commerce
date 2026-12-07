import {getSiteUrl} from '@/lib/siteConfig';
import {FEYA_SOCIAL_PROFILES} from '@/config/socialProfiles';

/**
 * Brand entity for search engines and AI answers (#145, owner 2026-12-07: "все, что нужно по индексации").
 * Rendered only by app/about/layout.tsx (the page describing the organization); PDP and collection
 * pages keep their exact Product/BreadcrumbList/CollectionPage schema sets. Invisible: one JSON-LD block, no UI. Profiles are the ones the Contact page already links to,
 * plus the brand's Etsy shop (seller TheFEYA). No ratings, address or claims beyond Product Truth.
 * Logo: app/icon.png (512×512); Google requires at least 112×112.
 */
export const FEYA_ETSY_SHOP_URL='https://www.etsy.com/shop/TheFEYA';

export function organizationJsonLd(){
  const origin=getSiteUrl().origin;
  return {
    '@context':'https://schema.org',
    '@type':'Organization',
    '@id':`${origin}/#organization`,
    name:'TheFEYA',
    alternateName:['FEYA','The FEYA'],
    url:`${origin}/`,
    logo:{'@type':'ImageObject',url:`${origin}/icon.png`,width:512,height:512},
    description:'Handmade stage, festival and performance costumes, designed and made in Ukraine.',
    sameAs:[...FEYA_SOCIAL_PROFILES.map(profile=>profile.href),FEYA_ETSY_SHOP_URL],
  };
}

export function OrganizationJsonLd(){
  const json=JSON.stringify(organizationJsonLd()).replace(/</g,'\\u003c');
  return <script type="application/ld+json" data-testid="organization-jsonld" dangerouslySetInnerHTML={{__html:json}}/>;
}
