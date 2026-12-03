// PRs observe the existing production baseline, never the proposed deployment.
// All non-PR invocations retain full coverage; no flag can bypass main.
export function evenlySpacedPaths(paths,max){
  const n=Math.min(max,paths.length);
  if(!n)return [];
  if(n===1)return [paths[0]];
  return Array.from({length:n},(_,i)=>paths[Math.round(i*(paths.length-1)/(n-1))]);
}
export function buildProductionOriginCrawlPlan(manifest,eventName){
  const preview=eventName==='pull_request';
  const all=manifest.indexCandidates;
  const pdps=all.filter(p=>p.startsWith('/shop/'));
  const selected=preview?new Set(evenlySpacedPaths(pdps,12)):null;
  return {
    scope:preview?'PR_BASELINE_SAMPLE':'FULL_RELEASE',
    indexCandidates:preview?all.filter(p=>!p.startsWith('/shop/')||selected.has(p)):all,
    productNoindexSamplePaths:evenlySpacedPaths(manifest.productNoindexPaths,preview?12:24),
    indexConcurrency:preview?2:3,
    productNoindexConcurrency:preview?2:3,
    maxAttempts:preview?1:3,
  };
}
