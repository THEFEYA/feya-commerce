import 'server-only';
import {getSupabaseServiceRoleClient} from '@/lib/supabaseAdmin';
import {getSearchLandingCandidate} from '@/config/searchLandingCandidates';
import {readProductLandingLinkRows} from './searchProductLandingLinkRows';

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

  const pageRows=await readProductLandingLinkRows(service,canonicalProductId);
  return pageRows
    .map((page)=>{
      const path=String(page.url_path||'');
      if(!path.startsWith('/collections/'))return null;
      const slug=path.split('/').filter(Boolean).pop()||'';
      const candidate=getSearchLandingCandidate(slug);
      if(!candidate||candidate.searchStatus!=='business_case_noindex')return null;
      return{
        href:path,
        slug,
        title:candidate.title,
        seoPageId:String(page.seo_page_id),
        membershipSnapshotId:page.membership_snapshot_id,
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
  return links.map((link)=>({slug:link.slug,title:link.title,productIds:[...(bySnapshot.get(link.membershipSnapshotId)??[])]}));
}
