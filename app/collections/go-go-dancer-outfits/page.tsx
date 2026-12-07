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
import catalogStyles from '@/components/CollectionTemplateCatalog.module.css';
import artStyles from './goGoArt.module.css';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {getSiteUrl} from '@/lib/siteConfig';
import {editorialCollectionJsonLd,jsonLdScript} from '@/lib/editorialCollectionJsonLd';
import {catalogPageHref,filterShopProducts,parseShopNavigation,SHOP_PAGE_SIZE,shopNavigationNeedsNormalization,shopHrefWithTracking} from '@/lib/shopCatalogNavigation';
import {GO_GO_TITLE,GO_GO_INTRO,GO_GO_FAQ,GO_GO_PREVIEW_PATH,buildGoGoEditorialPreview,goGoPreviewProducts} from '@/lib/goGoEditorialPreview';

const DESCRIPTION="Explore handmade go-go dancer outfits for club shows and stage performances, including sculptural bodysuits, futuristic costumes and coordinated skirt looks.";

export async function generateMetadata({searchParams}:Props):Promise<Metadata>{
 const navigation=parseShopNavigation(await searchParams,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
 const path=navigation?catalogPageHref(navigation.page,navigation.filters,GO_GO_PREVIEW_PATH):GO_GO_PREVIEW_PATH;
 return {title:GO_GO_TITLE,description:DESCRIPTION,alternates:{canonical:path},
   robots:navigation&&path===GO_GO_PREVIEW_PATH?await releaseRobotsForPath(path):{index:false,follow:true}};
}
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};

export default function GoGoPreviewPage(props:Props){
 // Owner-approved public editorial landing. The active Search Release alone
 // may grant indexation to its canonical root; filtered views remain noindex.
 return <main data-editorial-collection className={`visual-commerce-shell relative min-h-screen overflow-x-clip ${artStyles.scope}`}><Suspense fallback={null}><Header/></Suspense><Suspense fallback={<div className="min-h-screen"/>}><ResolvedGoGoPreview {...props}/></Suspense><Footer/></main>;
}
async function ResolvedGoGoPreview({searchParams}:Props){
 const params=await searchParams;
 const navigation=parseShopNavigation(params,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
 if(!navigation)notFound();
 if(shopNavigationNeedsNormalization(params,navigation))redirect(shopHrefWithTracking(catalogPageHref(navigation.page,navigation.filters,GO_GO_PREVIEW_PATH),params));
 const all=await readCachedApprovedStorefrontCatalogV1();
 const products=goGoPreviewProducts(all);
 const model=buildGoGoEditorialPreview(all);
 if(!model||navigation.page>Math.max(1,Math.ceil(filterShopProducts(products,navigation.filters).length/SHOP_PAGE_SIZE)))notFound();
 const href=catalogPageHref(navigation.page,navigation.filters,GO_GO_PREVIEW_PATH);
 const schema=href===GO_GO_PREVIEW_PATH?editorialCollectionJsonLd({origin:getSiteUrl().origin,path:GO_GO_PREVIEW_PATH,title:GO_GO_TITLE,description:DESCRIPTION,parent:{"path":"/collections/performance-costumes","title":"Stage & Performance"},products:filterShopProducts(products,navigation.filters),pageSize:SHOP_PAGE_SIZE}):[];
 return <>
  {schema.map((block,index)=><script key={index} type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(block)}/>)} 
  <div className="container-feya pt-[76px] pb-3" style={{paddingTop:76,paddingBottom:12}}><nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[.15em] text-bone-dim"><Link href="/">Home</Link> / <Link href="/collections/performance-costumes">Stage &amp; Performance</Link> / Go-Go Dancer</nav></div>
  <CollectionEditorialHero eyebrow="STAGE & PERFORMANCE" title={GO_GO_TITLE} intro={GO_GO_INTRO} tiles={model.heroTiles} chips={model.chips} heroPhoto={model.heroPhoto}/>
  <section id="catalog" className="container-feya scroll-mt-24 pb-2"><h2 className="sr-only">Go-Go Dancer costumes</h2><div className={catalogStyles.catalog}><ShopClient key={href} products={products} embedded catalogPath={GO_GO_PREVIEW_PATH} navigation={navigation.page>1?navigation:undefined} initialNavigation={navigation.page===1?navigation:undefined}/></div></section>
  <CollectionEditorialLooks looks={model.looks}/>
  <CollectionEditorialFaq faq={GO_GO_FAQ}/>
 </>;
}
