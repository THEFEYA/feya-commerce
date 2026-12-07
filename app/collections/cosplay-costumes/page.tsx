export const instant = false;

import type {Metadata} from 'next';
import {Suspense} from 'react';
import {notFound,redirect} from 'next/navigation';
import Link from 'next/link';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {ShopClient} from '@/components/ShopClient';
import {CollectionEditorialHero} from '@/components/CollectionEditorialHero';
import {CollectionEditorialLooks,CollectionEditorialFaq} from '@/components/CollectionEditorialLooks';
import {CollectionRelatedLinks} from '@/components/CollectionRelatedLinks';
import catalogStyles from '@/components/CollectionTemplateCatalog.module.css';
import artStyles from './cosplayOwnerArt.module.css';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {getSiteUrl} from '@/lib/siteConfig';
import {editorialCollectionJsonLd,jsonLdScript} from '@/lib/editorialCollectionJsonLd';
import {catalogPageHref,filterShopProducts,parseShopNavigation,SHOP_PAGE_SIZE,shopNavigationNeedsNormalization,shopHrefWithTracking} from '@/lib/shopCatalogNavigation';
import {COSPLAY_TITLE,COSPLAY_INTRO,COSPLAY_FAQ,COSPLAY_PREVIEW_PATH,COSPLAY_RELATED_LINKS,buildCosplayEditorialPreview,cosplayPreviewProducts} from '@/lib/cosplayEditorialPreview';

const DESCRIPTION="Original fantasy and cosplay costumes from TheFEYA. Explore sculptural character looks and costume accessories.";

export async function generateMetadata({searchParams}:Props):Promise<Metadata>{
 const navigation=parseShopNavigation(await searchParams,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
 const path=navigation?catalogPageHref(navigation.page,navigation.filters,COSPLAY_PREVIEW_PATH):COSPLAY_PREVIEW_PATH;
 return {title:COSPLAY_TITLE,description:DESCRIPTION,alternates:{canonical:path},
   robots:navigation&&path===COSPLAY_PREVIEW_PATH?await releaseRobotsForPath(path):{index:false,follow:true}};
}
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};

export default function CosplayPreviewPage(props:Props){
 // Owner-approved editorial landing; active Search Release governs the canonical root.
 return <main data-editorial-collection className={`visual-commerce-shell relative min-h-screen overflow-x-clip ${artStyles.scope}`}><Suspense fallback={null}><Header/></Suspense><Suspense fallback={<div className="min-h-screen"/>}><ResolvedCosplayPreview {...props}/></Suspense><Footer/></main>;
}
async function ResolvedCosplayPreview({searchParams}:Props){
 const params=await searchParams;
 const navigation=parseShopNavigation(params,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
 if(!navigation)notFound();
 if(shopNavigationNeedsNormalization(params,navigation))redirect(shopHrefWithTracking(catalogPageHref(navigation.page,navigation.filters,COSPLAY_PREVIEW_PATH),params));
 const all=await readCachedApprovedStorefrontCatalogV1();
 const products=cosplayPreviewProducts(all);
 const model=buildCosplayEditorialPreview(all);
 if(!model||navigation.page>Math.max(1,Math.ceil(filterShopProducts(products,navigation.filters).length/SHOP_PAGE_SIZE)))notFound();
 const href=catalogPageHref(navigation.page,navigation.filters,COSPLAY_PREVIEW_PATH);
 const schema=href===COSPLAY_PREVIEW_PATH?editorialCollectionJsonLd({origin:getSiteUrl().origin,path:COSPLAY_PREVIEW_PATH,title:COSPLAY_TITLE,description:DESCRIPTION,parent:{"path":"/collections","title":"Collections"},products:filterShopProducts(products,navigation.filters),pageSize:SHOP_PAGE_SIZE}):[];
 return <>
  {schema.map((block,index)=><script key={index} type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(block)}/>)} 
  <div className="container-feya pt-[76px] pb-3" style={{paddingTop:76,paddingBottom:12}}><nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[.15em] text-bone-dim"><Link href="/">Home</Link> / <Link href="/collections">Collections</Link> / Cosplay Costumes</nav></div>
  <CollectionEditorialHero eyebrow="ORIGINAL CHARACTER LOOKS" title={COSPLAY_TITLE} intro={COSPLAY_INTRO} tiles={model.heroTiles} chips={model.chips} heroPhoto={model.heroPhoto} replacePhotoOnHover/>
  <section id="catalog" className="container-feya scroll-mt-24 pb-2"><h2 className="sr-only">Shop cosplay costumes</h2><div className={catalogStyles.catalog}><ShopClient key={href} products={products} embedded catalogPath={COSPLAY_PREVIEW_PATH} navigation={navigation.page>1?navigation:undefined} initialNavigation={navigation.page===1?navigation:undefined}/></div></section>
  <CollectionEditorialLooks looks={model.looks}/>
  <CollectionRelatedLinks links={COSPLAY_RELATED_LINKS} compact/>
  <CollectionEditorialFaq faq={COSPLAY_FAQ}/>
 </>;
}
