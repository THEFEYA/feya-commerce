import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {getBusinessCaseLandingCandidates} from '../../config/searchLandingCandidates.ts';
import {ARCHIVED_COLLECTIONS} from '../../config/collectionArchive.ts';
import {APPROVED_SEARCH_OWNER_RENAMES} from '../../config/searchOwnerRoutes.ts';

function tokens(value:string){
  return new Set(value.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter((x)=>x.length>2));
}
function jaccard(a:string,b:string){
  const A=tokens(a),B=tokens(b);
  let intersection=0;
  for(const token of A)if(B.has(token))intersection+=1;
  const union=new Set([...A,...B]).size;
  return union?intersection/union:0;
}

async function readCollectionContentPacks(){
  const original=JSON.parse(await readFile(new URL('../../docs/search/phase-e-search-landing-content-packs-draft-20260926.json',import.meta.url),'utf8'));
  const mensHarness=JSON.parse(await readFile(new URL('../../docs/search/mens-chest-harnesses-content-20261129.json',import.meta.url),'utf8'));
  const winter=await Promise.all(['mens-rave-outfits','edc-outfits','carnival-costumes'].map(async(slug)=>
    JSON.parse(await readFile(new URL(`../../docs/search/${slug}-content-20261130.json`,import.meta.url),'utf8'))));
  // Owner-approved copy rewrites replace the Phase E draft for the same path (the live page version follows the rewrite).
  const rewrites=await Promise.all(['rave-outfits-content-20261201','festival-outfits-content-20261201','costume-masks-content-20261201','bodysuits-content-20261201','performance-costumes-content-20261201','festival-skirts-content-20261201','shoulder-armor-content-20261201','costume-headpieces-content-20261201','burning-man-outfits-content-20261201','costume-belts-content-20261201'].map(async(file)=>
    JSON.parse(await readFile(new URL(`../../docs/search/${file}.json`,import.meta.url),'utf8'))));
  const rewritten=new Map(rewrites.map((page:any)=>[page.path,page]));
  const pages=original.pages.map((page:any)=>rewritten.get(page.path)||page);
  // Owner request 2026-12-01: longer panel intros replace only the intro field.
  const panel=JSON.parse(await readFile(new URL('../../docs/search/collection-panel-intros-20261201.json',import.meta.url),'utf8'));
  const intros=new Map(panel.pages.map((page:any)=>[page.path,page.intro]));
  const current=new Map(APPROVED_SEARCH_OWNER_RENAMES.map((route)=>[route.previousPath,route.currentPath]));
  const livePath=(path:any):string=>current.get(path)||path;
  // 2026-12-02: new Showgirl Costumes owner; Carnival title/meta drop "showgirl" (one main query per page).
  const showgirl=JSON.parse(await readFile(new URL('../../docs/search/showgirl-costumes-content-20261202.json',import.meta.url),'utf8'));
  const cyberpunk=JSON.parse(await readFile(new URL('../../docs/search/cyberpunk-outfits-content-20261202.json',import.meta.url),'utf8'));
  const raveTops=JSON.parse(await readFile(new URL('../../docs/search/rave-tops-content-20261202.json',import.meta.url),'utf8'));
  const metaUpdates=JSON.parse(await readFile(new URL('../../docs/search/collection-meta-updates-20261202.json',import.meta.url),'utf8'));
  const meta=new Map(metaUpdates.pages.map((page:any)=>[page.path,page]));
  const all=[...pages,mensHarness,...winter,showgirl,cyberpunk,raveTops].map((page:any)=>intros.has(livePath(page.path))?{...page,intro:intros.get(livePath(page.path))}:page)
    .map((page:any)=>{const update:any=meta.get(livePath(page.path));return update?{...page,seo_title:update.seo_title,meta_description:update.meta_description}:page;});
  assert.equal(all.filter((page:any)=>intros.has(livePath(page.path))).length,panel.pages.length);
  return {...original,pages:all};
}

test('Versioned content packs preserve all active and archived business-case collections',async()=>{
  const pack=await readCollectionContentPacks();
  const expected=[...getBusinessCaseLandingCandidates().map(x=>'/collections/'+x.slug),...ARCHIVED_COLLECTIONS.map(x=>x.path)].sort();
  const approvedAliases=new Map(
    APPROVED_SEARCH_OWNER_RENAMES.map((route)=>[route.previousPath,route.currentPath]),
  );
  const actual=pack.pages.map((x:any)=>approvedAliases.get(x.path)||x.path).sort();
  assert.deepEqual(actual,expected);
  assert.equal(pack.status,'DRAFT_CQA_PASS_RELEASE_HOLD');
  assert.equal(pack.rules.index_authorized,false);
});

test('Phase E packs satisfy deterministic content-quality bounds without keyword stuffing',async()=>{
  const pack=await readCollectionContentPacks();
  const titles=new Set<string>(),h1s=new Set<string>(),metas=new Set<string>();
  const forbidden=/elevate your look|perfect for any occasion|crafted to perfection|\bbdsm\b|\bfetish\b/i;

  for(const page of pack.pages){
    assert.ok(page.seo_title.length>=25&&page.seo_title.length<=65,page.path+': title length');
    assert.ok(page.meta_description.length>=120&&page.meta_description.length<=170,page.path+': meta length');
    const introWords=String(page.intro).trim().split(/\s+/).length;
    // The collection panel intro fills the left column beside the photo tiles (owner, 2026-12-01).
    assert.ok(introWords>=40&&introWords<=125,page.path+': intro length');
    assert.ok(page.modules.length>=2,page.path+': useful modules');
    assert.ok(page.related_links.length>=3,page.path+': related links');
    assert.ok(page.faq.length<=4,page.path+': FAQ is selective');
    const prose=[page.seo_title,page.h1,page.meta_description,page.intro,...page.modules.map((x:any)=>x.body),...page.faq.flatMap((x:any)=>[x.q,x.a])].join(' ');
    assert.doesNotMatch(prose,forbidden,page.path+': forbidden filler/risk vocabulary');
    assert.equal(titles.has(page.seo_title),false,page.path+': duplicate title');
    assert.equal(h1s.has(page.h1),false,page.path+': duplicate H1');
    assert.equal(metas.has(page.meta_description),false,page.path+': duplicate meta');
    titles.add(page.seo_title);h1s.add(page.h1);metas.add(page.meta_description);
  }
});

test('Phase E collection prose is differentiated rather than keyword-swapped',async()=>{
  const pack=await readCollectionContentPacks();
  for(let i=0;i<pack.pages.length;i++){
    for(let j=i+1;j<pack.pages.length;j++){
      const a=pack.pages[i],b=pack.pages[j];
      const aText=[a.intro,...a.modules.map((x:any)=>x.body)].join(' ');
      const bText=[b.intro,...b.modules.map((x:any)=>x.body)].join(' ');
      assert.ok(jaccard(aText,bText)<0.35,a.path+' vs '+b.path+': excessive prose overlap');
    }
  }
});

test('all proposed collection links stay inside the evidence-backed business-case graph',async()=>{
  const pack=await readCollectionContentPacks();
  const allowed=new Set([...pack.pages.map((x:any)=>x.path),...APPROVED_SEARCH_OWNER_RENAMES.map(x=>x.currentPath)]);
  for(const page of pack.pages){
    for(const link of page.related_links){
      assert.ok(allowed.has(link.href),page.path+': unsupported related target '+link.href);
      assert.notEqual(link.href,page.path,page.path+': self-link');
      assert.ok(String(link.anchor).trim().length>2,page.path+': empty anchor');
    }
  }
});
