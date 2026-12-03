import type {SupabaseClient} from '@supabase/supabase-js';

const SOURCE_REVISION='feya-review-207-20260924|approved-seo-pack-current|phase-d-20260926';

type LandingPage={seo_page_id:string;url_path:string};
type LandingLinkRow=LandingPage & {membership_snapshot_id:string};

/** Read the product's governed collections in one PostgREST request. The
 * memberships and their pinned revision are the same authority as before. */
export async function readProductLandingLinkRows(service:SupabaseClient,canonicalProductId:string):Promise<LandingLinkRow[]>{
  const {data,error}=await service
    .from('feya_search_membership_snapshots_v1')
    .select('membership_snapshot_id,page:feya_commerce_seo_pages_v1!inner(seo_page_id,url_path),member:feya_search_membership_items_v1!inner()')
    .eq('source_revision',SOURCE_REVISION)
    .eq('member.canonical_product_id',canonicalProductId)
    .eq('member.eligibility_status','eligible')
    .eq('member.orderability_status','confirmed')
    .eq('page.page_type','landing');
  if(error)throw new Error(`PRODUCT_LANDING_MEMBERSHIP_READ_FAILED:${error.message}`);

  const snapshots=(data||[]) as unknown as Array<{membership_snapshot_id:string;page:LandingPage}>;
  const rows=snapshots.map(({membership_snapshot_id,page})=>({...page,membership_snapshot_id}));
  // A later import can contain two immutable snapshots for the same page and
  // revision. Preserve the staged reader's selection in that exceptional case.
  if(new Set(rows.map(row=>row.seo_page_id)).size!==rows.length){
    return readStagedLandingLinkRows(service,canonicalProductId);
  }
  return rows;
}

async function readStagedLandingLinkRows(service:SupabaseClient,canonicalProductId:string):Promise<LandingLinkRow[]>{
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
  const pageRows=(pages||[]) as unknown as Array<{seo_page_id:string;url_path:string}>;
  return pageRows.map(page=>({...page,membership_snapshot_id:snapshotByPage.get(page.seo_page_id)||''}));
}
