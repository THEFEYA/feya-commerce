import 'server-only';
import {isArchivedCollectionPath} from '../config/collectionArchive.ts';
import {CARNIVAL_PATH, carnivalPreviewProductIds} from './carnivalLook.ts';
import {isMensRaveProduct} from './mensRaveLook.ts';
import {isStagePerformanceProduct, stagePerformanceFacets} from './stagePerformanceLook.ts';
import {applyPublishedCardPrices} from './storefrontPublishedPrices.ts';
import {cache} from 'react';
import {readCachedApprovedStorefrontCatalogV1} from '@/lib/storefrontCatalogCacheServer';
import {readCachedStorefrontProductMetadataV1} from '@/lib/storefrontProductMetadataServer';
import {applyReviewedDanceCostumeCard, danceCostumeReview} from './storefrontReviewedDanceCostume.ts';
import {applyReviewedPerformanceCollectionTitles} from './reviewedPerformanceCollectionTitles.ts';
import {applyReviewedProductNamingCollectionCard} from './storefrontReviewedProductNaming.ts';
import {cacheLife, cacheTag} from 'next/cache';
import type {StorefrontProduct} from '@/lib/types';
import {getSupabaseServiceRoleClient} from '@/lib/supabaseAdmin';
import {COLLECTION_FAST_VIEW,COLLECTION_FAST_SELECT,COLLECTION_SNAPSHOT_READER} from '@/lib/collectionCardFastReadModel';
import {getSearchLandingCandidate, type SearchLandingCandidate} from '@/config/searchLandingCandidates';
import {readSearchReleasePathState} from '@/lib/searchReleaseIndexationServer';
import {attachStorefrontFacets} from '@/lib/storefrontFacetsServer';
import {STOREFRONT_CACHE_TAGS, storefrontCacheTagForCollection} from '@/lib/storefrontCacheInvalidation';

// Owner-scoped collections read their cards from the approved storefront catalog (same source as /shop).
const APPROVED_CATALOG_CANDIDATE_CODES = new Set<string>(['MENS_CHEST_HARNESSES','MENS_RAVE_OUTFITS','EDC_OUTFITS','CARNIVAL_COSTUMES','SHOWGIRL_COSTUMES','CYBERPUNK_OUTFITS','RAVE_TOPS']);
// The owner removed Black and Gold Rave Outfit with Skirt (1859735365) from EDC.
const EDC_EXCLUDED_PRODUCT_ID = 'fba170e8-582d-45fa-b954-f9136e733950';

export type SearchLandingContentModule = {
  heading: string;
  body: string;
  picks?: {product_id: string; label: string}[];
};

export type SearchLandingRelatedLink = {
  href: string;
  anchor: string;
};

export type SearchLandingFaqItem = {
  q: string;
  a: string;
};

export type SearchLandingContent = {
  path: string;
  primary_cluster: string;
  secondary_clusters?: string[];
  seo_title: string;
  h1: string;
  meta_description: string;
  intro: string;
  chips: string[];
  modules: SearchLandingContentModule[];
  related_links: SearchLandingRelatedLink[];
  related_link_version?: string;
  faq: SearchLandingFaqItem[];
  content_status: 'CQA_PASS';
  release_status: 'HOLD';
};

export type SearchLandingBreadcrumb = {
  href: string;
  label: string;
};

export type SearchLandingRelease = {
  candidate: SearchLandingCandidate;
  pageId: string | null;
  version: number | null;
  contentHash: string | null;
  membershipSnapshotId: string | null;
  content: SearchLandingContent | null;
  products: StorefrontProduct[];
  breadcrumbs: SearchLandingBreadcrumb[];
  relatedLinks: SearchLandingRelatedLink[];
  membershipCount: number;
  holdReason: string | null;
  source: 'immutable_page_version' | 'carnival_owner_preview' | 'hold_noindex';
};


export type SearchLandingMetadata = {
  candidate: SearchLandingCandidate;
  pageId: string | null;
  version: number | null;
  contentHash: string | null;
  content: SearchLandingContent | null;
  source: 'active_release_version' | 'candidate_fallback' | 'hold_noindex';
};

function assertContent(value: unknown, expectedPath: string): SearchLandingContent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('SEARCH_LANDING_CONTENT_INVALID');
  }
  const row = value as Record<string, unknown>;
  const required = ['path','primary_cluster','seo_title','h1','meta_description','intro'];
  for (const key of required) {
    if (typeof row[key] !== 'string' || !String(row[key]).trim()) {
      throw new Error(`SEARCH_LANDING_CONTENT_FIELD_INVALID:${key}`);
    }
  }
  if (row.path !== expectedPath) throw new Error('SEARCH_LANDING_CONTENT_PATH_MISMATCH');
  if (!Array.isArray(row.chips) || !Array.isArray(row.modules) || !Array.isArray(row.related_links) || !Array.isArray(row.faq)) {
    throw new Error('SEARCH_LANDING_CONTENT_COLLECTIONS_INVALID');
  }
  if (row.content_status !== 'CQA_PASS' || row.release_status !== 'HOLD') {
    throw new Error('SEARCH_LANDING_CONTENT_NOT_CQA_HELD');
  }
  return row as unknown as SearchLandingContent;
}

async function readSearchLandingMetadataInner(slug:string):Promise<SearchLandingMetadata|null>{
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate)return null;

  if(candidate.searchStatus==='hold_noindex'){
    return{
      candidate,
      pageId:null,
      version:null,
      contentHash:null,
      content:null,
      source:'hold_noindex',
    };
  }

  const urlPath=`/collections/${candidate.slug}`;
  const releaseState=await readSearchReleasePathState(urlPath);
  const activeBinding=releaseState.release&&releaseState.included?releaseState:null;

  // Before Search Release activation, the route is intentionally noindex.
  // Do not pull the complete collection payload merely to build its <head>;
  // the approved candidate copy is a safe pre-index fallback.
  if(!activeBinding){
    return{
      candidate,
      pageId:null,
      version:null,
      contentHash:null,
      content:null,
      source:'candidate_fallback',
    };
  }

  if(activeBinding.itemRole!=='INDEX_CANDIDATE'||activeBinding.intendedIndexState!=='index'){
    throw new Error('SEARCH_LANDING_METADATA_ACTIVE_RELEASE_ROLE_INVALID');
  }
  if(!activeBinding.seoPageId||!activeBinding.pageVersionId||!activeBinding.contentHash){
    throw new Error('SEARCH_LANDING_METADATA_ACTIVE_RELEASE_BINDING_INCOMPLETE');
  }

  const service=getSupabaseServiceRoleClient();
  if(!service)throw new Error('SEARCH_LANDING_METADATA_SERVICE_ROLE_NOT_CONFIGURED');

  const {data:version,error}=await service
    .from('feya_search_page_versions_v1')
    .select('page_version_id,seo_page_id,version_number,membership_snapshot_id,content_hash,content_json')
    .eq('page_version_id',activeBinding.pageVersionId)
    .eq('seo_page_id',activeBinding.seoPageId)
    .maybeSingle();

  if(error)throw new Error(`SEARCH_LANDING_METADATA_VERSION_LOOKUP_FAILED:${error.message}`);
  if(!version?.page_version_id||!version?.content_hash)throw new Error('SEARCH_LANDING_METADATA_VERSION_MISSING');
  if(String(version.content_hash)!==activeBinding.contentHash){
    throw new Error('SEARCH_LANDING_METADATA_CONTENT_HASH_MISMATCH');
  }
  if(activeBinding.membershipSnapshotId&&String(version.membership_snapshot_id)!==activeBinding.membershipSnapshotId){
    throw new Error('SEARCH_LANDING_METADATA_MEMBERSHIP_MISMATCH');
  }

  const content=assertContent(version.content_json,urlPath);
  if(content.primary_cluster!==candidate.primaryCluster){
    throw new Error('SEARCH_LANDING_METADATA_PRIMARY_CLUSTER_MISMATCH');
  }

  return{
    candidate,
    pageId:activeBinding.seoPageId,
    version:Number(version.version_number),
    contentHash:String(version.content_hash),
    content,
    source:'active_release_version',
  };
}

async function readBreadcrumbs(
  service: ReturnType<typeof getSupabaseServiceRoleClient>,
  pageId: string,
  currentPageLabel?: string,
): Promise<SearchLandingBreadcrumb[]> {
  if (!service) return [];

  const chain: SearchLandingBreadcrumb[] = [];
  const seen = new Set<string>();
  let currentId: string | null = pageId;

  for (let depth = 0; depth < 5 && currentId; depth += 1) {
    if (seen.has(currentId)) throw new Error('SEARCH_LANDING_BREADCRUMB_CYCLE');
    seen.add(currentId);

    const {data: page, error: pageError} = await service
      .from('feya_commerce_seo_pages_v1')
      .select('seo_page_id,url_path')
      .eq('seo_page_id', currentId)
      .maybeSingle();
    if (pageError) throw new Error(`SEARCH_LANDING_BREADCRUMB_PAGE_FAILED:${pageError.message}`);
    if (!page) break;

    let label = page.url_path === '/' ? 'Home' : page.url_path === '/shop' ? 'Shop' : page.url_path.split('/').filter(Boolean).pop() || 'Collection';

    if (currentId === pageId && currentPageLabel?.trim()) {
      label = currentPageLabel.trim();
    } else if (page.url_path.startsWith('/collections/')) {
      const {data: version} = await service
        .from('feya_search_page_versions_v1')
        .select('content_json,version_number')
        .eq('seo_page_id', currentId)
        .order('version_number', {ascending:false})
        .limit(1)
        .maybeSingle();
      const h1 = (version?.content_json as Record<string, unknown> | null)?.h1;
      if (typeof h1 === 'string' && h1.trim()) label = h1.trim();
    }

    chain.push({href: page.url_path, label});

    const specResult = await service
      .from('feya_search_page_specs_v1')
      .select('primary_parent_page_id')
      .eq('seo_page_id', currentId)
      .maybeSingle();
    if (specResult.error) throw new Error(`SEARCH_LANDING_BREADCRUMB_SPEC_FAILED:${specResult.error.message}`);
    const specRow = specResult.data as {primary_parent_page_id:string|null} | null;
    currentId = specRow?.primary_parent_page_id ? String(specRow.primary_parent_page_id) : null;
  }

  return chain.reverse();
}

async function readApprovedRelatedLinks(
  service: ReturnType<typeof getSupabaseServiceRoleClient>,
  pageId: string,
  content: SearchLandingContent,
): Promise<SearchLandingRelatedLink[]> {
  if (!service || !content.related_links.length) return [];

  const {data: edges, error: edgeError} = await service
    .from('feya_search_link_edges_v1')
    .select('to_page_id,status,source_version')
    .eq('from_page_id', pageId)
    .eq('link_kind', 'navigation')
    .eq('source_version', content.related_link_version || 'phase-e-20260926')
    .eq('status', content.related_link_version ? 'approved' : 'proposed');

  if (edgeError) throw new Error(`SEARCH_LANDING_RELATED_EDGE_FAILED:${edgeError.message}`);

  const targetIds = (edges || []).map((row) => String(row.to_page_id)).filter(Boolean);
  if (!targetIds.length) return [];

  const {data: pages, error: pageError} = await service
    .from('feya_commerce_seo_pages_v1')
    .select('seo_page_id,url_path,indexation_intent')
    .in('seo_page_id', targetIds);

  if (pageError) throw new Error(`SEARCH_LANDING_RELATED_PAGE_FAILED:${pageError.message}`);

  const approvedPaths = new Set((pages || []).map((row) => String(row.url_path)));
  for (const link of content.related_links) {
    if (!approvedPaths.has(link.href)) {
      throw new Error(`SEARCH_LANDING_RELATED_LINK_NOT_IN_GRAPH:${link.href}`);
    }
  }

  return content.related_links.filter(link=>!isArchivedCollectionPath(link.href));
}

async function readSearchLandingReleaseInner(slug: string, withCarnivalPreview = false): Promise<SearchLandingRelease | null> {
  const candidate = getSearchLandingCandidate(slug);
  if (!candidate) return null;

  if (candidate.searchStatus === 'hold_noindex') {
    return {
      candidate,
      pageId: null,
      version: null,
      contentHash: null,
      membershipSnapshotId: null,
      content: null,
      products: [],
      breadcrumbs: [
        {href:'/',label:'Home'},
        {href:'/shop',label:'Shop'},
        {href:`/collections/${candidate.slug}`,label:candidate.title},
      ],
      relatedLinks: [],
      membershipCount: 0,
      holdReason: candidate.holdReason || 'SEARCH_BUSINESS_CASE_HOLD',
      source: 'hold_noindex',
    };
  }

  const service = getSupabaseServiceRoleClient();
  if (!service) throw new Error('SEARCH_LANDING_SERVICE_ROLE_NOT_CONFIGURED');

  const urlPath = `/collections/${candidate.slug}`;

  const {data: page, error: pageError} = await service
    .from('feya_commerce_seo_pages_v1')
    .select('seo_page_id,url_path,indexation_intent,portfolio_status')
    .eq('market_code','US')
    .eq('locale','en-US')
    .eq('url_path',urlPath)
    .maybeSingle();

  if (pageError) throw new Error(`SEARCH_LANDING_PAGE_LOOKUP_FAILED:${pageError.message}`);
  if (!page?.seo_page_id) throw new Error('SEARCH_LANDING_PAGE_NOT_REGISTERED');

  const pageId = String(page.seo_page_id);
  const releaseState = await readSearchReleasePathState(urlPath);
  const activeBinding = releaseState.release && releaseState.included ? releaseState : null;

  if (activeBinding) {
    if (activeBinding.itemRole !== 'INDEX_CANDIDATE' || activeBinding.intendedIndexState !== 'index') {
      throw new Error('SEARCH_LANDING_ACTIVE_RELEASE_ROLE_INVALID');
    }
    if (activeBinding.seoPageId !== pageId) {
      throw new Error('SEARCH_LANDING_ACTIVE_RELEASE_PAGE_MISMATCH');
    }
    if (!activeBinding.pageVersionId || !activeBinding.membershipSnapshotId || !activeBinding.contentHash) {
      throw new Error('SEARCH_LANDING_ACTIVE_RELEASE_BINDING_INCOMPLETE');
    }
  } else if (page.indexation_intent !== 'noindex') {
    throw new Error('SEARCH_LANDING_PREVIEW_MUST_REMAIN_NOINDEX');
  }

  const versionResult = activeBinding
    ? await service
        .from('feya_search_page_versions_v1')
        .select('page_version_id,version_number,membership_snapshot_id,content_hash,content_json')
        .eq('seo_page_id',pageId)
        .eq('page_version_id',activeBinding.pageVersionId)
        .maybeSingle()
    : await service
        .from('feya_search_page_versions_v1')
        .select('page_version_id,version_number,membership_snapshot_id,content_hash,content_json')
        .eq('seo_page_id',pageId)
        .order('version_number',{ascending:false})
        .limit(1)
        .maybeSingle();
  const {data: version, error: versionError} = versionResult;

  if (versionError) throw new Error(`SEARCH_LANDING_VERSION_LOOKUP_FAILED:${versionError.message}`);
  if (!version?.membership_snapshot_id || !version?.content_hash) throw new Error('SEARCH_LANDING_VERSION_MISSING');

  if (activeBinding) {
    if (String(version.page_version_id) !== activeBinding.pageVersionId) {
      throw new Error('SEARCH_LANDING_ACTIVE_RELEASE_VERSION_MISMATCH');
    }
    if (String(version.membership_snapshot_id) !== activeBinding.membershipSnapshotId) {
      throw new Error('SEARCH_LANDING_ACTIVE_RELEASE_MEMBERSHIP_MISMATCH');
    }
    if (String(version.content_hash) !== activeBinding.contentHash) {
      throw new Error('SEARCH_LANDING_ACTIVE_RELEASE_CONTENT_HASH_MISMATCH');
    }
  }

  const content = assertContent(version.content_json,urlPath);
  if (content.primary_cluster !== candidate.primaryCluster) {
    throw new Error('SEARCH_LANDING_PRIMARY_CLUSTER_MISMATCH');
  }

  const snapshotId = String(version.membership_snapshot_id);
  const {data: snapshot, error: snapshotError} = await service
    .from('feya_search_membership_snapshots_v1')
    .select('membership_snapshot_id,expected_item_count,source_revision')
    .eq('membership_snapshot_id',snapshotId)
    .eq('seo_page_id',pageId)
    .maybeSingle();

  if (snapshotError) throw new Error(`SEARCH_LANDING_SNAPSHOT_LOOKUP_FAILED:${snapshotError.message}`);
  if (!snapshot) throw new Error('SEARCH_LANDING_MEMBERSHIP_SNAPSHOT_MISSING');

  const {data: membership, error: membershipError} = await service
    .from('feya_search_membership_items_v1')
    .select('canonical_product_id')
    .eq('membership_snapshot_id',snapshotId)
    .eq('eligibility_status','eligible')
    .eq('orderability_status','confirmed');

  if (membershipError) throw new Error(`SEARCH_LANDING_MEMBERSHIP_READ_FAILED:${membershipError.message}`);

  const ids = (membership || []).map((row) => String(row.canonical_product_id)).filter(Boolean);
  if (ids.length !== Number(snapshot.expected_item_count || 0)) {
    throw new Error('SEARCH_LANDING_MEMBERSHIP_COUNT_MISMATCH');
  }

  // Validate the governed snapshot first. The owner review uses the same already-read
  // approved catalog and its orderable cards, without changing the release or reading it again.
  const carnivalPreview = withCarnivalPreview && urlPath === CARNIVAL_PATH
    && (process.env.VERCEL_ENV === 'preview' || process.env.NODE_ENV === 'development');
  const displayIds = carnivalPreview ? carnivalPreviewProductIds(ids)
    : candidate.code === 'MENS_RAVE_OUTFITS' ? ids.filter(isMensRaveProduct)
    : candidate.code === 'EDC_OUTFITS' ? ids.filter(id => id !== EDC_EXCLUDED_PRODUCT_ID)
    : candidate.code === 'PERFORMANCE_COSTUMES' ? ids.filter(isStagePerformanceProduct)
    : ids;
  let products: StorefrontProduct[] = [];
  if (ids.length) {
    let typedRows: StorefrontProduct[];
    if (APPROVED_CATALOG_CANDIDATE_CODES.has(candidate.code)) {
      typedRows = await readCachedApprovedStorefrontCatalogV1();
    } else {
      // Fast path: exact fast_v2 snapshot (live view while a source change is pending).
      // Any reader failure falls back to the direct fast_v2 read below, the previous behaviour.
      const snapshotRead = await service
        .rpc(COLLECTION_SNAPSHOT_READER,{p_ids:ids})
        .select(COLLECTION_FAST_SELECT)
        .limit(500);
      if (snapshotRead.error) {
        console.warn('COLLECTION_SNAPSHOT_READER_FALLBACK', snapshotRead.error.code || 'unknown');
      }
      const {data: rows, error: productError} = snapshotRead.error
        ? await service
          .from(COLLECTION_FAST_VIEW)
          .select(COLLECTION_FAST_SELECT)
          .in('canonical_product_id',ids)
          .limit(500)
        : snapshotRead as unknown as {data: unknown[] | null; error: {message: string} | null};
      if (productError) throw new Error(`SEARCH_LANDING_PRODUCT_READ_FAILED:${productError.message}`);
      typedRows = ((rows || []) as unknown as StorefrontProduct[]).map(applyPublishedCardPrices);
    }
    const byId = new Map(typedRows.map((row) => [String(row.canonical_product_id), row]));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length) throw new Error(`SEARCH_LANDING_STOREFRONT_PARITY_FAILED:${missing.length}`);

    products = displayIds
      .map((id) => byId.get(id))
      .filter((row): row is StorefrontProduct => Boolean(row))
      .sort((a,b) => String(a.card_title || '').localeCompare(String(b.card_title || ''),'en'))
      // Owner-approved PDP names replace marketplace listing captions; grid order is kept as before.
      .map((row) => applyReviewedProductNamingCollectionCard(row));

    const danceIndex = products.findIndex(product => product.canonical_product_id === danceCostumeReview.productId);
    if (danceIndex >= 0) {
      const source = await readCachedStorefrontProductMetadataV1(danceCostumeReview.slug);
      if (source?.canonicalProductId === danceCostumeReview.productId && source.title === danceCostumeReview.previousTitle) {
        products[danceIndex] = applyReviewedDanceCostumeCard(products[danceIndex], source.contentHash);
      }
    }
    products = applyReviewedPerformanceCollectionTitles(candidate.code, products);
  }

  const [breadcrumbs,relatedLinks] = await Promise.all([
    readBreadcrumbs(service,pageId,content.h1),
    readApprovedRelatedLinks(service,pageId,content),
  ]);

  return {
    candidate,
    pageId,
    version:Number(version.version_number),
    contentHash:String(version.content_hash),
    membershipSnapshotId:snapshotId,
    content,
    products,
    breadcrumbs,
    relatedLinks,
    membershipCount:carnivalPreview ? products.length : displayIds.length,
    holdReason:null,
    source:carnivalPreview ? 'carnival_owner_preview' : 'immutable_page_version',
  };
}

async function readCachedSearchLandingMetadataInner(slug:string):Promise<SearchLandingMetadata|null>{
  'use cache';
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate)return null;

  cacheLife('max');
  cacheTag(
    STOREFRONT_CACHE_TAGS.site,
    STOREFRONT_CACHE_TAGS.collections,
    storefrontCacheTagForCollection(candidate.slug),
  );

  return readSearchLandingMetadataInner(candidate.slug);
}

async function readCachedSearchLandingReleaseInner(slug:string, withCarnivalPreview = false):Promise<SearchLandingRelease|null>{
  'use cache';
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate)return null;

  cacheLife('max');
  cacheTag(
    STOREFRONT_CACHE_TAGS.site,
    STOREFRONT_CACHE_TAGS.catalog,
    STOREFRONT_CACHE_TAGS.collections,
    storefrontCacheTagForCollection(candidate.slug),
  );

  const release=await readSearchLandingReleaseInner(candidate.slug,withCarnivalPreview);
  if(!release||!release.products.length)return release;

  const products=await attachStorefrontFacets(release.products);
  return{
    ...release,
    products:candidate.code==='PERFORMANCE_COSTUMES'?products.map(stagePerformanceFacets):products,
  };
}

export const readCachedSearchLandingMetadata = readCachedSearchLandingMetadataInner;
export const readSearchLandingMetadata = cache(readSearchLandingMetadataInner);
export const readCachedSearchLandingRelease = readCachedSearchLandingReleaseInner;
export const readSearchLandingRelease = cache(readSearchLandingReleaseInner);
