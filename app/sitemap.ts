import {publicSitePath} from '@/lib/productPublicPath';
import type {MetadataRoute} from 'next';
import {isArchivedCollectionPath} from '@/config/collectionArchive';
import {connection} from 'next/server';
import {closedReviewRequested} from '@/lib/searchReviewPresentation';
import {getSiteUrl, isSearchIndexingEnabled} from '@/lib/siteConfig';
import {readActiveSearchReleaseIndexItems} from '@/lib/searchReleaseIndexationServer';
import {readCachedApprovedStorefrontSitemapMediaV1} from '@/lib/storefrontSitemapMediaServer';
import {sitemapProductImages} from '@/lib/sitemapProductImages';
import {reviewedGalleryPhotoUrls} from '@/lib/storefrontReviewedGalleryImageAlts';
import {sitemapLastModified} from '@/lib/sitemapLastModified';

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  // ACTIVE Search Release is mutable governance state; keep the sitemap request-time
  // until the release-activation invalidation path is explicitly cache-bound later.
  await connection();
  if(closedReviewRequested(process.env)||!isSearchIndexingEnabled())return[];

  const {release,items:releaseItems}=await readActiveSearchReleaseIndexItems();
  const items=releaseItems.filter(item=>!isArchivedCollectionPath(item.path));
  if(!release||!items.length)return[];

  const origin=getSiteUrl().origin;
  const seen=new Set<string>();
  const entries=items.map((item)=>{
    if(seen.has(item.path))throw new Error('Duplicate path in active search release');
    seen.add(item.path);
    // Documented release date only (lib/sitemapLastModified.ts), never an operational timestamp.
    const lastModified=sitemapLastModified(item.path);
    const url=new URL(publicSitePath(item.path),origin).toString();
    return lastModified?{url,lastModified}:{url};
  });

  // One cached media-only read of the existing approved projection, intersected
  // with exact reviewed photo bindings; never a 207-PDP query fan-out. ACTIVE
  // release membership remains request-time authority for every page URL.
  if(!items.some(item=>item.path.startsWith('/shop/')))return entries;
  try{
    const images=sitemapProductImages(await readCachedApprovedStorefrontSitemapMediaV1(),
      product=>reviewedGalleryPhotoUrls(product,product.source_draft_id));
    return entries.map((entry,index)=>{
      const productImages=images.get(items[index].path);
      return productImages?{...entry,images:productImages}:entry;
    });
  }catch{
    // Images are optional enrichment. Keep the complete governed URL sitemap
    // available if its independent public-card/media source is unavailable.
    console.warn('feya_sitemap_images_unavailable_v1');
    return entries;
  }
}
