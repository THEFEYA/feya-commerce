export const instant = false;

import type {Metadata} from 'next';
import type {StorefrontProduct} from '@/lib/types';
import {notFound,redirect} from 'next/navigation';
import {connection} from 'next/server';
import Link from 'next/link';
import Image from 'next/image';
import {Suspense} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {OwnerCollectionFaqAccordion} from '@/components/OwnerCollectionFaqAccordion';
import {CollectionIntroText} from '@/components/CollectionIntroText';
import {ShoulderArmorHeroPreview} from '@/components/ShoulderArmorHeroPreview';
import {MobileTemplatePortraitPreload,CollectionPortraitPreload,isApprovedRaveTopsFrame} from '@/components/CollectionPortrait';
import {CollectionPortraitQueue} from '@/components/CollectionPortraitQueue';
import {collectionPortraitSources} from '@/config/collectionPortraitSources';
import {CollectionEditorialHero} from '@/components/CollectionEditorialHero';
import {CollectionEditorialLooks,CollectionEditorialFaq} from '@/components/CollectionEditorialLooks';
import {CollectionRelatedLinks} from '@/components/CollectionRelatedLinks';
import editorialStyles from '@/components/CollectionEditorialCanon.module.css';
import {buildCollectionEditorialCanon,collectionUsesEditorialCanon} from '@/lib/collectionEditorialCanon';
import {CollectionTemplateHero,type EditorialHeroTile,type EditorialChip,type EditorialPortrait} from '@/components/CollectionTemplateHero';
import {CollectionTemplateLooks,CollectionTemplateFaq,type EditorialLookPreset,type EditorialLookArt} from '@/components/CollectionTemplateLooks';
import {COLLECTION_LOOK_PRESETS,COLLECTION_SCOPE_LABEL} from '@/config/collectionLookPresets';
import {COLLECTION_LOOK_SUMMARIES} from '@/config/collectionLookSummaries';
import {COLLECTION_EDITORIAL_ART,type ArtImage} from '@/config/collectionEditorialArt';
import {FESTIVAL_SKIRTS_OWNER_ART,FESTIVAL_SKIRTS_OWNER_PRESETS,FESTIVAL_SKIRTS_OWNER_PORTRAIT,festivalSkirtsOwnerEntry} from '@/lib/festivalSkirtsEditorial';
import {FESTIVAL_SKIRTS_PATH} from '@/lib/festivalSkirtsLook';
import {CARNIVAL_PATH} from '@/lib/carnivalLook';
import {COSTUME_MASKS_PATH,costumeMaskStyles} from '@/lib/costumeMasksLook';
import {CYBERPUNK_HIDDEN_LOOKS,cyberpunkLookFacets} from '@/lib/cyberpunkLooks';
import {MENS_RAVE_FAQ,MENS_RAVE_PATH} from '@/lib/mensRaveLook';
import {CARNIVAL_ART,CARNIVAL_PRESETS,CARNIVAL_FAQ} from '@/lib/carnivalEditorial';
import {isSavedLookForPath,savedLookLabel} from '@/lib/collectionSavedLooks';
import {BURNING_MAN_OWNER_ART,BURNING_MAN_OWNER_PRESETS,BURNING_MAN_OWNER_PORTRAIT,burningManOwnerProducts,burningManOwnerEntry} from '@/lib/burningManEditorial';
import catalogStyles from '@/components/CollectionTemplateCatalog.module.css';
import burningManArtStyles from './burningManOwnerArt.module.css';
import {ShoulderArmorLooks,ShoulderArmorFaq,hasShoulderLookLayout,shoulderLookPreset} from '@/components/ShoulderArmorLooks';
import {defaultShopFilters} from '@/lib/shopCatalogNavigation';
import {shoulderCollectionProducts,clarifyShoulderFaq} from '@/lib/shoulderCollectionScope';
import {buildCollectionEditTiles,collectionEditTilesWithCover,type CollectionEditTile} from '@/lib/collectionEditTiles';
import {collectionEditFilters,collectionEditFilterCandidates} from '@/lib/collectionEditFilters';
import {ProductCard} from '@/components/ProductCard';
import {isApprovedV13Presentation} from '@/lib/approvedV13Presentation';
import {ShopClient} from '@/components/ShopClient';
import {getSearchLandingCandidate} from '@/config/searchLandingCandidates';
import {readSearchLandingMetadata, readCachedSearchLandingRelease} from '@/lib/searchLandingPageServer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {brandAwareTitle} from '@/lib/pageTitle';
import {
  catalogPageHref,filterShopProducts,parseShopNavigation,shopHrefWithTracking,
  shopNavigationHasFilterState,shopNavigationNeedsNormalization,SHOP_PAGE_SIZE,
} from '@/lib/shopCatalogNavigation';

type CollectionSearchParams=Record<string,string|string[]|undefined>;
type PageProps={params:Promise<{slug:string}>;searchParams:Promise<CollectionSearchParams>};
const editorialFraming: Record<string, string> = {
  'festival-outfits': editorialStyles.festivalFraming,
  'cyberpunk-outfits': editorialStyles.cyberpunkFraming,
  bodysuits: editorialStyles.bodysuitsFraming,
};

function jsonLd(value:unknown){
  return {__html:JSON.stringify(value).replace(/</g,'\\u003c')};
}

export async function generateMetadata({params,searchParams}:PageProps):Promise<Metadata>{
  // Search Release activation is mutable runtime governance. Keep the visible
  // collection payload cached, but resolve release-bound metadata after request
  // connection so a production build never freezes a pre/post-activation state.
  await connection();
  const {slug}=await params;
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate)return {title:'Collection not found',robots:{index:false,follow:true}};

  const path=`/collections/${candidate.slug}`;
  const navigation=parseShopNavigation(await searchParams,{ignoreUnknownParams:process.env.VERCEL_ENV==='production',collectionPath:path});
  const canonicalPath=navigation?catalogPageHref(navigation.page,navigation.filters,path):path;
  const [metadata,robots]=await Promise.all([
    readSearchLandingMetadata(slug),
    // Query states are not in the approved release: remain noindex/follow,
    // with their own canonical. Root collection authority stays unchanged.
    releaseRobotsForPath(canonicalPath),
  ]);
  const content=metadata?.content;

  return {
    title:brandAwareTitle(content?.seo_title || candidate.title),
    description:content?.meta_description || candidate.description,
    alternates:{canonical:canonicalPath},
    robots:navigation?robots:{index:false,follow:true},
  };
}

// Owner-approved Carnival hero from #315. The hint and the presentation read this same choice.
function ownerCarnivalPortrait(candidate:{slug:string}):EditorialPortrait|null {
  if(candidate.slug==='carnival-costumes')return {imageUrl:'/editorial/home-couture/carnival-hero-cutout-v1.webp',imageAlt:'Gold reflective plastic strip carnival costume with matching handheld mask',objectPosition:'50% 100%',cutout:true};
  return null;
}

export default async function SearchLandingCandidatePage({params,searchParams}:PageProps){
  const {slug}=await params;
  const candidate=getSearchLandingCandidate(slug);
  if(!candidate||candidate.searchStatus==='hold_noindex')notFound();

  const staticPortrait=slug==='cyberpunk-outfits'?'cyberpunk':ownerCarnivalPortrait(candidate)?.imageUrl===collectionPortraitSources.carnival?'carnival':undefined;
  const ravePortrait=slug==='rave-outfits'?COLLECTION_EDITORIAL_ART[slug]?.portrait:undefined;
  const resources=staticPortrait?<><CollectionPortraitQueue/><CollectionPortraitPreload kind={staticPortrait}/></>
    :ravePortrait?.src?<MobileTemplatePortraitPreload src={ravePortrait.src} zoom={ravePortrait.zoom}/>:null;

  // Keep the approved Shoulder navigation outside the request-dependent catalog
  // boundary. Filter navigation must not replace the site header with a fallback.
  if(slug==='shoulder-armor'||collectionUsesEditorialCanon(slug))return <main data-editorial-collection className={`visual-commerce-shell relative min-h-screen overflow-x-clip${editorialFraming[slug]?' '+editorialFraming[slug]:''}`}>
    {resources}
    <Suspense fallback={null}><Header/></Suspense>
    <Suspense fallback={<section className="container-feya pt-32 pb-16 lg:pt-40" aria-busy="true"><div className="min-h-[45vh]"/></section>}>
      <ResolvedSearchLandingCandidatePage slug={slug} searchParams={searchParams}/>
    </Suspense>
  </main>;

  const contents=<ResolvedSearchLandingCandidatePage slug={slug} searchParams={searchParams}/>;
  if(resources)return <>{resources}<Suspense fallback={<CollectionRouteFallback/>}>{contents}</Suspense></>;
  return <Suspense fallback={<CollectionRouteFallback/>}>{contents}</Suspense>;
}

// Internal governance labels are not customer copy.
function publicEyebrow(eyebrow:string){
  return /^Collection (business case|hold)/i.test(eyebrow)?'TheFEYA collection':eyebrow;
}

// Bento placement. 5 tiles: one tall + a 2x2 block; 4: tall + two small + one wide;
// 3: tall + two wide. Phones get a 2-column grid; the first tile spans the row when
// the count is odd so no cell stays empty.
function bentoTileClass(count:number,index:number){
  if(count>=5)return index===0?'col-span-2 aspect-[16/7] sm:col-span-1 sm:row-span-2 sm:aspect-auto':'aspect-[4/3] sm:aspect-auto';
  if(count===4)return ['aspect-[4/3] sm:row-span-2 sm:aspect-auto','aspect-[4/3] sm:aspect-auto','aspect-[4/3] sm:aspect-auto','aspect-[4/3] sm:col-span-2 sm:aspect-auto'][index]||'aspect-[4/3]';
  if(count===3)return ['col-span-2 aspect-[16/7] sm:col-span-1 sm:row-span-2 sm:aspect-auto','aspect-[4/3] sm:col-span-2 sm:aspect-auto','aspect-[4/3] sm:col-span-2 sm:aspect-auto'][index]||'aspect-[4/3]';
  return 'aspect-[4/3] sm:aspect-auto';
}

// A governed related collection may also appear as a photo tile in the hero
// (owner request 2026-12-01: Burning Man inside Festival outfits). The tile only
// renders when the link already exists in the page's approved related links.
const HERO_RELATED_TILES:Record<string,{href:string;label:string;event:string}>={
  'festival-outfits':{href:'/collections/burning-man-outfits',label:'Burning Man outfits',event:'Burning Man'},
};

type HeroTile={key:string;href:string;filter:string;label:string;imageUrl:string;imageAlt:string;objectPosition:string};

// Owner choice 2026-12-01 (variant 4): each look keeps its heading and copy; its
// picks render as the same product cards as the catalog. The heading re-assembles
// the catalog with the look's filters when a clean filter exists.
function CollectionLook({tile,href,products}:{tile:CollectionEditTile;href:string|null;products:StorefrontProduct[]}){
  const byId=new Map(products.map(product=>[product.canonical_product_id,product]));
  const picks=tile.picks.map(pick=>byId.get(pick.productId)).filter((product):product is StorefrontProduct=>Boolean(product));
  return <article id={tile.id} className="scroll-mt-28 rounded-xl border border-white/[.08] bg-[#111117] p-5 lg:p-7">
    <h2 className="feya-serif text-bone text-[24px] leading-[1.1] lg:text-[28px]">
      {href?<Link href={href} prefetch={false} className="group inline-flex items-baseline gap-2 transition-colors hover:text-[var(--gold-warm)]">{tile.heading}<ArrowUpRight size={18} aria-hidden="true" className="shrink-0 translate-y-[2px] text-[var(--gold)] transition-transform group-hover:-translate-y-px group-hover:translate-x-px"/></Link>:tile.heading}
    </h2>
    <p className="mt-3 text-[15px] leading-7 text-[var(--bone-dim)]">{tile.body}</p>
    {picks.length?<ul className="mt-5 flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:pb-0">
      {picks.map((product,index)=><li key={product.canonical_product_id} className="w-[46%] shrink-0 sm:w-auto"><ProductCard product={product} index={index}/></li>)}
    </ul>:null}
  </article>;
}

function CollectionRouteFallback(){
  return <main className="visual-commerce-shell relative min-h-screen" aria-busy="true">
    <Suspense fallback={null}><Header/></Suspense>
    <section className="container-feya pt-32 pb-16 lg:pt-40">
      <div className="min-h-[45vh]"/>
    </section>
    <Footer/>
  </main>;
}

async function ResolvedSearchLandingCandidatePage({slug,searchParams}:{slug:string;searchParams:Promise<CollectionSearchParams>}){
  // Request URL state resolves inside Suspense. The governed page version and
  // full collection membership keep the existing shared persistent cache.
  const params=await searchParams;
  const navigation=parseShopNavigation(params,{ignoreUnknownParams:process.env.VERCEL_ENV==='production',collectionPath:'/collections/'+slug});
  if(!navigation)notFound();
  const release='/collections/'+slug===CARNIVAL_PATH
    ? await readCachedSearchLandingRelease(slug,true)
    : await readCachedSearchLandingRelease(slug);
  if(!release)notFound();

  const {candidate,products:releaseProducts,breadcrumbs,relatedLinks,membershipCount,holdReason,version,contentHash}=release;
  const carnivalOwner=release.source==='carnival_owner_editorial';
  const mensRave='/collections/'+slug===MENS_RAVE_PATH;
  const faq=carnivalOwner?CARNIVAL_FAQ:mensRave?MENS_RAVE_FAQ:undefined;
  const content=faq&&release.content?{...release.content,faq}:release.content;
  const compactShoulder=candidate.slug==='shoulder-armor';
  const compactEditorial=compactShoulder||collectionUsesEditorialCanon(candidate.slug);
  // Immutable release membership is the outer bound; a Shoulder facet is an
  // additional invariant, not a removable customer filter (Piece uses OR).
  const burningManOwner=candidate.slug==='burning-man-outfits';
  const festivalSkirtsOwner='/collections/'+candidate.slug===FESTIVAL_SKIRTS_PATH;
  const path=`/collections/${candidate.slug}`;
  const costumeMasks=path===COSTUME_MASKS_PATH;
  const edcOutfits=candidate.code==='EDC_OUTFITS';
  const cyberpunkOutfits=candidate.slug==='cyberpunk-outfits';
  const members=compactShoulder?shoulderCollectionProducts(releaseProducts):burningManOwner?burningManOwnerProducts(releaseProducts):releaseProducts;
  const products=costumeMasks?members.map(costumeMaskStyles):cyberpunkOutfits?members.map(cyberpunkLookFacets):members;
  const facetedProducts=products;
  const isHold=candidate.searchStatus==='hold_noindex';
  if(isHold)notFound();
  const filteredProducts=filterShopProducts(products,navigation.filters);
  if(navigation.page>Math.max(1,Math.ceil(filteredProducts.length/SHOP_PAGE_SIZE)))notFound();
  const canonicalPath=catalogPageHref(navigation.page,navigation.filters,path);
  if(shopNavigationNeedsNormalization(params,navigation))redirect(shopHrefWithTracking(canonicalPath,params));
  const strictNavigation=navigation.page>1?navigation:undefined;
  const initialNavigation=strictNavigation?undefined:navigation;
  const utilityState=navigation.page>1||shopNavigationHasFilterState(navigation);
  const listedProducts=utilityState
    ?filteredProducts.slice((navigation.page-1)*SHOP_PAGE_SIZE,navigation.page*SHOP_PAGE_SIZE)
    :products;
  const showSearchPreviewStatus=!compactEditorial&&(process.env.VERCEL_ENV!=='production'||process.env.FEYA_SHOW_SEARCH_PREVIEW_STATUS==='true');
  const visualFaqPreview=isApprovedV13Presentation(process.env);
  // Owner-approved layout D (2026-12-01): edits as photo tiles beside the title,
  // their copy and picks below the catalog, so products stay in the first screen.
  const art=carnivalOwner?CARNIVAL_ART:burningManOwner?BURNING_MAN_OWNER_ART:festivalSkirtsOwner?FESTIVAL_SKIRTS_OWNER_ART:COLLECTION_EDITORIAL_ART[candidate.slug];
  const raveOutfits=candidate.slug==='rave-outfits';
  const raveWinterId='edit-outfits-for-new-years-eve-and-indoor-winter-raves';
  const hiddenLooks=cyberpunkOutfits?CYBERPUNK_HIDDEN_LOOKS:art?.hiddenLooks;
  const editEntries=(content?buildCollectionEditTiles(content.modules,products):[]).map(entry=>burningManOwner?burningManOwnerEntry(entry,products):festivalSkirtsOwner?festivalSkirtsOwnerEntry(entry,products):entry).filter(entry=>!hiddenLooks?.includes(entry.id)).map(entry=>{
    const look=art?.looks?.[entry.id];
    return {...entry,heading:look?.displayHeading||entry.heading,body:look?.displayBody??COLLECTION_LOOK_SUMMARIES[candidate.slug]?.[entry.id]??entry.body};
  });
  // At most four tiles keep the 2x2 grid beside the title; every module still
  // appears in "Shop by look". Three tiles: the first spans the full row.
  const eligibleEditTiles=collectionEditTilesWithCover(editEntries);
  const editTiles=(art?.heroOrder?art.heroOrder.flatMap(id=>eligibleEditTiles.filter(tile=>tile.id===id)):eligibleEditTiles).slice(0,4);
  // Owner 2026-12-01 16:25: a look tile re-assembles the catalog with that look's
  // sidebar filters and scrolls to it; a look without a clean filter keeps its anchor.
  const lookFilters=collectionEditFilters(editEntries.map(entry=>({id:entry.id,heading:entry.heading,pickIds:entry.picks.map(pick=>pick.productId)})),products,content?.h1||candidate.title,(filters)=>catalogPageHref(1,filters,path));
  const editorial=collectionUsesEditorialCanon(candidate.slug)?buildCollectionEditorialCanon(candidate.slug,editEntries,products,path,lookFilters):null;
  const lookHrefs=new Map(editEntries.map(entry=>{
    // On Shoulder Armor, hero tiles and editorial panels share the exact same
    // presets. Full Look remains within the verified Shoulder membership;
    // never select two OR values from the same Piece group to express AND.
    if(compactShoulder&&hasShoulderLookLayout(editEntries)){
      const preset=shoulderLookPreset(entry.id,products);
      if(!preset)return [entry.id,null] as const;
      const label=[...preset.piece.map(v=>'piece:'+v),...preset.color.map(v=>'color:'+v),...preset.style.map(v=>'style:'+v),...preset.persona.map(v=>'persona:'+v),...preset.audience.map(v=>'audience:'+v)].join(';');
      return [entry.id,{href:catalogPageHref(1,preset,path)+'#catalog',label}] as const;
    }
    if(raveOutfits&&entry.id===raveWinterId)return [entry.id,null] as const;
    const filter=lookFilters.get(entry.id);
    return [entry.id,filter?{href:`${catalogPageHref(1,filter.filters,path)}#catalog`,label:`${filter.key}:${filter.values.join(',')}`}:null] as const;
  }));
  const heroTiles:HeroTile[]=editTiles.map(tile=>({key:tile.id,href:lookHrefs.get(tile.id)?.href||`#${tile.id}`,filter:lookHrefs.get(tile.id)?.label||'anchor',label:tile.heading,imageUrl:tile.imageUrl,imageAlt:tile.imageAlt,objectPosition:tile.objectPosition}));
  const relatedTile=HERO_RELATED_TILES[candidate.slug];
  if(relatedTile&&heroTiles.length>=2&&relatedLinks.some(link=>link.href===relatedTile.href)){
    const usedImages=new Set(heroTiles.map(tile=>tile.imageUrl));
    const cover=products.find(product=>product.primary_image_url&&!usedImages.has(product.primary_image_url)&&product.facets?.events?.includes(relatedTile.event));
    if(cover?.primary_image_url)heroTiles.splice(1,0,{key:'related-'+relatedTile.href,href:relatedTile.href,filter:'collection',label:relatedTile.label,imageUrl:cover.primary_image_url,imageAlt:cover.primary_image_alt||relatedTile.label,objectPosition:'50% 24%'});
  }
  const hasEditTiles=heroTiles.length>=2;
  // Owner-approved Shoulder Armor editorial composition.
  const shoulderHeroPreview=candidate.slug==='shoulder-armor'&&heroTiles.length===4;
  const previewChips=(content?.chips||[]).flatMap(label=>{
    const f=defaultShopFilters();
    if(label==='Gold'||label==='Silver')f.color=[label];
    else if(label==='Futuristic'||label==='Glam')f.style=[label];
    else if(label==='Warrior')f.persona=[label];
    else return [];
    return [{label,href:catalogPageHref(1,f,path)+'#catalog'}];
  });
  // Owner canon 2026-12-02: every other collection with look tiles uses the
  // approved Shoulder Armor editorial template (hero, Shop by look, FAQ).
  const template=!shoulderHeroPreview&&!compactShoulder&&!editorial&&hasEditTiles&&editEntries.length>0;
  // Owner review 2026-12-02: curated presets apply what the look promises
  // (AND across groups, the collection scope shown as a permanent first check);
  // a curated preset with fewer than two pieces falls back to the derived filter.
  const scopeLabel=burningManOwner?'Burning Man':COLLECTION_SCOPE_LABEL[candidate.slug];
  const curatedPresets=carnivalOwner?CARNIVAL_PRESETS:burningManOwner?BURNING_MAN_OWNER_PRESETS:festivalSkirtsOwner?FESTIVAL_SKIRTS_OWNER_PRESETS:COLLECTION_LOOK_PRESETS[candidate.slug]||{};
  const templatePresets=new Map<string,EditorialLookPreset|null>(editEntries.map(entry=>{
    if(raveOutfits&&entry.id===raveWinterId)return [entry.id,null];
    const spec=curatedPresets[entry.id];
    if(spec){
      const filters=defaultShopFilters();
      for(const [key,values] of Object.entries(spec)){
        if(key==='look'&&typeof values==='string'&&isSavedLookForPath(values,path))filters.look=values;
        else if(Array.isArray(values))(filters as unknown as Record<string,string[]>)[key]=[...values];
      }
      if(carnivalOwner || costumeMasks || edcOutfits || mensRave || filterShopProducts(products,filters).length>=2){
        const applied=[...filters.piece,...filters.color,...filters.style,...filters.persona,...filters.audience,...filters.effect,...filters.event,...filters.performance,...filters.dance,...(filters.look?[savedLookLabel(filters.look)]:[])];
        return [entry.id,{href:`${catalogPageHref(1,filters,path)}#catalog`,filters,labels:[...new Set([...(scopeLabel?[scopeLabel]:[]),...applied])]}];
      }
    }
    const filter=lookFilters.get(entry.id);
    return [entry.id,filter?{href:`${catalogPageHref(1,filter.filters,path)}#catalog`,filters:filter.filters,labels:[...new Set([...(scopeLabel?[scopeLabel]:[]),...filter.values])]}:null];
  }));
  const productById=new Map(products.map(product=>[product.canonical_product_id,product]));
  const artImage=(image:ArtImage|undefined)=>{
    if(!image)return null;
    const crop={objectPosition:image.position||'50% 20%',zoom:image.zoom,shiftX:image.shiftX};
    if(image.src!==undefined)return {imageUrl:image.src,alt:image.alt,...crop};
    const product=productById.get(image.productId);
    if(!product)return null;
    const url=image.galleryUrl||(image.which==='secondary'?product.secondary_image_url||product.primary_image_url:product.primary_image_url);
    return url?{imageUrl:url,alt:product.primary_image_alt||'',...crop}:null;
  };
  const templateArt=new Map<string,EditorialLookArt>(editEntries.flatMap(entry=>{const look=art?.looks?.[entry.id];const image=artImage(look?.lowerImage||look?.image);return image?[[entry.id,image] as const]:[];}));
  const templateTiles:EditorialHeroTile[]=template?heroTiles.map(tile=>{
    const entry=editEntries.find(item=>item.id===tile.key);
    const preset=entry?templatePresets.get(entry.id):null;
    const count=preset?filterShopProducts(products,preset.filters).length:0;
    const override=entry?artImage(art?.looks?.[entry.id]?.image):null;
    const base=override?.imageUrl||tile.imageUrl;
    const hoverOverride=entry?artImage(art?.looks?.[entry.id]?.hover):null;
    const hover=hoverOverride?.imageUrl||entry?.picks.find(pick=>pick.imageUrl&&pick.imageUrl!==base&&pick.imageUrl!==tile.imageUrl)?.imageUrl||null;
    // Keep the gallery hover independently framed when the cover has its own art.
    const hoverCrop=art?.looks?.[tile.key]?.image?.src
      ? {objectPosition:art.looks[tile.key].hover?.position??tile.objectPosition,zoom:hoverOverride?.zoom}
      : (costumeMasks||candidate.slug==='costume-headpieces')&&(override||hoverOverride)
      ? {objectPosition:hoverOverride?.objectPosition??tile.objectPosition,zoom:hoverOverride?.zoom}
      : carnivalOwner&&hoverOverride?.zoom?hoverOverride:undefined;
    const shownLabels=preset?preset.labels.filter(label=>label!==scopeLabel):[];
    const pieceCount=`${count} pieces`;
    const presetSub=(carnivalOwner||costumeMasks)&&preset?.filters.look
      ? pieceCount
      : [...(shownLabels.length?shownLabels:preset?.labels||[]),pieceCount].join(' · ');
    const sub=raveOutfits&&tile.key===raveWinterId?'Current picks':!entry?'Collection':preset?presetSub:`${entry.picks.length} curated picks`;
    const configured=(art?.looks?.[tile.key]?.split||[]).map(artImage).filter((image):image is NonNullable<typeof image>=>Boolean(image));
    const pickImages=(entry?.picks||[]).filter(pick=>pick.imageUrl).map(pick=>({imageUrl:pick.imageUrl!,objectPosition:'50% 18%'}));
    // Both wide Masks tiles keep their original changing photographs.
    const split=costumeMasks?null:configured.length>=2?configured:pickImages.length>=2?pickImages.slice(0,2):null;
    // Preserve the previously owner-approved Rave Outfits pair reversal only on that route.
    const swap=raveOutfits&&Boolean(hover);
    const imageAlt=swap?entry?.picks.find(pick=>pick.imageUrl===hover)?.imageAlt||tile.imageAlt:override?.alt||tile.imageAlt;
    return {...tile,href:preset?.href||tile.href,filter:preset?(preset.labels.join(';')):tile.filter,imageUrl:swap&&hover?hover:base,imageAlt,objectPosition:override?.objectPosition||tile.objectPosition,zoom:override?.zoom,sub,hoverImageUrl:swap?base:hover,hoverCrop,split};
  }):[];
  const templatePortrait:EditorialPortrait|null=(()=>{
    if(!template)return null;
    if(festivalSkirtsOwner)return {imageUrl:FESTIVAL_SKIRTS_OWNER_PORTRAIT,imageAlt:'Gold fringe festival skirt from the back',objectPosition:'67% 72%'};
    const carnivalPortrait=ownerCarnivalPortrait(candidate);
    if(carnivalPortrait)return carnivalPortrait;
    // New owner-supplied original retains the opaque thighs and cape structure.
    // The existing Home carousel silhouette is deliberately unchanged.
    if(burningManOwner)return {imageUrl:BURNING_MAN_OWNER_PORTRAIT,imageAlt:'Gold costume and translucent white cape',objectPosition:'50% 100%',cutout:true};
    const configured=artImage(art?.portrait);
    if(configured)return {
      imageUrl:configured.imageUrl,imageAlt:configured.alt,objectPosition:configured.objectPosition,zoom:configured.zoom,
      cutout:art?.portrait?.cutout,backlight:art?.portrait?.backlight,
    };
    const used=new Set(templateTiles.flatMap(tile=>[tile.imageUrl,tile.hoverImageUrl]));
    // Skip the first catalog row so the portrait does not repeat the first cards.
    const pick=products.slice(4).find(product=>product.primary_image_url&&!used.has(product.primary_image_url))||products.find(product=>product.primary_image_url&&!used.has(product.primary_image_url));
    return pick?.primary_image_url?{imageUrl:pick.primary_image_url,imageAlt:pick.primary_image_alt||'',objectPosition:'50% 18%'}:null;
  })();
  const portraitKind=candidate.slug==='carnival-costumes'&&templatePortrait?.imageUrl===collectionPortraitSources.carnival?'carnival'
    :candidate.slug==='rave-tops'&&templatePortrait&&isApprovedRaveTopsFrame(templatePortrait.imageUrl,templatePortrait.zoom,templatePortrait.objectPosition)?'raveTops':undefined;
  const templateChips:EditorialChip[]=template?(content?.chips||[]).filter(label=>(!burningManOwner||!['skirt','skirts'].includes(label.trim().toLowerCase()))&&!art?.hiddenChips?.includes(label.toLowerCase())&&(!raveOutfits||!['metallic','mirror'].includes(label.trim().toLowerCase()))).map(label=>{
    if(costumeMasks&&(label==='Gold'||label==='Silver')){
      // Shop starts with photographed colors, even for a single matching item.
      return {label,href:catalogPageHref(1,{...defaultShopFilters(),color:[label]},path)+'#catalog'};
    }
    const filter=collectionEditFilterCandidates(label,[],products,content?.h1||candidate.title)[0];
    return {label,href:filter?catalogPageHref(1,filter.filters,path)+'#catalog':null};
  }):[];
  const quietLayout=compactShoulder||template;


  const breadcrumbLd={
    '@context':'https://schema.org',
    '@type':'BreadcrumbList',
    itemListElement:breadcrumbs.map((crumb,index)=>({
      '@type':'ListItem',
      position:index+1,
      name:crumb.label,
      item:crumb.href==='/'?'https://thefeya.com':`https://thefeya.com${crumb.href}`,
    })),
  };

  const collectionLd=!isHold&&content?{
    '@context':'https://schema.org',
    '@type':'CollectionPage',
    name:content.h1,
    description:content.meta_description,
    url:`https://thefeya.com${canonicalPath}`,
    isPartOf:{'@type':'WebSite',name:'TheFEYA',url:'https://thefeya.com'},
    mainEntity:{
      '@type':'ItemList',
      numberOfItems:utilityState?filteredProducts.length:products.length,
      itemListElement:listedProducts.map((product,index)=>({
        '@type':'ListItem',
        position:index+1+(utilityState?(navigation.page-1)*SHOP_PAGE_SIZE:0),
        url:`https://thefeya.com/shop/${product.product_slug || product.canonical_product_id}`,
        name:product.card_title || product.h1 || 'TheFEYA product',
      })),
    },
  }:null;

  const pageBody=<>
    {portraitKind==='raveTops'?<><CollectionPortraitQueue/><CollectionPortraitPreload kind={portraitKind}/></>:null}
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbLd)}/>
    {collectionLd?<script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(collectionLd)}/>:null}

    <section className="container-feya pt-24 pb-3 lg:pt-28 lg:pb-4" style={(compactEditorial||template)?{paddingTop:76,paddingBottom:12}:undefined}>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[var(--smoke)]">
        {breadcrumbs.map((crumb,index)=>(
          <span key={crumb.href} className="inline-flex items-center gap-2">
            {index>0?<span aria-hidden="true">/</span>:null}
            {index===breadcrumbs.length-1
              ? <span className="text-[var(--bone-dim)]">{crumb.label}</span>
              : <Link href={crumb.href} className="transition-colors hover:text-bone">{crumb.label}</Link>}
          </span>
        ))}
      </nav>
    </section>

    {shoulderHeroPreview?<ShoulderArmorHeroPreview eyebrow={publicEyebrow(candidate.eyebrow)} title={content?.h1||candidate.title} intro={content?.intro||candidate.description} tiles={heroTiles} chips={previewChips}/>:editorial?<CollectionEditorialHero eyebrow="TheFEYA collection" title={content?.h1||candidate.title} intro={content?.intro||candidate.description} tiles={editorial.heroTiles} chips={editorial.chips} heroPhoto={editorial.heroPhoto}/>:template?<CollectionTemplateHero eyebrow={publicEyebrow(candidate.eyebrow)} title={content?.h1||candidate.title} intro={art?.intro||content?.intro||candidate.description} tiles={templateTiles} chips={templateChips} portrait={templatePortrait} portraitKind={portraitKind} pairLayout={costumeMasks?'centered':edcOutfits?'compact':mensRave?'festivalPortrait':undefined} showCatalogLink={!edcOutfits}/>:<section className="container-feya pb-4 lg:pb-6">
      <div className={hasEditTiles?'feya-collection-panel grid gap-4 rounded-[22px] border border-[rgba(216,181,109,.14)] bg-[linear-gradient(135deg,rgba(212,178,106,.09),rgba(17,17,23,.96)_40%,rgba(12,12,17,.98))] p-3.5 sm:gap-5 sm:p-5 lg:p-6 xl:grid-cols-2 xl:gap-8':'max-w-4xl'}>
        <div className="flex min-w-0 flex-col">
          <div className="eyebrow-gold mb-3 lg:mb-4">{publicEyebrow(candidate.eyebrow)}</div>
          <h1 className={`visual-display font-medium leading-[.94] tracking-[-.04em] text-[#f7f3ec] ${hasEditTiles?'text-[clamp(36px,4.4vw,60px)]':'text-[clamp(44px,6vw,86px)]'}`}>{content?.h1 || candidate.title}</h1>
          <CollectionIntroText text={content?.intro || candidate.description}/>
          {content?.chips?.length?<div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible lg:mt-5" aria-label="Collection themes">
            {content.chips.map((chip)=><span key={chip} className="shrink-0 rounded-full border border-[rgba(216,214,211,.16)] bg-white/[.02] px-3 py-1.5 text-[10px] uppercase tracking-[0.15em] text-[var(--bone-dim)]">{chip}</span>)}
          </div>:null}
        </div>

        {hasEditTiles?<nav aria-label="Shop by look" data-testid="collection-edit-tiles" className={`grid grid-cols-2 gap-2 sm:h-[300px] sm:gap-2.5 lg:h-[330px] xl:h-full xl:min-h-[320px] ${heroTiles.length===2?'sm:grid-cols-2':'sm:grid-cols-3 sm:grid-rows-2'}`}>
          {heroTiles.map((tile,index)=>(
            <Link key={tile.key} href={tile.href} prefetch={false} data-edit-filter={tile.filter} title={tile.label} className={`group relative block overflow-hidden rounded-[13px] border border-[rgba(216,181,109,.15)] bg-[#111117] shadow-[0_18px_36px_-22px_rgba(0,0,0,.95)] transition-[border-color,box-shadow,transform] duration-300 ease-out hover:-translate-y-0.5 hover:border-[rgba(216,181,109,.42)] hover:shadow-[0_26px_44px_-22px_rgba(0,0,0,.95)] sm:h-full ${bentoTileClass(heroTiles.length,index)}`}>
              <Image src={tile.imageUrl} alt={tile.imageAlt} fill sizes={index===0?'(min-width: 1280px) 230px, (min-width: 640px) 33vw, 100vw':'(min-width: 1280px) 230px, (min-width: 640px) 33vw, 50vw'} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]" style={{objectPosition:tile.objectPosition}}/>
              <span className="absolute inset-x-0 bottom-0 z-10 flex h-8 items-center justify-between gap-1.5 border-t border-white/[.06] bg-[rgba(11,10,13,.66)] px-2.5 backdrop-blur-md sm:h-10 sm:gap-2 sm:px-3 xl:h-11">
                <span className="font-tall min-w-0 truncate text-[13px] leading-none tracking-[.01em] text-[#f7f3ec] sm:text-[15px] xl:text-[15.5px]">{tile.label}</span>
                <ArrowUpRight size={14} aria-hidden="true" className="shrink-0 text-[#d4b26a] drop-shadow-[0_1px_3px_rgba(0,0,0,.7)] transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px"/>
              </span>
            </Link>
          ))}
        </nav>:null}
      </div>
    </section>}

    {showSearchPreviewStatus&&!template?<section className="container-feya pb-8">
      <div className="rounded-xl border border-[rgba(212,178,106,.24)] bg-[rgba(212,178,106,.055)] p-5 text-[13px] leading-6 text-[var(--bone-dim)]">
        <span className="text-bone">Preview:</span> 
        {`page version v${version} and its immutable product membership are rendered together.`}
        {contentHash?<span className="ml-2 text-[10px] text-[var(--smoke)]">Content {contentHash.slice(0,12)}…</span>:null}
      </div>
    </section>:null}

    {content?<>
      {!hasEditTiles&&editEntries.length?<section className="container-feya pb-6 sm:pb-12 lg:pb-16" aria-labelledby="collection-style-guide-top">
        <div className="eyebrow-gold" id="collection-style-guide-top">Shop by look</div>
        <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-5">
          {editEntries.map((tile)=><CollectionLook key={tile.id} tile={tile} href={lookHrefs.get(tile.id)?.href||null} products={products}/>)}
        </div>
      </section>:null}

      <section id="catalog" className="container-feya scroll-mt-24 pb-5 sm:pb-12 lg:pb-16" data-portrait-grid={cyberpunkOutfits||portraitKind?'':undefined} style={(compactEditorial||quietLayout)?{paddingBottom:8}:undefined}>
        <h2 data-testid="collection-snapshot-summary" className="sr-only">{compactShoulder?products.length:membershipCount} orderable pieces</h2>

        {facetedProducts.length
          ? (template?<div className={catalogStyles.catalog}><ShopClient key={canonicalPath} products={facetedProducts} embedded catalogPath={path} navigation={strictNavigation} initialNavigation={initialNavigation}/></div>:<ShopClient key={canonicalPath} products={facetedProducts} embedded catalogPath={path} navigation={strictNavigation} initialNavigation={initialNavigation}/>)
          : <div className="rounded-xl border border-[rgba(216,214,211,.14)] p-6 text-[var(--bone-dim)]">No current release products are present in this immutable membership snapshot.</div>}
      </section>

      {candidate.slug==='shoulder-armor'&&hasShoulderLookLayout(editEntries)?<ShoulderArmorLooks entries={editEntries} products={products} catalogPath={path}/>:editorial?<CollectionEditorialLooks looks={editorial.looks}/>:template?<CollectionTemplateLooks entries={editEntries} products={products} presets={templatePresets} art={templateArt} lookConfig={art?.looks}/>:hasEditTiles&&editEntries.length?<section className="container-feya pb-6 sm:pb-12 lg:pb-16" aria-labelledby="collection-style-guide">
        <div className="eyebrow-gold" id="collection-style-guide">Shop by look</div>
        <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-5">
          {editEntries.map((tile)=><CollectionLook key={tile.id} tile={tile} href={lookHrefs.get(tile.id)?.href||null} products={products}/>)}
        </div>
      </section>:null}

      <CollectionRelatedLinks collectionPath={path} compact={compactEditorial||quietLayout} links={relatedLinks.filter(link=>!burningManOwner||link.href!=='/collections/costume-headpieces')}/>

      {content.faq.length?(compactShoulder?<ShoulderArmorFaq faq={clarifyShoulderFaq(content.faq)}/>:editorial?<CollectionEditorialFaq faq={content.faq}/>:template?<CollectionTemplateFaq faq={content.faq}/>:<section className={visualFaqPreview
        ? 'container-feya pb-4 lg:pb-6'
        : 'container-feya pb-16 lg:pb-24'}>
        <div className="max-w-4xl">
          <div className="eyebrow-gold">Questions</div>
          {visualFaqPreview?<OwnerCollectionFaqAccordion faq={content.faq}/>:
            <div className="mt-5 divide-y divide-[rgba(216,214,211,.12)] border-y border-[rgba(216,214,211,.12)]">
              {content.faq.map((item)=>(
                <article key={item.q} className="py-6">
                  <h2 className="text-bone text-lg">{item.q}</h2>
                  <p className="mt-3 text-[15px] leading-7 text-[var(--bone-dim)]">{item.a}</p>
                </article>
              ))}
            </div>}
        </div>
      </section>):null}
    </>:null}

    <Footer/>
  </>;
  return compactEditorial?pageBody:<main data-editorial-collection={template || undefined} className={`visual-commerce-shell relative min-h-screen ${template?'overflow-x-clip':''}${burningManOwner?' '+burningManArtStyles.scope:''}`}><Header/>{pageBody}</main>;
}
