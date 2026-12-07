/** Pure rule for the PDP "Explore related collections" list (no server imports; unit-tested). */
export type CollectionLink={href:string;slug:string;title:string;seoPageId:string;membershipSnapshotId:string};

/** New release links only fill a PDP up to 4 collection links, and add at most one link per PDP
 * (legacy links are never removed). Measured 2026-12-07 at 390 px: long collection names take one row
 * each, so +3 links = +80 px; +1 link keeps the compact block within one extra row (about 27 px). */
export const PDP_COLLECTION_LINK_LIMIT=4;
export const PDP_COLLECTION_LINKS_ADDED_MAX=1;

/** Legacy (phase-D) links always stay; at most one release-only link (the most specific) is added, never beyond the cap; display stays alphabetical. */
export function mergeProductCollectionLinks<T extends CollectionLink>(
  legacy:readonly T[],
  releaseOnly:readonly (T&{memberCount:number})[],
  limit=PDP_COLLECTION_LINK_LIMIT,
  maxAdded=PDP_COLLECTION_LINKS_ADDED_MAX,
):T[]{
  const seen=new Set(legacy.map(link=>link.href));
  const extra=releaseOnly
    .filter(link=>!seen.has(link.href))
    .sort((a,b)=>a.memberCount-b.memberCount||a.title.localeCompare(b.title,'en'))
    .slice(0,Math.max(0,Math.min(maxAdded,limit-legacy.length)))
    .map(link=>{const {memberCount,...rest}=link;void memberCount;return rest as unknown as T;});
  return [...legacy,...extra].sort((a,b)=>a.title.localeCompare(b.title,'en'));
}
