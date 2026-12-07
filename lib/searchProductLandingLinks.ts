import 'server-only';
import {isArchivedCollectionPath} from '@/config/collectionArchive';
import {collectionDisplayIds,showsCollectionProduct} from './collectionDisplayMembership.ts';
import {getSupabaseServiceRoleClient} from '@/lib/supabaseAdmin';
import {getSearchLandingCandidate} from '@/config/searchLandingCandidates';
import {DIRECTORY_BY_PATH} from '@/config/collectionDirectoryEdits';
import {getSiteUrl} from '@/lib/siteConfig';
import {mergeProductCollectionLinks} from './productCollectionLinkMerge.ts';

/** Released editorial collections that are not in the collection directory config (title for the PDP link). */
const EDITORIAL_LINK_TITLES=new Map<string,string>([['/collections/matching-couple-outfits','Matching Couple Outfits']]);

const SOURCE_REVISION='feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926';

export type ProductLandingLink={
  href:string;
  slug:string;
  title:string;
  seoPageId:string;
  membershipSnapshotId:string;
};

export async function readProductLandingLinks(canonicalProductId:string):Promise<ProductLandingLink[]>{
  if(!canonicalProductId)return[];
  const service=getSupabaseServiceRoleClient();
  if(!service)return[];

  const {data:items,error:itemError}=await service
    .from('feya_search_membership_items_v1')
    .select('membership_snapshot_id')
    .eq('canonical_product_id',canonicalProductId)
    .eq('eligibility_status','eligible')
    .eq('orderability_status','confirmed');

  if(itemError)throw new Error(`PRODUCT_LANDING_MEMBERSHIP_READ_FAILED:${itemError.message}`);
  const membershipRows=(items||[]) as unknown as Array<{membership_snapshot_id:string}>;
  const snapshotIds=Array.from(new Set(membershipRows.map((row)=>String(row.membership_snapshot_id)).filter(Boolean)));
  if(!snapshotIds.length)return[];

  const {data:snapshots,error:snapshotError}=await service
    .from('feya_search_membership_snapshots_v1')
    .select('membership_snapshot_id,seo_page_id,source_revision')
    .in('membership_snapshot_id',snapshotIds)
    .eq('source_revision',SOURCE_REVISION);

  if(snapshotError)throw new Error(`PRODUCT_LANDING_SNAPSHOT_READ_FAILED:${snapshotError.message}`);
  const snapshotRows=(snapshots||[]) as unknown as Array<{membership_snapshot_id:string;seo_page_id:string;source_revision:string}>;
  const pageIds=Array.from(new Set(snapshotRows.map((row)=>String(row.seo_page_id)).filter(Boolean)));
  if(!pageIds.length)return[];

  const {data:pages,error:pageError}=await service
    .from('feya_commerce_seo_pages_v1')
    .select('seo_page_id,url_path,indexation_intent,portfolio_status')
    .in('seo_page_id',pageIds)
    .eq('page_type','landing');

  if(pageError)throw new Error(`PRODUCT_LANDING_PAGE_READ_FAILED:${pageError.message}`);

  const snapshotByPage=new Map(snapshotRows.map((row)=>[
    String(row.seo_page_id),
    String(row.membership_snapshot_id),
  ]));
  const pageRows=(pages||[]) as unknown as Array<{seo_page_id:string;url_path:string;indexation_intent:string;portfolio_status:string}>;

  return pageRows
    .map((page)=>{
      const path=String(page.url_path||'');
      if(!path.startsWith('/collections/')||isArchivedCollectionPath(path))return null;
      if(!showsCollectionProduct(path,canonicalProductId))return null;
      const slug=path.split('/').filter(Boolean).pop()||'';
      const candidate=getSearchLandingCandidate(slug);
      if(!candidate||candidate.searchStatus!=='business_case_noindex')return null;
      return{
        href:path,
        slug,
        title:candidate.title,
        seoPageId:String(page.seo_page_id),
        membershipSnapshotId:snapshotByPage.get(String(page.seo_page_id))||'',
      };
    })
    .filter((row):row is ProductLandingLink=>Boolean(row&&row.membershipSnapshotId))
    .sort((a,b)=>a.title.localeCompare(b.title,'en'));
}

/**
 * Eligible, confirmed members of the governed collections a product links to.
 * Feeds the existing "Complete the look" block and the PDP breadcrumb parent.
 */
export async function readLandingCollectionMembers(links:readonly ProductLandingLink[]):Promise<Array<{slug:string;title:string;productIds:string[]}>>{
  const ids=Array.from(new Set(links.map((link)=>link.membershipSnapshotId).filter(Boolean)));
  if(!ids.length)return[];
  const service=getSupabaseServiceRoleClient();
  if(!service)return[];
  const {data,error}=await service
    .from('feya_search_membership_items_v1')
    .select('membership_snapshot_id,canonical_product_id')
    .in('membership_snapshot_id',ids)
    .eq('eligibility_status','eligible')
    .eq('orderability_status','confirmed');
  if(error)throw new Error(`PRODUCT_LANDING_MEMBERS_READ_FAILED:${error.message}`);
  const bySnapshot=new Map<string,Set<string>>();
  for(const row of (data||[]) as unknown as Array<{membership_snapshot_id:string;canonical_product_id:string}>){
    const set=bySnapshot.get(String(row.membership_snapshot_id))??new Set<string>();
    set.add(String(row.canonical_product_id));
    bySnapshot.set(String(row.membership_snapshot_id),set);
  }
  return links.map(link=>{
    const ids=[...(bySnapshot.get(link.membershipSnapshotId)??[])];
    return {slug:link.slug,title:link.title,productIds:collectionDisplayIds(link.href,ids)};
  });
}

/**
 * Display links for "Explore related collections" on a PDP (owner approval 2026-12-07 19:54, #145).
 * The phase-D links above stay the only input for "Complete the look" and the breadcrumb parent.
 * This adds collections published later through the ACTIVE Search Release (rave tops, cyberpunk,
 * showgirl, men's rave, EDC, carnival, go-go, cosplay…) whose governed snapshot contains the product.
 * Titles: the owner-route candidate title, or the collection directory label for editorial routes.
 */
export async function readProductCollectionLinks(canonicalProductId:string,legacy:readonly ProductLandingLink[]):Promise<ProductLandingLink[]>{
  if(!canonicalProductId)return [...legacy];
  const service=getSupabaseServiceRoleClient();
  if(!service)return [...legacy];
  try{
    const {data:release,error:releaseError}=await service
      .from('feya_search_releases_v1')
      .select('release_id')
      .eq('release_status','ACTIVE')
      .eq('target_origin',getSiteUrl().origin)
      .order('release_version',{ascending:false})
      .limit(1)
      .maybeSingle();
    if(releaseError||!release)return [...legacy];

    const {data:items,error:itemError}=await service
      .from('feya_search_membership_items_v1')
      .select('membership_snapshot_id')
      .eq('canonical_product_id',canonicalProductId)
      .eq('eligibility_status','eligible')
      .eq('orderability_status','confirmed');
    if(itemError)return [...legacy];
    const snapshotIds=Array.from(new Set(((items||[]) as unknown as Array<{membership_snapshot_id:string}>).map(row=>String(row.membership_snapshot_id)).filter(Boolean)));
    if(!snapshotIds.length)return [...legacy];

    const {data:released,error:releasedError}=await service
      .from('feya_search_release_items_v1')
      .select('seo_page_id,url_path_snapshot,membership_snapshot_id')
      .eq('release_id',String((release as {release_id:string}).release_id))
      .eq('item_role','INDEX_CANDIDATE')
      .eq('intended_index_state','index')
      .eq('page_type_snapshot','landing')
      .in('membership_snapshot_id',snapshotIds);
    if(releasedError)return [...legacy];
    const rows=(released||[]) as unknown as Array<{seo_page_id:string;url_path_snapshot:string;membership_snapshot_id:string}>;

    const candidates=rows.flatMap(row=>{
      const path=String(row.url_path_snapshot||'');
      if(!path.startsWith('/collections/')||isArchivedCollectionPath(path))return [];
      if(!showsCollectionProduct(path,canonicalProductId))return [];
      const slug=path.split('/').filter(Boolean).pop()||'';
      const candidate=getSearchLandingCandidate(slug);
      const title=candidate?.searchStatus==='business_case_noindex'?candidate.title:(DIRECTORY_BY_PATH.get(path)?.label??EDITORIAL_LINK_TITLES.get(path));
      if(!title)return [];
      return [{href:path,slug,title,seoPageId:String(row.seo_page_id),membershipSnapshotId:String(row.membership_snapshot_id)}];
    });
    if(!candidates.length)return [...legacy];

    const {data:counts,error:countError}=await service
      .from('feya_search_membership_snapshots_v1')
      .select('membership_snapshot_id,expected_item_count')
      .in('membership_snapshot_id',candidates.map(link=>link.membershipSnapshotId));
    if(countError)return [...legacy];
    const countBySnapshot=new Map(((counts||[]) as unknown as Array<{membership_snapshot_id:string;expected_item_count:number|null}>)
      .map(row=>[String(row.membership_snapshot_id),Number(row.expected_item_count)||Number.MAX_SAFE_INTEGER]));
    return mergeProductCollectionLinks(legacy,candidates.map(link=>({...link,memberCount:countBySnapshot.get(link.membershipSnapshotId)??Number.MAX_SAFE_INTEGER})));
  }catch{
    // Navigation enrichment only: never fail a PDP because of it.
    return [...legacy];
  }
}
