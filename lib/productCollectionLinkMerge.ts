/** Pure rule for the PDP "Explore related collections" list (no server imports; unit-tested). */
export type CollectionLink={href:string;slug:string;title:string;seoPageId:string;membershipSnapshotId:string};

/** At most this many collection links on a PDP: the previous maximum, so the compact mobile block never grows taller. */
export const PDP_COLLECTION_LINK_LIMIT=6;

/** Legacy (phase-D) links always stay; release-only links are added most-specific first up to the cap; display stays alphabetical. */
export function mergeProductCollectionLinks<T extends CollectionLink>(
  legacy:readonly T[],
  releaseOnly:readonly (T&{memberCount:number})[],
  limit=PDP_COLLECTION_LINK_LIMIT,
):T[]{
  const seen=new Set(legacy.map(link=>link.href));
  const extra=releaseOnly
    .filter(link=>!seen.has(link.href))
    .sort((a,b)=>a.memberCount-b.memberCount||a.title.localeCompare(b.title,'en'))
    .slice(0,Math.max(0,limit-legacy.length))
    .map(link=>{const {memberCount,...rest}=link;void memberCount;return rest as unknown as T;});
  return [...legacy,...extra].sort((a,b)=>a.title.localeCompare(b.title,'en'));
}
