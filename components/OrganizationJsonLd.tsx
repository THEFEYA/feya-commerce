import {getSiteUrl} from '@/lib/siteConfig';
import {FEYA_SOCIAL_PROFILES} from '@/config/socialProfiles';

/**
 * Brand entity for search engines and AI answers (#145, owner 2026-12-07: "все, что нужно по индексации").
 * Rendered by app/about/layout.tsx and the home page only; PDP and collection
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

/** WebSite entity for the home page: lets Google show "TheFEYA" as the site name. No site-search action: Google retired the sitelinks search box. */
export function websiteJsonLd(){
  const origin=getSiteUrl().origin;
  return {
    '@context':'https://schema.org',
    '@type':'WebSite',
    '@id':`${origin}/#website`,
    name:'TheFEYA',
    alternateName:['FEYA','The FEYA'],
    url:`${origin}/`,
    inLanguage:'en',
    publisher:{'@id':`${origin}/#organization`},
  };
}

function JsonLdScript({data,testId}:{data:unknown;testId:string}){
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  return <script type="application/ld+json" data-testid={testId} dangerouslySetInnerHTML={{__html:json}}/>;
}

export function OrganizationJsonLd(){
  return <JsonLdScript data={organizationJsonLd()} testId="organization-jsonld"/>;
}

/** Home page only (owner approval 2026-12-07 17:17 for the frozen app/page.tsx): Organization + WebSite. */
export function HomeBrandJsonLd(){
  return <>
    <JsonLdScript data={organizationJsonLd()} testId="organization-jsonld"/>
    <JsonLdScript data={websiteJsonLd()} testId="website-jsonld"/>
  </>;
}
