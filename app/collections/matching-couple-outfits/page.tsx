export const instant = false;

import type {Metadata} from 'next';
import {Suspense} from 'react';
import {notFound,redirect} from 'next/navigation';
import Link from 'next/link';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {ShopClient} from '@/components/ShopClient';
import {CollectionTemplateHero} from '@/components/CollectionTemplateHero';
import {CollectionEditorialFaq} from '@/components/CollectionEditorialLooks';
import catalogStyles from '@/components/CollectionTemplateCatalog.module.css';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {getSiteUrl} from '@/lib/siteConfig';
import {editorialCollectionJsonLd,jsonLdScript} from '@/lib/editorialCollectionJsonLd';
import {catalogPageHref,filterShopProducts,parseShopNavigation,SHOP_PAGE_SIZE,shopNavigationNeedsNormalization,shopHrefWithTracking} from '@/lib/shopCatalogNavigation';
import {COUPLES_PATH,COUPLES_TITLE,COUPLES_SEO_TITLE,COUPLES_DESCRIPTION,COUPLES_INTRO,COUPLES_FAQ,buildCouplesLanding} from '@/lib/couplesLanding';

type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};

export async function generateMetadata({searchParams}:Props):Promise<Metadata>{
 const navigation=parseShopNavigation(await searchParams,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
 const path=navigation?catalogPageHref(navigation.page,navigation.filters,COUPLES_PATH):COUPLES_PATH;
 // Robots come only from the ACTIVE Search Release; until a release lists this
 // path the page is noindex. Filtered views are always noindex.
 return {title:COUPLES_SEO_TITLE,description:COUPLES_DESCRIPTION,alternates:{canonical:path},
   robots:navigation&&path===COUPLES_PATH?await releaseRobotsForPath(path):{index:false,follow:true}};
}

export default function CouplesLandingPage(props:Props){
 return <main data-editorial-collection className="visual-commerce-shell relative min-h-screen overflow-x-clip"><Suspense fallback={null}><Header/></Suspense><Suspense fallback={<div className="min-h-screen"/>}><ResolvedCouplesLanding {...props}/></Suspense><Footer/></main>;
}

async function ResolvedCouplesLanding({searchParams}:Props){
 const params=await searchParams;
 const navigation=parseShopNavigation(params,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
 if(!navigation)notFound();
 if(shopNavigationNeedsNormalization(params,navigation))redirect(shopHrefWithTracking(catalogPageHref(navigation.page,navigation.filters,COUPLES_PATH),params));
 const all=await readCachedApprovedStorefrontCatalogV1();
 const model=buildCouplesLanding(all);
 if(!model.products.length||model.tiles.length!==2||!model.portrait)notFound();
 if(navigation.page>Math.max(1,Math.ceil(filterShopProducts(model.products,navigation.filters).length/SHOP_PAGE_SIZE)))notFound();
 const href=catalogPageHref(navigation.page,navigation.filters,COUPLES_PATH);
 const schema=href===COUPLES_PATH?editorialCollectionJsonLd({origin:getSiteUrl().origin,path:COUPLES_PATH,title:COUPLES_TITLE,description:COUPLES_DESCRIPTION,parent:{path:'/collections/festival-outfits',title:'Festival Outfits'},products:filterShopProducts(model.products,navigation.filters),pageSize:SHOP_PAGE_SIZE}):[];
 return <>
  {schema.map((block,index)=><script key={index} type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(block)}/>)}
  <div className="container-feya pt-[76px] pb-3" style={{paddingTop:76,paddingBottom:12}}><nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[.15em] text-bone-dim"><Link href="/">Home</Link> / <Link href="/collections/festival-outfits">Festival Outfits</Link> / Matching Couples</nav></div>
  <CollectionTemplateHero eyebrow="Festival · Couples" title={COUPLES_TITLE} intro={COUPLES_INTRO} tiles={model.tiles} chips={[]} portrait={model.portrait} pairLayout="compact" showCatalogLink={false}/>
  <section id="catalog" className="container-feya scroll-mt-24 pb-2"><h2 className="sr-only">Matching couple festival outfits</h2><div className={catalogStyles.catalog}><ShopClient key={href} products={model.products} embedded catalogPath={COUPLES_PATH} navigation={navigation.page>1?navigation:undefined} initialNavigation={navigation.page===1?navigation:undefined}/></div></section>
  <CollectionEditorialFaq faq={COUPLES_FAQ}/>
 </>;
}
