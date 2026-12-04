import type {StorefrontProduct} from './types.ts';
import type {CollectionEditTile} from './collectionEditTiles.ts';
import type {CollectionArt} from '../config/collectionEditorialArt.ts';
import type {ShopFilters} from './shopCatalogNavigation.ts';
import {SCULPTURAL_SKIRTS_LOOK,SCULPTURAL_SKIRTS_LABEL} from './festivalSkirtsLook.ts';

const IDS={
  "silverArt": "657bd6d8-fbe1-4441-abad-f574e3380897",
  "silverHover": "e247cf0a-cea9-4570-ab68-c8a5505a7845",
  "silverBra": "9d1d101d-e1d1-48fd-ac41-65c07dd5ce05",
  "silverBM": "79754caa-9c09-4241-8c08-d0c9e60db460",
  "amazon": "a875757c-140d-4fea-83f9-93098406c3b1",
  "stageSilver": "d0625355-308f-4edd-9c28-e358491c12a3",
  "burnGold": "df2227dc-3d74-4b19-848f-f9210e46dccd",
  "whiteSilver": "f6b85532-eae2-4036-badc-401141c2ad6e",
  "armorGold": "9c845a5a-666a-47b4-99d6-9f0a393bfa1c",
  "pointed": "12111ddc-2364-4861-bd93-4bbc27ae4b28",
  "red": "1ff57e72-8360-4f9c-8e9c-768b66fe29e5",
  "cosmicGold": "d06ab9d9-52c5-4f8c-b583-d9e5316eb69c",
  "headpiece": "2b8d122f-5830-4bc6-8e11-7e3ae594c9b2",
  "black": "b6fe4fd9-400d-4fc4-a6e1-2e1dee936371"
} as const;
const SILVER='edit-metallic-skirt-and-top-sets', ARMOR='edit-armor-skirts';
export const FESTIVAL_SKIRTS_OWNER_PORTRAIT='https://i.etsystatic.com/54033853/r/il/0210a4/6696170658/il_fullxfull.6696170658_mjzp.jpg';

// The existing collection already provides the Skirt scope. Silver is
// the same photographed color filter used by the rest of the catalog.
// Sculptural is an explicitly curated look (not a fabricated style).
export const FESTIVAL_SKIRTS_OWNER_PRESETS:Record<string,Partial<ShopFilters>>={
 [SILVER]:{color:['Silver']},
 'edit-holographic-and-white-skirts':{color:['White','Holographic']},
 [ARMOR]:{look:SCULPTURAL_SKIRTS_LOOK},
};
export const FESTIVAL_SKIRTS_OWNER_ART:CollectionArt={
 hiddenChips:['mirror','glam'],
 looks:{
  [SILVER]:{
    displayHeading:'Silver & Metallic Skirts',displayBody:'Silver skirts and matching sets with glossy chrome finishes for festival, rave and stage looks.',
    image:{productId:IDS.silverArt,position:'50% 68%'},hover:{productId:IDS.silverHover,position:'50% 68%'},
    lowerPortraitOffsetX:-6,
  },
  'edit-fringe-skirts-that-move':{lowerPortraitOffsetX:-8},
  'edit-holographic-and-white-skirts':{lowerPortraitOffsetX:-9},
  [ARMOR]:{
    displayHeading:SCULPTURAL_SKIRTS_LABEL,displayBody:'Architectural silhouettes, sculpted shapes, segmented panels and armor-inspired skirts for striking festival and stage looks.',
    image:{productId:IDS.amazon,position:'50% 64%'},hover:{productId:IDS.amazon,which:'secondary',position:'50% 64%'},
    lowerImage:{productId:IDS.amazon,position:'50% 32%'},lowerPortraitOffsetX:-7,
  },
 }
};
const PICKS:Record<string,readonly string[]>={
 [SILVER]:[IDS.silverArt,IDS.silverBra,IDS.silverBM],
 [ARMOR]:[IDS.amazon,IDS.stageSilver,IDS.burnGold],
};
export function festivalSkirtsOwnerEntry(entry:CollectionEditTile,products:StorefrontProduct[]):CollectionEditTile{
 const order=PICKS[entry.id];if(!order)return entry;
 const byId=new Map(products.map(p=>[p.canonical_product_id,p]));
 const picks=order.flatMap(id=>{const p=byId.get(id);return p?.product_slug&&p.primary_image_url?[{productId:id,label:p.card_title||p.h1||entry.heading,slug:p.product_slug,imageUrl:p.primary_image_url,imageAlt:p.primary_image_alt||p.card_title||entry.heading}]:[]});
 if(picks.length!==order.length)return entry;
 return {...entry,picks,imageUrl:picks[0].imageUrl,imageAlt:picks[0].imageAlt};
}
