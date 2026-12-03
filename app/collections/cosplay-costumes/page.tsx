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
import artStyles from './cosplayOwnerArt.module.css';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {catalogPageHref,filterShopProducts,parseShopNavigation,SHOP_PAGE_SIZE,shopNavigationNeedsNormalization,shopHrefWithTracking} from '@/lib/shopCatalogNavigation';
import {COSPLAY_TITLE,COSPLAY_INTRO,COSPLAY_FAQ,COSPLAY_PREVIEW_PATH,buildCosplayEditorialPreview,cosplayPreviewProducts} from '@/lib/cosplayEditorialPreview';

export const metadata:Metadata={title:'Cosplay Costumes',description:'Original fantasy and cosplay costumes from TheFEYA. Explore sculptural character looks and costume accessories.',robots:{index:false,follow:false},alternates:{canonical:'/shop?event=Cosplay'}};
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};

export default function CosplayPreviewPage(props:Props){
 // Preview only; no Search Release owner, new sitemap or production route.
 if(process.env.VERCEL_ENV!=='preview'&&process.env.NODE_ENV==='production')notFound();
 return <main className={`visual-commerce-shell relative min-h-screen overflow-x-clip ${artStyles.scope}`}><Suspense fallback={null}><Header/></Suspense><Suspense fallback={<div className="min-h-screen"/>}><ResolvedCosplayPreview {...props}/></Suspense><Footer/></main>;
}
async function ResolvedCosplayPreview({searchParams}:Props){
 const params=await searchParams;
 const navigation=parseShopNavigation(params);
 if(!navigation)notFound();
 if(shopNavigationNeedsNormalization(params,navigation))redirect(shopHrefWithTracking(catalogPageHref(navigation.page,navigation.filters,COSPLAY_PREVIEW_PATH),params));
 const all=await readCachedApprovedStorefrontCatalogV1();
 const products=cosplayPreviewProducts(all);
 const model=buildCosplayEditorialPreview(all);
 if(!model||navigation.page>Math.max(1,Math.ceil(filterShopProducts(products,navigation.filters).length/SHOP_PAGE_SIZE)))notFound();
 const href=catalogPageHref(navigation.page,navigation.filters,COSPLAY_PREVIEW_PATH);
 return <>
  <div className="container-feya pt-[76px] pb-3" style={{paddingTop:76,paddingBottom:12}}><nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[.15em] text-bone-dim"><Link href="/">Home</Link> / <Link href="/shop?event=Cosplay">Cosplay</Link> / Costumes</nav></div>
  <CollectionEditorialHero eyebrow="ORIGINAL CHARACTER LOOKS" title={COSPLAY_TITLE} intro={COSPLAY_INTRO} tiles={model.heroTiles} chips={model.chips} heroPhoto={model.heroPhoto}/>
  <section id="catalog" className="container-feya scroll-mt-24 pb-2"><h2 className="sr-only">Shop cosplay costumes</h2><div className={catalogStyles.catalog}><ShopClient key={href} products={products} embedded catalogPath={COSPLAY_PREVIEW_PATH} navigation={navigation.page>1?navigation:undefined} initialNavigation={navigation.page===1?navigation:undefined}/></div></section>
  <CollectionEditorialLooks looks={model.looks}/>
  <div className="container-feya pb-6"><nav className="flex flex-wrap gap-3 text-xs" aria-label="Related collections"><Link href="/collections/costume-headpieces">Costume Headpieces</Link><Link href="/collections/shoulder-armor">Shoulder Armor</Link><Link href="/collections/costume-masks">Costume Masks</Link></nav></div>
  <CollectionEditorialFaq faq={COSPLAY_FAQ}/>
 </>;
}
