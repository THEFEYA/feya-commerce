import type {StorefrontProduct} from './types.ts';
import type {CollectionEditTile} from './collectionEditTiles.ts';
import type {CollectionArt} from '../config/collectionEditorialArt.ts';
import type {LookPresetSpec} from '../config/collectionLookPresets.ts';

export const BURNING_MAN_OWNER_PORTRAIT='/editorial/home-couture/burning-man-hero-owner-original-v2.webp';
const IDS={
  "womenArt": "ce899f23-b983-4ede-ae81-3348757b1c15",
  "womenGold": "457416ed-92b3-4450-a5b0-ff4e27ee11a2",
  "womenCyber": "a83b1b51-79be-4cae-a943-661060a34080",
  "womenHover": "3cffa988-7f84-4fbf-b6e2-67a6164f7dc2",
  "glamLowerArt": "481ca9fa-1100-439d-b52b-80caadba52a9",
  "glamArt": "5cd806f8-8aaa-4b6e-ae6a-4acc716677a2",
  "glamSilver": "a6a81b75-c4a2-4b64-a2a9-48a221b08dc1",
  "glamBlack": "3ec78c4d-7cdb-4628-aa3b-083acefcbe45",
  "glamHover": "df2227dc-3d74-4b19-848f-f9210e46dccd",
  "menArt": "8b321ebd-25ab-4d9b-ba30-2cfc3ba18094",
  "menShoulder": "b6e0171f-4d42-4d71-88b1-ee0d4e0e109e",
  "menGold": "f44cb59b-1632-4c86-b376-8afd205a6e63",
  "pairGoldSilver": "f012a88f-44db-4e17-ba57-7f60bb7b5719",
  "pairGoldBlack": "fefd1c3e-2fd1-47c9-970f-c30962c1a737",
  "alien": "d2a3b40c-fd74-4e25-93f5-cfce92b2d88b",
  "menNotApoc": "3ba4ec57-7b0f-41ea-911d-5988b5088f1b"
} as const;
const WOMEN='edit-desert-warrior-armor', GLAM='edit-goddess-and-skirt-sets', MEN='edit-mens-desert-armor', COUPLES='edit-couple-costumes';

// Existing released collection membership is unchanged. The owner explicitly
// corrected two style assignments and approved the named gold female warrior
// look. Scope the corrected presentation to this collection; no DB writes.
export function burningManOwnerProducts(products:StorefrontProduct[]):StorefrontProduct[]{
 return products.map(product=>{
  const f=product.facets;
  if(!f||!f.events.includes('Burning Man'))return product;
  const slug=product.product_slug||'';
  const removeApocalyptic=(product.canonical_product_id===IDS.alien&&slug.endsWith('-4337230946'))||(product.canonical_product_id===IDS.menNotApoc&&slug.endsWith('-4496005817'));
  const addWarrior=product.canonical_product_id===IDS.womenGold&&slug.endsWith('-4321539799')&&f.audience.includes('Women');
  if(!removeApocalyptic&&!addWarrior)return product;
  return {...product,facets:{...f,styles:removeApocalyptic?f.styles.filter(s=>s.toLowerCase().replace(/[- ]+/g,' ' )!=='post apocalyptic'):f.styles,personas:addWarrior?[...new Set([...f.personas,'Warrior'])]:f.personas}};
 });
}

export const BURNING_MAN_OWNER_PRESETS:Record<string,LookPresetSpec>={
 [WOMEN]:{audience:['Women'],persona:['Warrior']},
 [GLAM]:{style:['Glam','Futuristic']},
 [MEN]:{audience:['Men'],persona:['Warrior']},
 [COUPLES]:{audience:['Couples']},
};

// Keep all existing anchors. Lower rows are Women / Glam / Men / Couples,
// upper Women and Men are diagonal, as requested. Couple hero gallery pair
// stays in its existing primary/hover order; lower portrait uses photo 2.
export const BURNING_MAN_OWNER_ART:CollectionArt={
 heroOrder:[WOMEN,GLAM,COUPLES,MEN],
 looks:{
  [WOMEN]:{displayHeading:'Female Warrior Armor',displayBody:'Sculptural gold and silver armor, harnesses and statement pieces for powerful desert warrior looks.',image:{productId:IDS.womenArt,position:'68% 18%'},hover:{productId:IDS.womenHover,which:'secondary',position:'68% 18%'},lowerImage:{productId:IDS.womenArt,position:'72% 32%',zoom:1.24,shiftX:-10}},
  [GLAM]:{displayHeading:'Futuristic & Glam Costumes',displayBody:'Mirror finishes, sculpted bodysuits and glamorous festival sets that catch the desert light.',image:{productId:IDS.glamArt,position:'50% 68%'},hover:{productId:IDS.glamHover,position:'50% 68%'},lowerImage:{productId:IDS.glamLowerArt,position:'50% 24%'}},
  [MEN]:{displayHeading:'Men’s Desert Armor Outfits',displayBody:'Gold and silver warrior armor, sculpted shoulders and layered pieces for striking desert festival looks.',image:{productId:IDS.menArt,position:'50% 24%'},hover:{productId:IDS.menArt,which:'secondary',position:'50% 24%'},lowerImage:{productId:IDS.menArt,position:'50% 18%'}},
  [COUPLES]:{image:{productId:IDS.pairGoldSilver,position:'50% 30%'},hover:{productId:IDS.pairGoldBlack,position:'50% 30%'},lowerImage:{productId:IDS.pairGoldSilver,which:'secondary',position:'68% 15%',shiftX:-8},includePortraitCard:true},
 },
};

// Native template reserves the first pick as the cover. For the two couples
// only, use the second as the reserved pick and restore it after the first,
// giving two distinct cards while art overrides retain the original hero.
const PICK_ORDER:Record<string,readonly string[]>={
 [WOMEN]:[IDS.womenArt,IDS.womenGold,IDS.womenCyber],
 [GLAM]:[IDS.glamArt,IDS.glamSilver,IDS.glamBlack],
 [MEN]:[IDS.menArt,IDS.menShoulder,IDS.menGold],
 [COUPLES]:[IDS.pairGoldBlack,IDS.pairGoldSilver],
};
export function burningManOwnerEntry(entry:CollectionEditTile,products:StorefrontProduct[]):CollectionEditTile{
 const order=PICK_ORDER[entry.id];if(!order)return entry;
 const byId=new Map(products.map(p=>[p.canonical_product_id,p]));
 const picks=order.flatMap(id=>{const p=byId.get(id);return p?.product_slug&&p.primary_image_url?[{productId:id,label:p.card_title||p.h1||entry.heading,slug:p.product_slug,imageUrl:p.primary_image_url,imageAlt:p.primary_image_alt||p.card_title||entry.heading}]:[]});
 if(picks.length!==order.length)return entry; // never invent a missing product
 return {...entry,picks,imageUrl:picks[0].imageUrl,imageAlt:picks[0].imageAlt};
}
