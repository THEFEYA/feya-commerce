export const instant = false;
import {Suspense} from 'react';
import {connection} from 'next/server';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {OwnerHubSeoText} from '@/components/OwnerHubSeoText';
import {OwnerHubCatalogSkeleton} from '@/components/OwnerHubCatalogSkeleton';
import {OwnerDiscoveryTileStrip} from '@/components/OwnerDiscoveryTileStrip';
import {DiscoveryHubCatalogClient} from '@/components/DiscoveryHubCatalogClient';
import {OWNER_STYLE_HUB_TILES} from '@/config/ownerDiscoveryTilesV8';
import {readStyleHubProducts} from '@/lib/discoveryHubServer';


async function ReviewProducts(){
  await connection();
  // One cached catalogue lookup; availability is not independently refetched.
  const started=Date.now();
  const products=await readStyleHubProducts().catch(()=>null);
  console.info('owner_hub_catalog_timing',JSON.stringify({
    kind:'style',elapsed_ms:Date.now()-started,product_count:products?.length??0,
  }));
  if(!products)return <section className="owner-hub-products py-8 text-[14px] text-[var(--bone-dim)]" role="status">The catalogue is temporarily unavailable. Please try again shortly.</section>;
  return <section id="hub-products" className="owner-hub-products mt-2 scroll-mt-24 border-t border-white/[.08] pb-0 pt-2">
    <DiscoveryHubCatalogClient hubPath="/style" products={products} defaultOpenFilterSections={['Style']}/>
  </section>;
}

export default function OwnerV13StyleHub(){
  return <main className="visual-commerce-shell relative min-h-screen">
    <Header/>
    <section data-storefront-hub-intro className="container-feya pt-20 pb-8 sm:pt-24 lg:pt-24 lg:pb-8">
      <p className="eyebrow-gold mb-4">Style</p>
      <h1 className="visual-display max-w-4xl text-[clamp(32px,3.8vw,50px)] leading-[1.04] tracking-[-.035em] text-[#f7f3ec]">Start from the mood</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-7 text-[var(--bone-dim)]">Browse by style, then refine by piece or color.</p>
      {/* All eight configured style tiles have matching items in the current
          207-product approved catalogue. Stream images immediately instead of
          waiting for a catalog fetch that previously yielded blank 550px. */}
      <div className="mt-4 sm:mt-5"><OwnerDiscoveryTileStrip tiles={OWNER_STYLE_HUB_TILES}/></div>
      <Suspense fallback={<OwnerHubCatalogSkeleton/>}><ReviewProducts/></Suspense>
      <OwnerHubSeoText kind="style"/>
    </section>
    <Footer/>
  </main>;
}
