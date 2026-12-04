import type { StorefrontProduct } from './types.ts';
import type { CollectionEditTile } from './collectionEditTiles.ts';
import { catalogPageHref, defaultShopFilters, filterShopProducts, type ShopFilters } from './shopCatalogNavigation.ts';
import { STAGE_DRAG_GOLD_SET_ID } from './stagePerformanceLook.ts';

type Selection = Partial<Pick<ShopFilters,'piece'|'color'|'style'|'persona'|'audience'|'event'|'effect'|'performance'|'dance'|'material'|'part'|'colorMode'>>;
type LookConfig = { heading:string; tileTitle:string; subtitle:string; selections:Selection[]; portraitId?:string; heroPortraitId?:string; heroTilePhoto?:{productId:string;photo:Photo}; lowerPhoto?:{productId:string;src:string;alt:string;position:string}; lowerPortraitOffsetX?:number; shownProductIds?:string[]; displayHeading?:string; displayBody?:string; strictSelection?:boolean };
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
      {heading:'Black and gold post-apocalyptic sets',displayHeading:'Post-apocalyptic glam outfits',displayBody:'Sculptural armor, glossy finishes and bold silhouettes bring a polished, fashion-forward edge to post-apocalyptic styling for stage, festivals and editorial shoots.',tileTitle:'Post-Apocalyptic\nGlam Outfits',subtitle:'DARK CYBER',selections:[{style:['Post-Apocalyptic']}],strictSelection:true,portraitId:'39d33dfd-1a01-458a-94c7-8372f344bce5',shownProductIds:[
        'ff0996b6-f369-4313-baf5-2d465d9c06f2', // Gold Burning Man Costume For Women
        'a83b1b51-79be-4cae-a943-661060a34080', // Cyberpunk Arm and Leg Armor Set for Burning Man
      ]},
    ],
    chips:[
      {label:'Shoulders',selection:{piece:['Shoulder']}},
      {label:'Holographic',selection:{color:['Holographic']}},
      {label:'Cosplay',selection:{event:['Cosplay']}},
      {label:'Men',selection:{audience:['Men']}},
    ],
  },
  'performance-costumes':{
    heroProductId:'d0625355-308f-4edd-9c28-e358491c12a3',
    looks:[
      {heading:'Showgirl and headpiece sets',lowerPortraitOffsetX:-14,tileTitle:'Showgirl &\nHeadpiece Sets',subtitle:'CABARET & STAGE',selections:[{piece:['Headpiece']}],strictSelection:true,portraitId:'12a0faf1-9c3c-44e2-bbf1-1583ac309a46',lowerPhoto:{productId:'12a0faf1-9c3c-44e2-bbf1-1583ac309a46',src:'https://i.etsystatic.com/54033853/r/il/9bced1/6800388536/il_fullxfull.6800388536_t05m.jpg',alt:'Side view of a holographic alien costume with pointed headpiece and wings',position:'50% 18%'},heroTilePhoto:{productId:'12a0faf1-9c3c-44e2-bbf1-1583ac309a46',photo:{src:'https://i.etsystatic.com/54033853/r/il/9bced1/6800388536/il_fullxfull.6800388536_t05m.jpg',alt:'Holographic alien headpiece and wings, side view',hover:'https://i.etsystatic.com/54033853/r/il/45a9f4/6273487555/il_fullxfull.6273487555_gn00.jpg',position:'50% 20%',hoverPosition:'50% 20%'}},shownProductIds:['641ba42d-8ad9-4178-b0c6-d41c14fc8f66','2b8d122f-5830-4bc6-8e11-7e3ae594c9b2']},
      {heading:'Dance and go-go costumes',lowerPortraitOffsetX:-17,tileTitle:'Dance & Go-Go\nCostumes',subtitle:'DANCE & PERFORMANCE',selections:[{dance:['Go-Go Dancer']}],strictSelection:true,portraitId:'6ddd240e-01ae-4ac8-800e-3a14dbac64a0',shownProductIds:['e46d7064-6d80-42db-b321-beb8bbdccc69','e7238b1d-565c-4c4d-a7ae-a4402de80720']},
      {heading:'Robot, sci-fi and armor looks',lowerPortraitOffsetX:-8,tileTitle:'Robot & Sci-Fi\nArmor Looks',subtitle:'THEMED SHOWS',selections:[{persona:['Robot']}],strictSelection:true,portraitId:'13300fb8-c39d-476f-9485-75747c4e6599',shownProductIds:['e39f9164-4001-4f63-9407-a1ddd3d962dd','6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f']},
      {
        heading:'Drag and character costumes',
        displayHeading:'Drag Show Costumes',
        displayBody:'Choose a pink holographic bodysuit, a red costume with a sculpted spine-tail, or a gold top and matching skirt for your next drag show.',
        tileTitle:'Drag Show\nCostumes',subtitle:'DRAG & SHOWS',
        selections:[{performance:['Drag Queen']}],strictSelection:true,
        portraitId:'81224290-77db-4738-923b-65a16d1c691a',
        lowerPortraitOffsetX:-7,
        lowerPhoto:{productId:'81224290-77db-4738-923b-65a16d1c691a',src:'https://i.etsystatic.com/54033853/r/il/a3880b/6621763355/il_fullxfull.6621763355_rqip.jpg',alt:'Pink holographic drag bodysuit',position:'50% 20%'},
        heroTilePhoto:{productId:'81224290-77db-4738-923b-65a16d1c691a',photo:{src:'https://i.etsystatic.com/54033853/r/il/a3880b/6621763355/il_fullxfull.6621763355_rqip.jpg',alt:'Pink holographic drag bodysuit',hover:'https://i.etsystatic.com/54033853/r/il/7639f4/6573654754/il_fullxfull.6573654754_b6xc.jpg',position:'50% 20%',hoverPosition:'50% 20%'}},
        shownProductIds:['f473fb62-0440-473c-a7fb-a52dccafebc6',STAGE_DRAG_GOLD_SET_ID],
      },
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
      {heading:'Gold and silver festival sets',displayHeading:'Gold and silver festival skirt sets',displayBody:'Gold and silver skirts styled with matching tops and accessories. Choose a skirt-only option when offered, or complete your festival look with a set.',tileTitle:'Gold & Silver\nSkirt Sets',subtitle:'METALLIC LOOKS',selections:[{piece:['Skirt'],color:['Gold','Silver']}],strictSelection:true,portraitId:'330fd9bc-f3d0-4eec-8e98-b36fb490b486',lowerPhoto:{productId:'ffbf1db6-6fae-4606-afbe-013415d6421d',src:'https://i.etsystatic.com/54033853/r/il/0210a4/6696170658/il_fullxfull.6696170658_mjzp.jpg',alt:'Back view of a gold fringe festival skirt',position:'67% 72%'},heroTilePhoto:{productId:'ffbf1db6-6fae-4606-afbe-013415d6421d',photo:{src:'https://i.etsystatic.com/54033853/r/il/0210a4/6696170658/il_fullxfull.6696170658_mjzp.jpg',alt:'Gold fringe festival skirt and belt, rear view',hover:'https://i.etsystatic.com/54033853/r/il/6e18d7/6744208793/il_fullxfull.6744208793_en2a.jpg',position:'67% 90%',hoverPosition:'67% 72%'}},shownProductIds:['40384eea-fd82-40f4-98e7-804383c42796','9d1d101d-e1d1-48fd-ac41-65c07dd5ce05']},
      {heading:'Holographic and fringe looks',displayHeading:'Holographic festival looks',displayBody:'Color-shifting holographic finishes catch the light as you move, bringing an iridescent glow to festival outfits and night stages. Choose your available holographic color on the product page.',tileTitle:'Holographic\nFestival Looks',subtitle:'FESTIVAL LIGHTS',selections:[{color:['Holographic'],colorMode:'available'}],strictSelection:true,portraitId:'ad0e3743-70cf-4b59-9da6-88080d7f3651'},
      {heading:'Warrior armor for desert festivals',tileTitle:'Desert Festival\nWarrior Armor',subtitle:'WARRIOR & GODDESS',selections:[{persona:['Warrior']}],strictSelection:true,portraitId:'1eb4b55c-dedf-4399-92fd-c94c8d962091',shownProductIds:['b524764b-6dba-4c51-be55-f1ec92fc60cf','8635ab3f-cf01-42fb-a4da-508c7fd0db65']},
      {heading:'Matching looks and accessories',tileTitle:'Matching Festival\nLooks',subtitle:'COORDINATED OUTFITS',selections:[{audience:['Couples']}],strictSelection:true,portraitId:'057fbd51-52f5-4404-b126-e5d75b8599f4',heroPortraitId:'f012a88f-44db-4e17-ba57-7f60bb7b5719',shownProductIds:['a759b44e-1329-47a6-a444-0c9feabcc0ce','f012a88f-44db-4e17-ba57-7f60bb7b5719']},
    ],
    chips:[
      {label:'Shoulders',selection:{piece:['Shoulder']}},
      {label:'Skirts',selection:{piece:['Skirt']}},
      {label:'Tops',selection:{piece:['Top']}},
      {label:'Gold',selection:{color:['Gold']}},
      {label:'Silver',selection:{color:['Silver']}},
      {label:'Futuristic',selection:{style:['Futuristic']}},
    ],
  },
  'bodysuits':{
    heroProductId:'65e36680-71ca-44ba-9873-f7c962928642',
    looks:[
      {heading:'Metallic and armor bodysuits',lowerPortraitOffsetX:-12,tileTitle:'Metallic & Armor\nBodysuits',subtitle:'SCULPTURAL LOOKS',selections:[{persona:['Warrior']}],strictSelection:true,portraitId:'6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f'},
      {heading:'Holographic bodysuits',lowerPortraitOffsetX:-7,tileTitle:'Holographic\nBodysuits',subtitle:'IRIDESCENT LOOKS',selections:[{color:['Holographic'],colorMode:'available'}],strictSelection:true,portraitId:'a97ca78f-ed0d-4f17-a18d-8d54efd2679a'},
      {heading:'Fantasy bodysuits with horns, wings and tails',lowerPortraitOffsetX:-8,tileTitle:'Fantasy\nBodysuits',subtitle:'HORNS, WINGS & TAILS',selections:[{style:['Fantasy']}],strictSelection:true,portraitId:'27786636-7021-4809-8e81-7f566a3436ae'},
      {heading:'Bodysuits for dance and go-go',lowerPortraitOffsetX:-6,tileTitle:'Dance & Go-Go\nBodysuits',subtitle:'STAGE & PERFORMANCE',selections:[{dance:['Go-Go Dancer']}],strictSelection:true,portraitId:'09f51ad4-6b90-4311-aa5a-54f91cf4b7bf'},
    ],
    chips:[
      {label:'Glam',selection:{style:['Glam']}},
      {label:'Fantasy',selection:{style:['Fantasy']}},
      {label:'Futuristic',selection:{style:['Futuristic']}},
      {label:'Holographic',selection:{color:['Holographic'],colorMode:'available'}},
    ],
  },
};

export function collectionUsesEditorialCanon(slug:string){return Object.prototype.hasOwnProperty.call(CANON,slug);}
export function editorialPresetLabels(f:ShopFilters){
  return [...f.piece,...f.part,...f.color.map(v=>f.colorMode==='available'?'Available: '+v:v),...f.style,...f.persona,...f.audience,...f.event,...f.effect,...f.performance,...f.dance,...f.material];
}
type Photo={src:string;alt:string;hover?:string;theme?:'neon-blue';position?:string;hoverPosition?:string};
function photo(product:StorefrontProduct|undefined):Photo|null{
  if(!product?.primary_image_url)return null;
  const hover=product.hover_image_url||product.secondary_image_url||'';
  return {src:product.primary_image_url,alt:product.primary_image_alt||product.card_title||product.h1||'',...(hover&&hover!==product.primary_image_url?{hover}: {})};
}
export type EditorialLook={entry:CollectionEditTile;tileTitle:string;subtitle:string;href:string|null;filterLabels:string[];filterKey:string;matchCount:number;photo:Photo|null;lowerPortraitOffsetX?:number;heroPhoto:Photo|null;shown:StorefrontProduct[]};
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
    const pinned=(conf?.shownProductIds||[]).flatMap(id=>{const p=byId.get(id);return p&&ids.has(id)?[p]:[];});
    const preferred=[...pinned,...curated.filter(p=>ids.has(p.canonical_product_id)),...source];
    const unique=[...new Map(preferred.map(p=>[p.canonical_product_id,p])).values()];
    const portrait=conf?.portraitId&&ids.has(conf.portraitId)?byId.get(conf.portraitId):undefined;
    const defaultArt=photo(portrait)||photo(unique.find(p=>p.primary_image_url));
    const art=conf?.lowerPhoto&&ids.has(conf.lowerPhoto.productId)?{src:conf.lowerPhoto.src,alt:conf.lowerPhoto.alt,position:conf.lowerPhoto.position}:defaultArt;
    // Explicit upper-only gallery pairs are allowed only for products in the same preset; lower artwork stays independent.
    const heroArt=conf?.heroTilePhoto&&ids.has(conf.heroTilePhoto.productId)?conf.heroTilePhoto.photo:photo(conf?.heroPortraitId&&ids.has(conf.heroPortraitId)?byId.get(conf.heroPortraitId):undefined)||defaultArt;
    return {entry:{...entry,heading:conf?.displayHeading||entry.heading,body:conf?.displayBody||entry.body},tileTitle:conf?.tileTitle||entry.heading,subtitle:conf?.subtitle||'',href:selected?.href||null,filterLabels:selected?editorialPresetLabels(selected.filters):[],filterKey:selected?selected.href.split('?')[1]?.split('#')[0]||'':'anchor',matchCount:source.length,photo:art,lowerPortraitOffsetX:conf?.lowerPortraitOffsetX,heroPhoto:heroArt,shown:unique.filter(p=>Boolean(p.primary_image_url)).slice(0,2)};
  });
  const featured=config.looks.slice(0,4).map(conf=>looks.find(l=>l.entry.heading===(conf.displayHeading||conf.heading)));
  if(featured.some(l=>!l?.heroPhoto))return null;
  const heroTiles=featured.flatMap(l=>l?.heroPhoto?[{key:l.entry.id,label:l.entry.heading,title:l.tileTitle,subtitle:l.subtitle,href:l.href||'#'+l.entry.id,filter:l.filterKey,photo:l.heroPhoto}]:[]);
  if(heroTiles.length!==4)return null;
  const heroPhoto=config.heroPhoto||photo(byId.get(config.heroProductId))||heroTiles[0].photo;
  const chips=config.chips.flatMap(({label,selection})=>{
    const filters={...defaultShopFilters(),...selection};
    const count=filterShopProducts(products,filters).length;
    return count>0&&count<products.length?[{label,href:catalogPageHref(1,filters,catalogPath)+'#catalog'}]:[];
  });
  return {looks,heroTiles,heroPhoto,chips};
}
