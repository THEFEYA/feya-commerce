import type {StorefrontProduct} from './types.ts';
import {catalogPageHref,defaultShopFilters,filterShopProducts,type ShopFilters} from './shopCatalogNavigation.ts';
import {collectionEditAnchor,collectionEditObjectPosition,type CollectionEditTile} from './collectionEditTiles.ts';
import {editorialPresetLabels,type EditorialCanonModel,type EditorialLook} from './collectionEditorialCanon.ts';

export const GO_GO_PREVIEW_PATH='/collections/go-go-dancer-outfits';
export const GO_GO_TITLE='Go-Go Dancer Outfits';
export const GO_GO_INTRO='Explore handmade go-go dancer outfits for club shows, stage performances and themed events: sculptural bodysuits, skirt looks, futuristic costumes and styles for men. Choose a complete set or an individual piece where the product offers that option. Materials, included accessories and sizing vary by design. If you have a show date or need costumes for several performers, contact us with your requirements before ordering.';
export const GO_GO_FAQ=[
 {q:'Can I order only part of a costume?',a:'Check the available configurations on the product page. Some designs can be ordered as separate pieces; others are offered as a complete set. The listed configuration determines what is included, not every accessory shown in the photo.'},
 {q:'How should I choose a size for a performance?',a:'Use the individual size guide and send us your measurements if you need help. Tell us about the type of performance and the movement required; suitability depends on the construction of each design.'},
 {q:'Are these costumes made of metal?',a:'The metallic-looking designs use materials such as mirror-finish vegan leather or acrylic, depending on the product. Read the material description on the individual listing.'},
 {q:'Can I order for a group or a fixed show date?',a:'Send us the event date, destination, quantities, preferred design and measurements before ordering. We can discuss the options and confirm what is feasible for your deadline.'},
] as const;

type LookSpec={heading:string;tileTitle:string;subtitle:string;body:string;selection:Partial<ShopFilters>;ids:string[]};
const LOOKS:LookSpec[]=[
 {heading:'Bodysuits for go-go dancers',tileTitle:'Dance\nBodysuits',subtitle:'ONE-PIECE LOOKS',body:'Start with a bodysuit and choose a design with the coverage and accessories you need. Some sets also offer matching leg covers or a skirt; check the configuration for the exact pieces.',selection:{piece:['Bodysuit']},ids:['ffa74da5-c2e1-4c3a-b460-50d1aae09f56','09f51ad4-6b90-4311-aa5a-54f91cf4b7bf']},
 {heading:'Skirt looks for dance performances',tileTitle:'Skirt &\nStage Looks',subtitle:'MIX & MATCH',body:'Find skirt designs styled with sculptural tops and harnesses for club and stage looks. Choose a skirt-only or complete-set option where available.',selection:{piece:['Skirt']},ids:['dcd0d24a-473b-4592-b56f-466fda984b1e','40384eea-fd82-40f4-98e7-804383c42796']},
 {heading:'Futuristic go-go costumes',tileTitle:'Futuristic\nDance Looks',subtitle:'SCULPTURAL STYLE',body:'Explore sculptural silhouettes, geometric details and metallic-looking finishes for themed performances. Check each costume’s construction and included components before choosing it for a particular routine.',selection:{style:['Futuristic']},ids:['1ff57e72-8360-4f9c-8e9c-768b66fe29e5','12111ddc-2364-4861-bd93-4bbc27ae4b28']},
 {heading:'Go-go costumes for men',tileTitle:'Men’s Go-Go\nCostumes',subtitle:'STAGE & CLUB',body:'Discover men’s stage looks with harnesses, shoulder pieces and other costume components. Compare the available configurations and sizing on each product page.',selection:{audience:['Men']},ids:['b0b2a75c-f301-45d6-857c-dd6575862619','4da73818-2f50-43de-b326-8b2c63b17983','e2d129b4-eb97-4ab4-ad6b-dfaef040b5fa']},
];

export function goGoPreviewProducts(products:StorefrontProduct[]){
 return filterShopProducts(products,{...defaultShopFilters(),dance:['Go-Go Dancer']});
}

function photo(p:StorefrontProduct|undefined){
 if(!p?.primary_image_url)return null;
 const hover=p.secondary_image_url||p.hover_image_url||'';
 return {src:p.primary_image_url,alt:p.primary_image_alt||p.card_title||p.h1||'',...(hover&&hover!==p.primary_image_url?{hover}:{})};
}

/** This prototype is a locked discovery scope, not a released search owner. */
export function buildGoGoEditorialPreview(allProducts:StorefrontProduct[]):EditorialCanonModel|null{
 const products=goGoPreviewProducts(allProducts);
 const byId=new Map(products.map(p=>[p.canonical_product_id,p]));
 const looks:EditorialLook[]=[];
 for(const spec of LOOKS){
   const filters={...defaultShopFilters(),...spec.selection};
   const matches=filterShopProducts(products,filters);
   const matched=new Set(matches.map(p=>p.canonical_product_id));
   const pinned=spec.ids.flatMap(id=>{const p=byId.get(id);return p&&matched.has(id)&&p.primary_image_url?[p]:[]});
   const shown=[...new Map([...pinned,...matches.filter(p=>p.primary_image_url)].map(p=>[p.canonical_product_id,p])).values()].slice(0,2);
   const art=photo(shown[0]);
   // Don't publish an arbitrary or empty four-tile design if the scope changes.
   if(matches.length<3||matches.length>=products.length||shown.length<2||!art)return null;
   const entry:CollectionEditTile={id:collectionEditAnchor(spec.heading),heading:spec.heading,body:spec.body,imageUrl:art.src,imageAlt:art.alt,objectPosition:collectionEditObjectPosition(spec.heading),picks:shown.map(p=>({productId:p.canonical_product_id,label:p.card_title||p.h1||spec.heading,slug:p.product_slug||p.canonical_product_id,imageUrl:p.primary_image_url||null,imageAlt:p.primary_image_alt||p.card_title||spec.heading}))};
   const href=catalogPageHref(1,filters,GO_GO_PREVIEW_PATH)+'#catalog';
   looks.push({entry,tileTitle:spec.tileTitle,subtitle:spec.subtitle,href,filterLabels:['Go-Go Dancer',...editorialPresetLabels(filters)],filterKey:href.split('?')[1]?.split('#')[0]||'',matchCount:matches.length,photo:art,heroPhoto:art,shown});
 }
 const heroPhoto=photo(byId.get('e46d7064-6d80-42db-b321-beb8bbdccc69'))||looks[0].heroPhoto;
 if(!heroPhoto)return null;
 const heroTiles=looks.flatMap(l=>l.heroPhoto&&l.href?[{key:l.entry.id,label:l.entry.heading,title:l.tileTitle,subtitle:l.subtitle,href:l.href,filter:l.filterKey,photo:l.heroPhoto}]:[]);
 const chips=([{label:'Gold',selection:{color:['Gold']}},{label:'Silver',selection:{color:['Silver']}},{label:'Glam',selection:{style:['Glam']}},{label:'Leg Covers',selection:{piece:['Leg Covers']}}] as {label:string;selection:Partial<ShopFilters>}[]).flatMap(({label,selection})=>{
   const filters={...defaultShopFilters(),...selection};const n=filterShopProducts(products,filters).length;
   return n>=3&&n<products.length?[{label,href:catalogPageHref(1,filters,GO_GO_PREVIEW_PATH)+'#catalog'}]:[];
 });
 return {looks,heroTiles,heroPhoto,chips};
}
