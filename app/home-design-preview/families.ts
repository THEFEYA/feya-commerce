import {defaultShopFilters,filterShopProducts,shopPageHref} from '@/lib/shopCatalogNavigation';
import type {ShopFilters} from '@/lib/shopCatalogNavigation';
import type {StorefrontProduct} from '@/lib/types';

type FamilySpec={id:string;label:string;lines:string[];piece?:string[];part?:string[];preferred:string[];tone:string;position:string;cutout?:{productId:string;src:string}};
export type FamilyTile={id:string;label:string;lines:string[];href:string;count:number;imageUrl:string;imageAlt:string;position:string;tone:string;cutout?:string;productId:string};

// Same existing shop filters, not new SEO owners. Order balances catalogue
// coverage, established discovery and owner-selected understandable families.
export const HOME_FAMILIES:FamilySpec[]=[
 {id:'full-looks',label:'Full Looks',lines:['Full','Looks'],piece:['Full Look'],preferred:['0403df9f-3ff9-498d-b3d9-69ad64b3dd4c','12111ddc-2364-4861-bd93-4bbc27ae4b28'],tone:'#806850',position:'50% 20%'},
 {id:'bodysuits',label:'Bodysuits',lines:['Bodysuits'],piece:['Bodysuit'],preferred:['df030151-5853-46c1-be89-06f059224a44','65e36680-71ca-44ba-9873-f7c962928642'],tone:'#9e8d83',position:'50% 17%',cutout:{productId:'df030151-5853-46c1-be89-06f059224a44',src:'/editorial/home-couture/bodysuit-provisional.webp'}},
 {id:'arms',label:'Arms & Shoulders',lines:['Arms &','Shoulders'],part:['Arms'],preferred:['043406cd-0a96-45c5-8796-57c5cc4b276e'],tone:'#c08c4b',position:'50% 24%'},
 {id:'tops',label:'Tops & Bras',lines:['Tops &','Bras'],piece:['Tops & Bras'],preferred:['40384eea-fd82-40f4-98e7-804383c42796','ffbf1db6-6fae-4606-afbe-013415d6421d'],tone:'#bd8b52',position:'50% 25%'},
 {id:'skirts',label:'Skirts',lines:['Skirts'],piece:['Skirt'],preferred:['ffbf1db6-6fae-4606-afbe-013415d6421d','04099215-8328-4238-82dd-876bc3f2afdb'],tone:'#947c60',position:'50% 36%'},
 {id:'harnesses',label:'Harnesses',lines:['Harnesses'],piece:['Full Body Harness','Harness'],preferred:['88d4332c-95bc-4859-a31e-33d6ee89fb4d'],tone:'#7c7976',position:'50% 24%'},
 {id:'head-face',label:'Head & Face',lines:['Head &','Face'],part:['Head & Face'],preferred:['5e034423-6c04-459b-b7d7-0d10ad564c4e','3ff937a2-838f-4986-be64-07b11faf8d17'],tone:'#c5a16b',position:'50% 12%'},
 {id:'corsets',label:'Corsets',lines:['Corsets'],piece:['Corset'],preferred:['f36acd08-1591-4e15-8ad2-96bc22ec4b77','72d8461a-1f64-40eb-b3f7-959a19a0c8fa'],tone:'#9e9b9e',position:'50% 25%'},
 {id:'special',label:'Special Pieces',lines:['Special','Pieces'],part:['Special'],preferred:['74634519-add3-490f-8ef3-3b4d74a7ca7d','e7238b1d-565c-4c4d-a7ae-a4402de80720'],tone:'#a37f9d',position:'50% 20%'},
];
export function familyFilters(spec:FamilySpec):ShopFilters{
 return {...defaultShopFilters(),piece:spec.piece||[],part:spec.part||[]};
}
export function homeFamilyTiles(products:StorefrontProduct[]):FamilyTile[]{
 return HOME_FAMILIES.flatMap(spec=>{
  const filters=familyFilters(spec), matches=filterShopProducts(products,filters);
  if(!matches.length)return [];
  const cover=spec.preferred.map(id=>matches.find(p=>p.canonical_product_id===id&&p.primary_image_url)).find(Boolean)||matches.find(p=>p.primary_image_url);
  if(!cover?.primary_image_url)return [];
  return [{id:spec.id,label:spec.label,lines:spec.lines,href:shopPageHref(1,filters),count:matches.length,imageUrl:cover.primary_image_url,imageAlt:cover.primary_image_alt||spec.label,position:spec.position,tone:spec.tone,cutout:spec.cutout?.productId===cover.canonical_product_id?spec.cutout.src:undefined,productId:cover.canonical_product_id}];
 });
}
