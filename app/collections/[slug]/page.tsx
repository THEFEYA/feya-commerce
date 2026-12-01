export const instant = false;

import type {Metadata} from 'next';
import {notFound,redirect} from 'next/navigation';
import {connection} from 'next/server';
import Link from 'next/link';
import Image from 'next/image';
import {Suspense} from 'react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {OwnerCollectionFaqAccordion} from '@/components/OwnerCollectionFaqAccordion';
import {CollectionIntroText} from '@/components/CollectionIntroText';
import {buildCollectionEditTiles,collectionEditTilesWithCover} from '@/lib/collectionEditTiles';
import {isApprovedV13Presentation} from '@/lib/approvedV13Presentation';
import {ShopClient} from '@/components/ShopClient';
import {getSearchLandingCandidate} from '@/config/searchLandingCandidates';
import {readSearchLandingMetadata, readCachedSearchLandingRelease} from '@/lib/searchLandingPageServer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {brandAwareTitle} from '@/lib/pageTitle';
import {
  catalogPageHref,filterShopProducts,parseShopNavigation,shopHrefWithTracking,
  shopNavigationHasFilterState,shopNavigationNeedsNormalization,SHOP_PAGE_SIZE,
} from '@/lib/shopCatalogNavigation';

type CollectionSearchParams=Record<string,string|string[]|undefined>;
type PageProps={params:Promise<{slug:string}>;searchParams:Promise<CollectionSearchParams>};

function jsonLd(value:unknown){
  return {__html:JSON.stringify(value).replace(/</g,'\\u003c')};
}

export async function generateMetadata({params,searchParams}:PageProps):Promise<Metadata>{
  // Search Release activation is mutable runtime governance. Keep the visible
  // collection payload cached, but resolve release-bound metadata after request
  // connection so a production build never freezes a pre/post-activation state.
  await connection();
  const {slug}=await params;
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate)return {title:'Collection not found',robots:{index:false,follow:true}};

  const path=`/collections/${candidate.slug}`;
  const navigation=parseShopNavigation(await searchParams,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
  const canonicalPath=navigation?catalogPageHref(navigation.page,navigation.filters,path):path;
  const [metadata,robots]=await Promise.all([
    readSearchLandingMetadata(slug),
    // Query states are not in the approved release: remain noindex/follow,
    // with their own canonical. Root collection authority stays unchanged.
    releaseRobotsForPath(canonicalPath),
  ]);
  const content=metadata?.content;

  return {
    title:brandAwareTitle(content?.seo_title || candidate.title),
    description:content?.meta_description || candidate.description,
    alternates:{canonical:canonicalPath},
    robots:navigation?robots:{index:false,follow:true},
  };
}

export default async function SearchLandingCandidatePage({params,searchParams}:PageProps){
  const {slug}=await params;
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate||candidate.searchStatus==='hold_noindex')notFound();

  return <Suspense fallback={<CollectionRouteFallback/>}>
    <ResolvedSearchLandingCandidatePage slug={slug} searchParams={searchParams}/>
  </Suspense>;
}

function CollectionRouteFallback(){
  return <main className="visual-commerce-shell relative min-h-screen" aria-busy="true">
    <Suspense fallback={null}><Header/></Suspense>
    <section className="container-feya pt-32 pb-16 lg:pt-40">
      <div className="min-h-[45vh]"/>
    </section>
    <Footer/>
  </main>;
}

async function ResolvedSearchLandingCandidatePage({slug,searchParams}:{slug:string;searchParams:Promise<CollectionSearchParams>}){
  // Request URL state resolves inside Suspense. The governed page version and
  // full collection membership keep the existing shared persistent cache.
  const params=await searchParams;
  const navigation=parseShopNavigation(params,{ignoreUnknownParams:process.env.VERCEL_ENV==='production'});
  if(!navigation)notFound();
  const release=await readCachedSearchLandingRelease(slug);
  if(!release)notFound();

  const {candidate,content,products,breadcrumbs,relatedLinks,membershipCount,holdReason,version,contentHash}=release;
  const facetedProducts=products;
  const isHold=candidate.searchStatus==='hold_noindex';
  if(isHold)notFound();
  const path=`/collections/${candidate.slug}`;
  const filteredProducts=filterShopProducts(products,navigation.filters);
  if(navigation.page>Math.max(1,Math.ceil(filteredProducts.length/SHOP_PAGE_SIZE)))notFound();
  const canonicalPath=catalogPageHref(navigation.page,navigation.filters,path);
  if(shopNavigationNeedsNormalization(params,navigation))redirect(shopHrefWithTracking(canonicalPath,params));
  const strictNavigation=navigation.page>1?navigation:undefined;
  const initialNavigation=strictNavigation?undefined:navigation;
  const utilityState=navigation.page>1||shopNavigationHasFilterState(navigation);
  const listedProducts=utilityState
    ?filteredProducts.slice((navigation.page-1)*SHOP_PAGE_SIZE,navigation.page*SHOP_PAGE_SIZE)
    :products;
  const showSearchPreviewStatus=process.env.VERCEL_ENV!=='production'||process.env.FEYA_SHOW_SEARCH_PREVIEW_STATUS==='true';
  const visualFaqPreview=isApprovedV13Presentation(process.env);
  // Owner-approved layout D (2026-12-01): edits as photo tiles beside the title,
  // their copy and picks below the catalog, so products stay in the first screen.
  const editEntries=content?buildCollectionEditTiles(content.modules,products):[];
  // At most four tiles keep the 2x2 grid beside the title; every module still
  // appears in "Shop by look". Three tiles: the first spans the full row.
  const editTiles=collectionEditTilesWithCover(editEntries).slice(0,4);
  const hasEditTiles=editTiles.length>=2;

  const breadcrumbLd={
    '@context':'https://schema.org',
    '@type':'BreadcrumbList',
    itemListElement:breadcrumbs.map((crumb,index)=>({
      '@type':'ListItem',
      position:index+1,
      name:crumb.label,
      item:crumb.href==='/'?'https://thefeya.com':`https://thefeya.com${crumb.href}`,
    })),
  };

  const collectionLd=!isHold&&content?{
    '@context':'https://schema.org',
    '@type':'CollectionPage',
    name:content.h1,
    description:content.meta_description,
    url:`https://thefeya.com${canonicalPath}`,
    isPartOf:{'@type':'WebSite',name:'TheFEYA',url:'https://thefeya.com'},
    mainEntity:{
      '@type':'ItemList',
      numberOfItems:utilityState?filteredProducts.length:products.length,
      itemListElement:listedProducts.map((product,index)=>({
        '@type':'ListItem',
        position:index+1+(utilityState?(navigation.page-1)*SHOP_PAGE_SIZE:0),
        url:`https://thefeya.com/shop/${product.product_slug || product.canonical_product_id}`,
        name:product.card_title || product.h1 || 'TheFEYA product',
      })),
    },
  }:null;

  return <main className="visual-commerce-shell relative min-h-screen">
    <Header/>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd)}/>
    {collectionLd?<script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(collectionLd)}/>:null}

    <section className="container-feya pt-32 pb-6 lg:pt-40">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[var(--smoke)]">
        {breadcrumbs.map((crumb,index)=>(
          <span key={crumb.href} className="inline-flex items-center gap-2">
            {index>0?<span aria-hidden="true">/</span>:null}
            {index===breadcrumbs.length-1
              ? <span className="text-[var(--bone-dim)]">{crumb.label}</span>
              : <Link href={crumb.href} className="transition-colors hover:text-bone">{crumb.label}</Link>}
          </span>
        ))}
      </nav>
    </section>

    <section className="container-feya pb-8 lg:pb-12">
      <div className={hasEditTiles?'grid gap-6 lg:gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,580px)] xl:items-start xl:gap-12':'max-w-4xl'}>
        <div className="min-w-0">
          <div className="eyebrow-gold mb-4 lg:mb-5">{candidate.eyebrow}</div>
          <h1 className={`visual-display font-medium leading-[.94] tracking-[-.045em] text-[#f7f3ec] ${hasEditTiles?'text-[clamp(40px,5vw,72px)]':'text-[clamp(44px,6vw,86px)]'}`}>{content?.h1 || candidate.title}</h1>
          <CollectionIntroText text={content?.intro || candidate.description}/>

          {content?.chips?.length?<div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible lg:mt-7" aria-label="Collection themes">
            {content.chips.map((chip)=><span key={chip} className="shrink-0 rounded-full border border-[rgba(216,214,211,.18)] px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--bone-dim)]">{chip}</span>)}
          </div>:null}
        </div>

        {hasEditTiles?<nav aria-label="Shop by look" data-testid="collection-edit-tiles" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 xl:grid-cols-2">
          {editTiles.map((tile,index)=>(
            <a key={tile.id} href={`#${tile.id}`} className={`group relative block overflow-hidden rounded-xl border border-white/[.10] bg-[#111117] ${editTiles.length===3&&index===0?'col-span-2 aspect-[8/3] sm:aspect-[8/5] xl:aspect-[32/10]':'aspect-[4/3] sm:aspect-[4/5] xl:aspect-[16/10]'}`}>
              <Image src={tile.imageUrl} alt={tile.imageAlt} fill sizes="(min-width: 1280px) 290px, (min-width: 640px) 25vw, 50vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]" style={{objectPosition:tile.objectPosition}}/>
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent from-35% to-[rgba(7,7,10,.88)]"/>
              <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 lg:inset-x-4 lg:bottom-4">
                <span className="min-w-0">
                  <span className="block text-[9px] uppercase tracking-[0.22em] text-[var(--gold)]">{tile.picks.length} {tile.picks.length===1?'look':'looks'}</span>
                  <span className="product-card-title mt-1 block text-[16px] leading-[1.05] text-bone sm:text-[17px] lg:text-[20px] xl:text-[22px]">{tile.heading}</span>
                </span>
                <span aria-hidden="true" className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(241,236,223,.45)] text-bone transition-colors duration-300 group-hover:border-[var(--gold)] group-hover:bg-[var(--gold)] group-hover:text-[#07070a] lg:flex">→</span>
              </span>
            </a>
          ))}
        </nav>:null}
      </div>
    </section>

    {showSearchPreviewStatus?<section className="container-feya pb-8">
      <div className="rounded-xl border border-[rgba(212,178,106,.24)] bg-[rgba(212,178,106,.055)] p-5 text-[13px] leading-6 text-[var(--bone-dim)]">
        <span className="text-bone">Preview:</span> 
        {`page version v${version} and its immutable product membership are rendered together.`}
        {contentHash?<span className="ml-2 text-[10px] text-[var(--smoke)]">Content {contentHash.slice(0,12)}…</span>:null}
      </div>
    </section>:null}

    {content?<>
      {!hasEditTiles&&editEntries.length?<section className="container-feya pb-6 sm:pb-12 lg:pb-16" aria-labelledby="collection-style-guide-top">
        <div className="eyebrow-gold" id="collection-style-guide-top">Shop by look</div>
        <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-5">
          {editEntries.map((tile)=>(
            <article key={tile.id} id={tile.id} className="scroll-mt-28 rounded-xl border border-white/[.08] bg-[#111117] p-5 lg:p-7">
              <h2 className="product-card-title text-bone text-[24px] leading-[1.1] lg:text-[28px]">{tile.heading}</h2>
              <p className="mt-3 text-[15px] leading-7 text-[var(--bone-dim)]">{tile.body}</p>
              {tile.picks.length?<ul className="mt-5 grid grid-cols-3 gap-2.5 lg:gap-3">
                {tile.picks.map(pick=>(
                  <li key={pick.productId} className="min-w-0">
                    <Link href={`/shop/${pick.slug}`} className="group block">
                      <span className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-[#0b0b10]">
                        {pick.imageUrl?<Image src={pick.imageUrl} alt={pick.imageAlt} fill sizes="(min-width: 1024px) 180px, 30vw" loading="lazy" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"/>:null}
                      </span>
                      <span className="mt-2 block text-[12px] leading-[1.35] text-bone underline-offset-4 group-hover:underline lg:text-[13px]">{pick.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>:null}
            </article>
          ))}
        </div>
      </section>:null}

      <section className="container-feya pb-5 sm:pb-12 lg:pb-16">
        <div data-testid="collection-snapshot-summary" className="mb-4 flex items-end justify-between gap-3 lg:mb-7 lg:items-end lg:gap-4">
          <div>
            <div className="eyebrow-gold">Current collection snapshot</div>
            <h2 className="mt-1 text-[11px] leading-5 tracking-[.12em] uppercase text-[var(--bone-dim)] lg:mt-3 lg:text-2xl lg:normal-case lg:tracking-normal lg:text-bone">{membershipCount} orderable pieces</h2>
          </div>
          <Link href="/shop" data-testid="collection-snapshot-shop-all" className="btn-ghost">Shop all</Link>
        </div>

        {facetedProducts.length
          ? <ShopClient key={canonicalPath} products={facetedProducts} embedded catalogPath={path} navigation={strictNavigation} initialNavigation={initialNavigation}/>
          : <div className="rounded-xl border border-[rgba(216,214,211,.14)] p-6 text-[var(--bone-dim)]">No current release products are present in this immutable membership snapshot.</div>}
      </section>

      {hasEditTiles&&editEntries.length?<section className="container-feya pb-6 sm:pb-12 lg:pb-16" aria-labelledby="collection-style-guide">
        <div className="eyebrow-gold" id="collection-style-guide">Shop by look</div>
        <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-5">
          {editEntries.map((tile)=>(
            <article key={tile.id} id={tile.id} className="scroll-mt-28 rounded-xl border border-white/[.08] bg-[#111117] p-5 lg:p-7">
              <h2 className="product-card-title text-bone text-[24px] leading-[1.1] lg:text-[28px]">{tile.heading}</h2>
              <p className="mt-3 text-[15px] leading-7 text-[var(--bone-dim)]">{tile.body}</p>
              {tile.picks.length?<ul className="mt-5 grid grid-cols-3 gap-2.5 lg:gap-3">
                {tile.picks.map(pick=>(
                  <li key={pick.productId} className="min-w-0">
                    <Link href={`/shop/${pick.slug}`} className="group block">
                      <span className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-[#0b0b10]">
                        {pick.imageUrl?<Image src={pick.imageUrl} alt={pick.imageAlt} fill sizes="(min-width: 1024px) 180px, 30vw" loading="lazy" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"/>:null}
                      </span>
                      <span className="mt-2 block text-[12px] leading-[1.35] text-bone underline-offset-4 group-hover:underline lg:text-[13px]">{pick.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>:null}
            </article>
          ))}
        </div>
      </section>:null}

      <section className="container-feya pb-3 sm:pb-12 lg:pb-16">
        <div className="rounded-xl border border-[rgba(216,214,211,.14)] bg-[rgba(255,255,255,.02)] p-4 sm:p-6 lg:p-8">
          <div className="eyebrow-gold">Explore related collections</div>
          <div data-testid="collection-related-links" className="mt-3 grid grid-cols-2 gap-2 sm:mt-5 sm:flex sm:flex-wrap sm:gap-3">
            {relatedLinks.map((link)=><Link key={link.href} href={link.href} className="btn-ghost">{link.anchor}</Link>)}
          </div>
        </div>
      </section>

      <section className="container-feya pb-5 sm:pb-12 lg:pb-16">
        <div className="rounded-xl border border-[rgba(212,178,106,.22)] bg-[rgba(212,178,106,.04)] p-4 sm:p-6 lg:p-7">
          <div className="eyebrow-gold">Before you order</div>
          <div data-testid="collection-preorder-links" className="mt-3 grid grid-cols-2 gap-2 sm:mt-5 sm:flex sm:flex-wrap sm:gap-3">
            <Link href="/size-guide" className="btn-ghost">Measurements & sizing</Link>
            <Link href="/care" className="btn-ghost">Care & storage</Link>
            <Link href="/shipping" className="btn-ghost">Shipping</Link>
            <Link href="/returns" className="btn-ghost">Returns & exchanges</Link>
            <Link href="/contact" className="btn-ghost">Contact</Link>
          </div>
        </div>
      </section>

      {content.faq.length?<section className={visualFaqPreview
        ? 'container-feya pb-4 lg:pb-6'
        : 'container-feya pb-16 lg:pb-24'}>
        <div className="max-w-4xl">
          <div className="eyebrow-gold">Questions</div>
          {visualFaqPreview?<OwnerCollectionFaqAccordion faq={content.faq}/>:
            <div className="mt-5 divide-y divide-[rgba(216,214,211,.12)] border-y border-[rgba(216,214,211,.12)]">
              {content.faq.map((item)=>(
                <article key={item.q} className="py-6">
                  <h2 className="text-bone text-lg">{item.q}</h2>
                  <p className="mt-3 text-[15px] leading-7 text-[var(--bone-dim)]">{item.a}</p>
                </article>
              ))}
            </div>}
        </div>
      </section>:null}
    </>:null}

    <Footer/>
  </main>;
}
