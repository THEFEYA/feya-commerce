import type { StorefrontProduct } from './types.ts';
import type { CollectionEditTile } from './collectionEditTiles.ts';
import { catalogPageHref, defaultShopFilters, filterShopProducts, type ShopFilters } from './shopCatalogNavigation.ts';

type Selection = Partial<Pick<ShopFilters,'piece'|'color'|'style'|'persona'|'audience'|'event'|'effect'|'performance'|'dance'|'material'|'part'|'colorMode'>>;
type LookConfig = { heading:string; tileTitle:string; subtitle:string; selections:Selection[]; portraitId?:string; displayHeading?:string; displayBody?:string; strictSelection?:boolean };
type CanonConfig = { heroProductId:string; heroPhoto?:Photo; looks:LookConfig[]; chips:{label:string;selection:Selection}[] };

// Only expressly onboarded collections use the canon. The approved membership,
// content, prices and existing Shop facet contract stay authoritative.
const CANON:Record<string,CanonConfig>={
  'cyberpunk-outfits':{
    heroProductId:'3c08ea9c-76a9-4079-bc08-58fa8a831019',
    heroPhoto:{src:'/editorial/cyberpunk-looks/cyberpunk-hero-approved.webp',alt:'Cyberpunk fashion editorial with blue armor and teal braids',theme:'neon-blue'},
    looks:[
      {heading:'Silver and chrome cyber armor',displayHeading:'Women’s silver and chrome cyber armor',tileTitle:'Women’s Silver &\nChrome Cyber Armor',subtitle:'METALLIC LOOKS',selections:[{color:['Silver'],style:['Cyberpunk'],audience:['Women']}],strictSelection:true,portraitId:'2973f3ae-6097-49c0-ab91-21a9697560cc'},
      {heading:'Robot and cyborg costumes',tileTitle:'Robot & Cyborg\nCostumes',subtitle:'ANDROID LOOKS',selections:[{persona:['Robot']}],portraitId:'e39f9164-4001-4f63-9407-a1ddd3d962dd'},
      {heading:'Holographic and winged cyber looks',tileTitle:'Holographic\nCyber Looks',subtitle:'NEON & FANTASY',selections:[{color:['Holographic'],colorMode:'available'}],strictSelection:true,portraitId:'74634519-add3-490f-8ef3-3b4d74a7ca7d'},
      {heading:'Men’s cyberpunk armor',tileTitle:'Cyberpunk Armor\nfor Men',subtitle:'STAGE & PERFORMANCE',selections:[{style:['Cyberpunk'],audience:['Men']}],strictSelection:true,portraitId:'13300fb8-c39d-476f-9485-75747c4e6599'},
      {heading:'Black and gold post-apocalyptic sets',displayHeading:'Post-apocalyptic glam outfits',displayBody:'Sculptural armor, glossy finishes and bold silhouettes bring a polished, fashion-forward edge to post-apocalyptic styling for stage, festivals and editorial shoots.',tileTitle:'Post-Apocalyptic\nGlam Outfits',subtitle:'DARK CYBER',selections:[{style:['Post-Apocalyptic']}],strictSelection:true,portraitId:'39d33dfd-1a01-458a-94c7-8372f344bce5'},
    ],
    chips:[
      {label:'Shoulders',selection:{piece:['Shoulder']}},
      {label:'Holographic',selection:{color:['Holographic']}},
      {label:'Cosplay',selection:{event:['Cosplay']}},
      {label:'Men',selection:{audience:['Men']}},
    ],
  },
  'performance-costumes':{
    heroProductId:'3ff937a2-838f-4986-be64-07b11faf8d17',
    looks:[
      {heading:'Showgirl and headpiece sets',tileTitle:'Showgirl &\nHeadpiece Sets',subtitle:'CABARET & STAGE',selections:[{piece:['Headpiece']}],strictSelection:true,portraitId:'2b8d122f-5830-4bc6-8e11-7e3ae594c9b2'},
      {heading:'Dance and go-go costumes',tileTitle:'Dance & Go-Go\nCostumes',subtitle:'DANCE & PERFORMANCE',selections:[{dance:['Go-Go Dancer']}],strictSelection:true,portraitId:'e7238b1d-565c-4c4d-a7ae-a4402de80720'},
      {heading:'Robot, sci-fi and armor looks',tileTitle:'Robot & Sci-Fi\nArmor Looks',subtitle:'THEMED SHOWS',selections:[{persona:['Robot']}],strictSelection:true,portraitId:'13300fb8-c39d-476f-9485-75747c4e6599'},
      {heading:'Drag and character costumes',tileTitle:'Drag & Character\nCostumes',subtitle:'DRAG & SHOWS',selections:[{performance:['Drag Queen']}],strictSelection:true,portraitId:'81224290-77db-4738-923b-65a16d1c691a'},
    ],
    chips:[
      {label:'Showgirl',selection:{performance:['Showgirl']}},
      {label:'Bodysuits',selection:{piece:['Bodysuit']}},
      {label:'Headpieces',selection:{piece:['Headpiece']}},
      {label:'Gold',selection:{color:['Gold']}},
      {label:'Silver',selection:{color:['Silver']}},
    ],
  },
  'festival-outfits':{
    heroProductId:'481ca9fa-1100-439d-b52b-80caadba52a9',
    looks:[
      {heading:'Gold and silver festival sets',tileTitle:'Gold & Silver\nFestival Sets',subtitle:'METALLIC FESTIVAL LOOKS',selections:[{piece:['Skirt'],color:['Gold','Silver']}],strictSelection:true,portraitId:'330fd9bc-f3d0-4eec-8e98-b36fb490b486'},
      {heading:'Holographic and fringe looks',displayHeading:'Holographic festival looks',tileTitle:'Holographic\nFestival Looks',subtitle:'COLOUR-SHIFTING FINISHES',selections:[{color:['Holographic'],colorMode:'available'}],strictSelection:true,portraitId:'5602d557-9d98-454b-bc98-9b9ea84b442f'},
      {heading:'Warrior armor for desert festivals',tileTitle:'Desert Warrior\nArmor',subtitle:'SCULPTURAL FESTIVAL ARMOR',selections:[{event:['Burning Man'],persona:['Warrior']}],strictSelection:true,portraitId:'f44cb59b-1632-4c86-b376-8afd205a6e63'},
      {heading:'Matching looks and accessories',displayHeading:'Matching festival outfits for couples',tileTitle:'Matching\nFestival Outfits',subtitle:'COUPLES & COORDINATED LOOKS',selections:[{audience:['Couples']}],strictSelection:true,portraitId:'057fbd51-52f5-4404-b126-e5d75b8599f4'},
    ],
    chips:[
      {label:'Shoulders',selection:{piece:['Shoulder']}},
      {label:'Skirts',selection:{piece:['Skirt']}},
      {label:'Tops',selection:{piece:['Tops & Bras']}},
      {label:'Gold',selection:{color:['Gold']}},
      {label:'Silver',selection:{color:['Silver']}},
      {label:'Futuristic',selection:{style:['Futuristic']}},
    ],
  },
  'bodysuits':{
    heroProductId:'65e36680-71ca-44ba-9873-f7c962928642',
    looks:[
      {heading:'Metallic and armor bodysuits',displayHeading:'Warrior and armor bodysuits',tileTitle:'Warrior & Armor\nBodysuits',subtitle:'SCULPTURAL SILHOUETTES',selections:[{persona:['Warrior']}],strictSelection:true,portraitId:'f81adf93-49a7-489c-b3a8-02520accce59'},
      {heading:'Holographic bodysuits',tileTitle:'Holographic\nBodysuits',subtitle:'IRIDESCENT FINISHES',selections:[{color:['Holographic'],colorMode:'available'}],strictSelection:true,portraitId:'a97ca78f-ed0d-4f17-a18d-8d54efd2679a'},
      {heading:'Fantasy bodysuits with horns, wings and tails',tileTitle:'Fantasy\nBodysuits',subtitle:'HORNS, WINGS & TAILS',selections:[{style:['Fantasy']}],strictSelection:true,portraitId:'a3aa7148-889a-42de-9d2d-2e0fca631ed4'},
      {heading:'Bodysuits for dance and go-go',tileTitle:'Dance & Go-Go\nBodysuits',subtitle:'STAGE & PERFORMANCE',selections:[{dance:['Go-Go Dancer']}],strictSelection:true,portraitId:'09f51ad4-6b90-4311-aa5a-54f91cf4b7bf'},
    ],
    chips:[
      {label:'Glam',selection:{style:['Glam']}},
      {label:'Fantasy',selection:{style:['Fantasy']}},
      {label:'Futuristic',selection:{style:['Futuristic']}},
      {label:'Vegan Leather',selection:{material:['Vegan Leather']}},
      {label:'Holographic',selection:{color:['Holographic'],colorMode:'available'}},
    ],
  },
};

export function collectionUsesEditorialCanon(slug:string){return Object.prototype.hasOwnProperty.call(CANON,slug);}
export function editorialPresetLabels(f:ShopFilters){
  return [...f.piece,...f.part,...f.color.map(v=>f.colorMode==='available'?'Available: '+v:v),...f.style,...f.persona,...f.audience,...f.event,...f.effect,...f.performance,...f.dance,...f.material];
}
type Photo={src:string;alt:string;hover?:string;theme?:'neon-blue'};
function photo(product:StorefrontProduct|undefined):Photo|null{
  if(!product?.primary_image_url)return null;
  const hover=product.hover_image_url||product.secondary_image_url||'';
  return {src:product.primary_image_url,alt:product.primary_image_alt||product.card_title||product.h1||'',...(hover&&hover!==product.primary_image_url?{hover}: {})};
}
export type EditorialLook={entry:CollectionEditTile;tileTitle:string;subtitle:string;href:string|null;filterLabels:string[];filterKey:string;matchCount:number;photo:Photo|null;shown:StorefrontProduct[]};
export type EditorialHeroTile={key:string;label:string;title:string;subtitle:string;href:string;filter:string;photo:Photo};
export type EditorialCanonModel={looks:EditorialLook[];heroTiles:EditorialHeroTile[];heroPhoto:Photo;chips:{label:string;href:string}[]};

export function buildCollectionEditorialCanon(slug:string,entries:CollectionEditTile[],products:StorefrontProduct[],catalogPath:string,existingFilters:Map<string,{filters:ShopFilters}|null>):EditorialCanonModel|null{
  if(!collectionUsesEditorialCanon(slug)||products.length===0)return null;
  const config=CANON[slug];
  const byId=new Map(products.map(p=>[p.canonical_product_id,p]));
  const used=new Set<string>();
  const looks=entries.map((entry):EditorialLook=>{
    const conf=config.looks.find(l=>l.heading===entry.heading);
    const candidates=[...(conf?.selections||[]).map(selection=>({...defaultShopFilters(),...selection})),...(!conf?.strictSelection&&existingFilters.get(entry.id)?[existingFilters.get(entry.id)!.filters]:[])];
    const curated=entry.picks.map(p=>byId.get(p.productId)).filter((p):p is StorefrontProduct=>Boolean(p));
    const selected=candidates.map(filters=>({filters,href:catalogPageHref(1,filters,catalogPath)+'#catalog',matches:filterShopProducts(products,filters)}))
      .find(c=>c.matches.length>=2&&c.matches.length<products.length&&!used.has(c.href)&&(!curated.length||curated.some(p=>c.matches.some(m=>m.canonical_product_id===p.canonical_product_id))));
    if(selected)used.add(selected.href);
    const source=selected?.matches||curated;
    const ids=new Set(source.map(p=>p.canonical_product_id));
    const preferred=[...curated.filter(p=>ids.has(p.canonical_product_id)),...source];
    const unique=[...new Map(preferred.map(p=>[p.canonical_product_id,p])).values()];
    const portrait=conf?.portraitId&&ids.has(conf.portraitId)?byId.get(conf.portraitId):undefined;
    const art=photo(portrait)||photo(unique.find(p=>p.primary_image_url));
    return {entry:{...entry,heading:conf?.displayHeading||entry.heading,body:conf?.displayBody||entry.body},tileTitle:conf?.tileTitle||entry.heading,subtitle:conf?.subtitle||'',href:selected?.href||null,filterLabels:selected?editorialPresetLabels(selected.filters):[],filterKey:selected?selected.href.split('?')[1]?.split('#')[0]||'':'anchor',matchCount:source.length,photo:art,shown:unique.filter(p=>Boolean(p.primary_image_url)).slice(0,2)};
  });
  const featured=config.looks.slice(0,4).map(conf=>looks.find(l=>l.entry.heading===(conf.displayHeading||conf.heading)));
  if(featured.some(l=>!l?.photo))return null;
  const heroTiles=featured.flatMap(l=>l?.photo?[{key:l.entry.id,label:l.entry.heading,title:l.tileTitle,subtitle:l.subtitle,href:l.href||'#'+l.entry.id,filter:l.filterKey,photo:l.photo}]:[]);
  if(heroTiles.length!==4)return null;
  const heroPhoto=config.heroPhoto||photo(byId.get(config.heroProductId))||heroTiles[0].photo;
  const chips=config.chips.flatMap(({label,selection})=>{
    const filters={...defaultShopFilters(),...selection};
    const count=filterShopProducts(products,filters).length;
    return count>0&&count<products.length?[{label,href:catalogPageHref(1,filters,catalogPath)+'#catalog'}]:[];
  });
  return {looks,heroTiles,heroPhoto,chips};
}
