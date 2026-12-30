// @ts-nocheck
export const instant = true;

import {publicProductPath} from '@/lib/productPublicPath';
import {sourceProductSlug} from '@/lib/productSourceSlug';
import {landingCurrency} from '@/lib/payments/marketMoney';
import type { Metadata } from 'next';
import { cache, Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Header } from '@/components/Header';
import {CollectionRelatedLinks} from '@/components/CollectionRelatedLinks';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { readProductLandingLinks } from '@/lib/searchProductLandingLinks';
import { getMedia, productTitle } from '@/lib/storefront';
import { readCachedStorefrontProductPresentation } from '@/lib/storefrontProductPresentationServer';
import { readCachedStorefrontProductMetadataV1 } from '@/lib/storefrontProductMetadataServer';
import { reviewedProductSearchTitle } from '@/lib/storefrontReviewedProductSearchTitle';
import { releaseRobotsForPath } from '@/lib/searchReleaseIndexationServer';
import type { StorefrontProduct } from '@/lib/types';
import { readApprovedStorefrontCopy } from '@/lib/seoApprovedStorefrontServer';
import approvedContentManifest from '@/config/approved-content-review-bindings.json';
import { approvedContentReviewMode } from '@/lib/seoApprovedStorefrontPolicy';
import { closedReviewRequested } from '@/lib/searchReviewPresentation';
import type { ApprovedCopyPayload } from '@/lib/seoApprovedContentProjection';
import { readClosedReviewPresentation } from '@/lib/searchReviewPresentationServer';
import { absoluteSiteUrl } from '@/lib/siteConfig';
import { isHybridVisualPreviewDeployment } from '@/lib/ownerPreviewPolicy';
import { projectApprovedOfferSnapshot } from '@/lib/storefrontApprovedOfferProjection';
import {withOwnerApprovedComponentReview} from '@/lib/storefrontDescriptionComponentLabels';
import {readPublishedStorefrontPdpCopy} from '@/lib/seoPublishedPinnedPdpServer';
import { pdpOfferJsonLd } from '@/lib/storefrontOfferJsonLd';
import {resolvePdpLandingSelection, type PdpLandingQuery} from '@/lib/pdpLandingSelection';
import {resolvePdpLandingMedia} from '@/lib/pdpLandingMedia';

type PageProps = { params: Promise<{ slug: string }>; searchParams?:Promise<PdpLandingQuery> };
function canonicalProductUrl(slug: string) {
  return absoluteSiteUrl(publicProductPath(slug));
}

function textValue(product: StorefrontProduct, keys: string[]) {
  const record = product as StorefrontProduct & Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function productDescription(product: StorefrontProduct) {
  return textValue(product, ['meta_description', 'seo_description', 'description_meta', 'description']) || `${productTitle(product)} by TheFEYA, an original handmade design for stage, festival, desert and editorial styling.`;
}

function productImages(product: StorefrontProduct) {
  const mediaUrls = getMedia(product).map((item) => item.url).filter(Boolean);
  const fallbackUrls = [product.primary_image_url, product.secondary_image_url, product.hover_image_url].filter(Boolean);
  return Array.from(new Set([...mediaUrls, ...fallbackUrls]));
}

function productJsonLd(product: StorefrontProduct, slug: string, approvedCopy: ApprovedCopyPayload | null = null) {
  // `offers` is attached by the page only when the PDP is purchasable (see
  // ResolvedProductPage); review-only pages never claim an Offer.
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: approvedCopy?.draft.h1 || productTitle(product),
    description: approvedCopy?.metadata.description || productDescription(product),
    image: productImages(product),
    sku: product.canonical_product_id || slug,
    url: canonicalProductUrl(slug),
    brand: {
      '@type': 'Brand',
      name: 'TheFEYA',
    },
  };
}

function productBreadcrumbJsonLd(product: StorefrontProduct, slug: string, approvedCopy: ApprovedCopyPayload | null = null, parent: { slug: string; title: string } | null = null) {
  // Parent = the product's most specific indexable collection; /shop is a noindex utility page.
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://thefeya.com/' },
      parent
        ? { '@type': 'ListItem', position: 2, name: parent.title, item: absoluteSiteUrl(`/collections/${parent.slug}`) }
        : { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://thefeya.com/shop' },
      {
        '@type': 'ListItem',
        position: 3,
        name: approvedCopy?.draft.h1 || productTitle(product),
        item: canonicalProductUrl(slug),
      },
    ],
  };
}

// One request-scoped source for head, JSON-LD and existing PDP props.
// Only the public Product Truth/detail payload is persistent-cache backed.
// Review/auth overlays stay request-scoped and never enter the shared cache.
const getPresentation = cache(async (slug: string) => {
  const hybridVisualPreview = isHybridVisualPreviewDeployment(process.env);
  const review = hybridVisualPreview ? { status: 'disabled' as const, release: null } : await readClosedReviewPresentation();
  if (review.status === 'blocked') return { product: null, related: [], productCollections: null, approvedCopy: null, approvedOfferSnapshot: null, copyBlocked: true, error: null };
  if (review.status === 'review') {
    const entry = review.release.entries.find(e => e.product.product_slug === slug);
    return { product: entry?.product ?? null, related: [], productCollections: null, approvedCopy: entry?.copy ?? null, approvedOfferSnapshot: null, copyBlocked: !entry, error: null };
  }

  try {
    const result = await readCachedStorefrontProductPresentation(slug);
    const approved = result.product ? await readApprovedStorefrontCopy(result.product) : null;
    const projectedProduct = approved?.status==='published' && result.product
      ? withOwnerApprovedComponentReview(result.product)
      : hybridVisualPreview && result.product && approved?.status==='review'
        ? projectApprovedOfferSnapshot(result.product, approved.offerSnapshot)
        : result.product;
    return {
      ...result,
      product: projectedProduct,
      approvedCopy: approved?.copy ?? null,
      approvedOfferSnapshot: approved?.status === 'review' ? approved.offerSnapshot : null,
      approvedPublicCopy: approved?.status==='published',
      copyBlocked: approved?.status === 'blocked',
    };
  } catch {
    return { product: null, related: [], productCollections: null, approvedCopy: null, approvedOfferSnapshot: null, copyBlocked: false, error: 'Product data is temporarily unavailable.' };
  }
});
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const slug = sourceProductSlug((await params).slug);
  const path=`/shop/${slug}`;
  const publicPath=publicProductPath(slug);
  const protectedReviewMetadata = isHybridVisualPreviewDeployment(process.env)
    || closedReviewRequested(process.env)
    || approvedContentReviewMode(process.env, approvedContentManifest.version) !== 'disabled';

  // Protected review modes intentionally project pinned owner-approved copy and
  // must keep their authenticated/request-scoped source path. Public production
  // uses the slim metadata read model below so search-crawler <head> generation
  // does not depend on the full PDP presentation payload.
  if(protectedReviewMetadata){
    const {product,approvedCopy,copyBlocked}=await getPresentation(slug);
    if(!product||copyBlocked){
      return{
        title:'Product not found | TheFEYA',
        robots:{index:false,follow:true},
      };
    }

    const title=approvedCopy?.metadata.title||productTitle(product);
    const description=approvedCopy?.metadata.description||productDescription(product);
    const images=productImages(product);
    return{
      robots:approvedCopy?{index:false,follow:false}:await releaseRobotsForPath(path),
      title,
      description,
      alternates:{canonical:publicPath},
      openGraph:{
        title,
        description,
        url:publicPath,
        type:'website',
        images:images.slice(0,4),
      },
    };
  }

  const [metadata,robots,sourcePinnedCopy]=await Promise.all([
    readCachedStorefrontProductMetadataV1(slug),
    releaseRobotsForPath(path),
    readPublishedStorefrontPdpCopy(slug),
  ]);

  if(!metadata){
    return{
      title:'Product not found | TheFEYA',
      alternates:{canonical:publicPath},
      robots:{index:false,follow:true},
    };
  }

  const title=sourcePinnedCopy?.copy.metadata.title||metadata.title;
  const description=sourcePinnedCopy?.copy.metadata.description||metadata.description;
  return{
    robots,
    title: reviewedProductSearchTitle(metadata, title),
    description,
    alternates:{canonical:publicPath},
    openGraph:{
      title,
      description,
      url:publicPath,
      type:'website',
      images:metadata.images.slice(0,4),
    },
  };
}

export default function ProductPage(props: PageProps) {
  return <Suspense fallback={<ProductRouteFallback />}>
    <ResolvedProductPage {...props} />
  </Suspense>;
}

function ProductRouteFallback() {
  return <main className="relative min-h-screen">
    <Suspense fallback={null}><Header /></Suspense>
  </main>;
}

async function ResolvedProductPage({ params, searchParams }: PageProps) {
  const slug = sourceProductSlug((await params).slug);
  const { product, related, error, approvedCopy, approvedPublicCopy, copyBlocked, productCollections: cachedProductCollections, breadcrumbCollection } = await getPresentation(slug);
  if (copyBlocked) notFound();
  if (error) return <main className="min-h-screen"><Header /><div className="container-feya pt-40"><div className="glass rounded-xl p-6 text-bone-dim">{error}</div></div></main>;
  if (!product) return <main className="min-h-screen"><Header /><div className="container-feya pt-40"><div className="glass rounded-xl p-6">Product not found. <Link className="text-gold" href="/shop">Back to shop</Link></div></div></main>;

  const allowHybridPreviewCommerce = isHybridVisualPreviewDeployment(process.env);
  // Same rule as the PDP purchase CTA below: review-only copy shows "Preview only".
  const purchasable = !(Boolean(approvedCopy) && !allowHybridPreviewCommerce && !approvedPublicCopy);
  const jsonLd = productJsonLd(product, slug, approvedCopy);
  // Await request-specific choices inside the existing Suspense boundary; the
  // cached product/copy authority and base canonical URL remain query-independent.
  const query = await searchParams || {};
  const marketCurrency = landingCurrency(query.ship_to);
  const landing=resolvePdpLandingSelection(product,query);
  const landingMedia=resolvePdpLandingMedia(product,landing.selection);
  const initialLandingSelection=landingMedia.status==='invalid'?null:landing.selection;
  if(landingMedia.status==='bound'){
    // Same first image as the existing client gallery on this selected visit;
    // ordinary metadata/canonical and the complete source gallery stay intact.
    jsonLd.image=[landingMedia.imageUrl,...productImages(product).filter(url=>url!==landingMedia.imageUrl)];
  }
  const landingKey=initialLandingSelection?JSON.stringify(initialLandingSelection):product.canonical_product_id;
  // The Offer mirrors exactly the configuration and currency-specific price this page
  // preselects and the checkout charges; choose-first pages get a price range.
  const offers = purchasable && landing.status!=='invalid' && landingMedia.status!=='invalid'
    ? pdpOfferJsonLd(product, canonicalProductUrl(slug), initialLandingSelection, marketCurrency) : null;
  if (offers) jsonLd.offers = offers;
  const breadcrumbLd = productBreadcrumbJsonLd(product, slug, approvedCopy, breadcrumbCollection ?? null);
  const productCollections = cachedProductCollections ?? await readProductLandingLinks(String(product.canonical_product_id || ''));
  // This exact Vercel branch is an owner-protected visual storefront review.
  // Keep the immutable approved SEO copy projected, but do not replace the
  // existing cart controls with the generic content-review "Preview only" CTA.
  // Checkout/payment/indexing remain independently disabled by their own gates.

  return <main className="relative min-h-screen">
    <Header />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, '\\u003c') }} />
    <ProductDetailClient key={landingKey} product={product} related={related} draft={approvedCopy?.draft} previewMode={Boolean(approvedCopy) && !allowHybridPreviewCommerce && !approvedPublicCopy} initialLandingSelection={initialLandingSelection} marketCurrency={marketCurrency} romanianPrices={query.ship_to === 'RO'} />
    {productCollections.length ? <CollectionRelatedLinks compact links={productCollections.map(collection => ({
      href: `/collections/${collection.slug}`, anchor: collection.title,
    }))}/> : null}
  </main>;
}

