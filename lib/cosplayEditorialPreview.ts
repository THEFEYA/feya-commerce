import type {StorefrontProduct} from './types.ts';
import {catalogPageHref,defaultShopFilters,filterShopProducts,type ShopFilters} from './shopCatalogNavigation.ts';
import {collectionEditAnchor,collectionEditObjectPosition,type CollectionEditTile} from './collectionEditTiles.ts';
import {editorialPresetLabels,type EditorialCanonModel,type EditorialLook} from './collectionEditorialCanon.ts';

export const COSPLAY_PREVIEW_PATH='/collections/cosplay-costumes';
export const COSPLAY_TITLE='Cosplay Costumes';
export const COSPLAY_INTRO='Create a character of your own with TheFEYA’s original cosplay costumes. Discover dark fantasy, glamorous gold designs, futuristic silhouettes and otherworldly looks. Start with an existing design, then explore available sizes, colours and matching pieces. We can discuss individual adjustments to the design, rather than recreating another character or making an entirely new costume from a supplied sketch. The selected configuration determines the included items.';
export const COSPLAY_FAQ=[
 {q:'Do you make replicas of existing characters?',a:'Our collection features original TheFEYA designs. Choose from our existing costumes and accessories to build your own character look.'},
 {q:'Can I adapt an existing costume to my character?',a:'Choose a TheFEYA design first. Depending on the piece, we can discuss sizing, colour, length, material options or compatible accessories. Send your measurements and requested changes before ordering so we can confirm what is feasible while preserving our original design.'},
 {q:'What comes with a costume?',a:'The selected configuration on the product page determines the included items. A mask, headpiece, wings, spine or tail shown in a photo may be part of a set rather than separately purchasable.'},
 {q:'Can I order for a particular event?',a:'Contact us with your event date, destination, chosen design and measurements before ordering so that we can discuss production and delivery options.'},
] as const;

type LookSpec={heading:string;tileTitle:string;subtitle:string;body:string;selection:Partial<ShopFilters>;ids:string[];artId:string};
const LOOKS:LookSpec[]=[
 {heading:'Dark fantasy costumes',tileTitle:'Dark\nFantasy',subtitle:'GOTHIC HALLOWEEN',body:'Create a dramatic dark fantasy character for Halloween or a themed performance with black gothic silhouettes, witch-inspired headpieces, sculptural bodysuits and other statement pieces. Select the configuration that matches your look.',selection:{color:['Black'],style:['Goth'],event:['Halloween']},artId:'83ea907b-a523-47cf-834f-5a1b16b80339',ids:['83ea907b-a523-47cf-834f-5a1b16b80339','5124ce7f-daf1-45f7-bbe2-0f97f17ecaea']},
 {heading:'Golden Fantasy Couture',tileTitle:'Golden\nGlamour',subtitle:'FANTASY COUTURE',body:'Bring a glamorous golden character to life with original fantasy costumes, sculptural corsets, warrior silhouettes and dramatic headpieces. Mix compatible pieces or choose a complete look where offered.',selection:{color:['Gold'],style:['Fantasy']},artId:'641ba42d-8ad9-4178-b0c6-d41c14fc8f66',ids:['641ba42d-8ad9-4178-b0c6-d41c14fc8f66','4243eca2-4f2a-4a63-a352-b71e9fcb8256']},
 {heading:'Silver Futuristic Cosplay',tileTitle:'Futuristic\nCosplay',subtitle:'SILVER & SCULPTURAL',body:'Imagine an original sci-fi character with silver futuristic costumes, robot-inspired silhouettes, decorative armor and sculptural pieces. These metallic-looking designs offer a fashion-led interpretation of the future; check each product’s materials and construction.',selection:{color:['Silver'],style:['Futuristic']},artId:'13300fb8-c39d-476f-9485-75747c4e6599',ids:['13300fb8-c39d-476f-9485-75747c4e6599','7bb70eab-b2f5-4079-96e7-d116484d1466' ]},
 {heading:'Otherworldly Cosplay Characters',tileTitle:'Otherworldly\nCharacters',subtitle:'MASKS & WINGS',body:'Create a character beyond the ordinary with animal-inspired masks, alien silhouettes, winged costumes and other sculptural head-and-body designs. Start with a mask or winged look and choose the available configuration; pieces can be ordered separately only where offered.',selection:{piece:['Mask','Wings']},artId:'12a0faf1-9c3c-44e2-bbf1-1583ac309a46',ids:['12a0faf1-9c3c-44e2-bbf1-1583ac309a46','c9ec5047-d7ca-4a97-9247-8d3fb56a3953']},
];
// Reviewed near-duplicate gallery/configuration families: editorial diversity only.
// The real saved filters still return every existing canonical card without altering Product DNA.
const RELATED_DESIGNS=[
 ['83ea907b-a523-47cf-834f-5a1b16b80339','340b160f-93e3-4389-866f-df79cc14dea8'],
 ['c661cd70-55e4-445e-97ab-591e22d02221','6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f'],
 ['6ddd240e-01ae-4ac8-800e-3a14dbac64a0','b9a476c7-b902-4fea-bead-ec5b2275e835'],
 ['51d879ce-f762-4307-b896-efcb2ffd64e9','bc59df1d-edd3-4e63-9393-175c28d9be2b'],
 ['12a0faf1-9c3c-44e2-bbf1-1583ac309a46','74634519-add3-490f-8ef3-3b4d74a7ca7d'],
 ['cb31d61b-027c-4c47-b7ba-bf16283ada9c','27786636-7021-4809-8e81-7f566a3436ae'],
 ['73735bd6-82e7-48fa-8b2e-235a13bbf4b0','31bde143-e483-454b-a397-14bcffa47f20'],
 ['a767a1c1-65e7-4c0a-bd18-7a92f8ea4986','8223ea35-644b-4bd8-bd05-4ba7810b116a','b18d342a-c323-4f11-8c98-d5eb5f543e12','a74a2415-92a4-488c-b4d2-7bdeb601a0c4'],
];
const relatedKey=(p:StorefrontProduct)=>RELATED_DESIGNS.find(ids=>ids.includes(p.canonical_product_id))?.[0]||p.canonical_product_id;
function distinctLooks(products:StorefrontProduct[]){const seen=new Set<string>();return products.filter(p=>{const key=relatedKey(p);if(seen.has(key))return false;seen.add(key);return true;});}
// Base membership is the existing approved event facet, not an expanded SEO collection.
export function cosplayPreviewProducts(products:StorefrontProduct[]){
 return filterShopProducts(products,{...defaultShopFilters(),event:['Cosplay']});
}
function photo(p:StorefrontProduct|undefined){
 if(!p?.primary_image_url)return null;
 const hover=p.hover_image_url||p.secondary_image_url||'';
 return {src:p.primary_image_url,alt:p.primary_image_alt||p.card_title||p.h1||'',...(hover&&hover!==p.primary_image_url?{hover}:{})};
}
export function buildCosplayEditorialPreview(allProducts:StorefrontProduct[]):EditorialCanonModel|null{
 const products=cosplayPreviewProducts(allProducts);
 const byId=new Map(products.map(p=>[p.canonical_product_id,p]));
 const looks:EditorialLook[]=[];
 for(const spec of LOOKS){
  const filters={...defaultShopFilters(),...spec.selection};
  const matches=[...new Map(filterShopProducts(products,filters).map(p=>[p.canonical_product_id,p])).values()];
  if(distinctLooks(matches).length<4||matches.length>=products.length)return null;
  const eligible=matches.filter(p=>p.primary_image_url);
  const matched=new Set(eligible.map(p=>p.canonical_product_id));
  const pinned=spec.ids.flatMap(id=>{const p=byId.get(id);return p&&matched.has(id)?[p]:[]});
  const shown=distinctLooks([...pinned,...eligible]).slice(0,2);
  const art=photo(matched.has(spec.artId)?byId.get(spec.artId):shown[0]);
  if(shown.length<2||!art)return null;
  const entry:CollectionEditTile={id:collectionEditAnchor(spec.heading),heading:spec.heading,body:spec.body,imageUrl:art.src,imageAlt:art.alt,objectPosition:collectionEditObjectPosition(spec.heading),picks:shown.map(p=>({productId:p.canonical_product_id,label:p.card_title||p.h1||spec.heading,slug:p.product_slug||p.canonical_product_id,imageUrl:p.primary_image_url||null,imageAlt:p.primary_image_alt||p.card_title||spec.heading}))};
  const href=catalogPageHref(1,filters,COSPLAY_PREVIEW_PATH)+'#catalog';
  looks.push({entry,tileTitle:spec.tileTitle,subtitle:spec.subtitle,href,filterLabels:['Cosplay',...editorialPresetLabels(filters)],filterKey:href.split('?')[1]?.split('#')[0]||'',matchCount:matches.length,photo:art,heroPhoto:art,shown});
 }
 // Native catalogue photo only: temporary hero, not owner-approved artwork.
 const heroPhoto=photo(byId.get('27786636-7021-4809-8e81-7f566a3436ae'))||looks[0].heroPhoto;
 if(!heroPhoto)return null;
 const heroTiles=looks.flatMap(l=>l.heroPhoto&&l.href?[{key:l.entry.id,label:l.entry.heading,title:l.tileTitle,subtitle:l.subtitle,href:l.href,filter:l.filterKey,photo:l.heroPhoto}]:[]);
 const chips=([{label:'Horns',selection:{piece:['Horns']}},{label:'Masks',selection:{piece:['Mask']}},{label:'Spines & Tails',selection:{piece:['Tail','Spine']}},{label:'Bodysuits',selection:{piece:['Bodysuit']}}] as {label:string;selection:Partial<ShopFilters>}[]).flatMap(({label,selection})=>{
  const filters={...defaultShopFilters(),...selection};const matches=filterShopProducts(products,filters);
  return distinctLooks(matches).length>=4&&matches.length<products.length?[{label,href:catalogPageHref(1,filters,COSPLAY_PREVIEW_PATH)+'#catalog'}]:[];
 });
 return {looks,heroTiles,heroPhoto,chips};
}
