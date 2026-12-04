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

// Owner correction 2026-12-02: editorial art is independent of the product-card pair.
// The original gallery masters remain unchanged. No global collection styles are changed.
const GOLD_BLACK_DANCER='df030151-5853-46c1-be89-06f059224a44';
const BLACK_RED_BODYSUIT='09f51ad4-6b90-4311-aa5a-54f91cf4b7bf';
const ORIGINAL_BODYSUIT_PORTRAIT='ffa74da5-c2e1-4c3a-b460-50d1aae09f56';
const SILVER_DANCER='e46d7064-6d80-42db-b321-beb8bbdccc69';
export const GO_GO_HERO_PRODUCT='12111ddc-2364-4861-bd93-4bbc27ae4b28';
const GOLD_BODY_HARNESS='40384eea-fd82-40f4-98e7-804383c42796';
const ORIGINAL_SKIRT_TILE='dcd0d24a-473b-4592-b56f-466fda984b1e';
const RED_COSMIC='1ff57e72-8360-4f9c-8e9c-768b66fe29e5';
const RED_SHOWGIRL='e7238b1d-565c-4c4d-a7ae-a4402de80720';
export const GO_GO_RED_STANDING_PHOTO='https://i.etsystatic.com/54033853/r/il/4c5504/7750447639/il_fullxfull.7750447639_6ho6.jpg';
export const GO_GO_APPROVED_HERO='/editorial/go-go-looks/go-go-hero-gold-black-natural-v2.webp';
export const GO_GO_APPROVED_RED='/editorial/go-go-looks/go-go-futuristic-red-approved-v1.webp';
type LookSpec={heading:string;tileTitle:string;subtitle:string;body:string;selection:Partial<ShopFilters>;ids:string[];heroArtId?:string;lowerArtId?:string;lowerPosition?:string;lowerPortraitOffsetX?:number;lowerGallery?:{src:string;alt:string;position:string}};
const LOOKS:LookSpec[]=[
 {heading:'Bodysuits for go-go dancers',tileTitle:'Dance\nBodysuits',subtitle:'ONE-PIECE LOOKS',body:'Start with a bodysuit and choose a design with the coverage and accessories you need. Some sets also offer matching leg covers or a skirt; check the configuration for the exact pieces.',selection:{piece:['Bodysuit']},ids:[GOLD_BLACK_DANCER,BLACK_RED_BODYSUIT],heroArtId:BLACK_RED_BODYSUIT,lowerArtId:ORIGINAL_BODYSUIT_PORTRAIT,lowerPosition:'68% 15%'},
 {heading:'Skirt looks for dance performances',tileTitle:'Skirt &\nStage Looks',subtitle:'MIX & MATCH',body:'Find skirt designs styled with sculptural tops and harnesses for club and stage looks. Choose a skirt-only or complete-set option where available.',selection:{piece:['Skirt']},ids:[GO_GO_HERO_PRODUCT,SILVER_DANCER],heroArtId:ORIGINAL_SKIRT_TILE,lowerArtId:GOLD_BODY_HARNESS,lowerPosition:'58% 20%',lowerPortraitOffsetX:-15},
 {heading:'Futuristic go-go costumes',tileTitle:'Futuristic\nDance Looks',subtitle:'SCULPTURAL STYLE',body:'Explore sculptural silhouettes, geometric details and metallic-looking finishes for themed performances. Check each costume’s construction and included components before choosing it for a particular routine.',selection:{style:['Futuristic']},ids:[RED_SHOWGIRL,'12111ddc-2364-4861-bd93-4bbc27ae4b28'],heroArtId:RED_COSMIC,lowerArtId:RED_COSMIC,lowerPortraitOffsetX:-17,lowerGallery:{src:GO_GO_APPROVED_RED,alt:'AI-assisted editorial portrait of the red futuristic costume with separate riveted red shin segments on transparent backing',position:'58% 10%'}},
 {heading:'Go-go costumes for men',tileTitle:'Men’s Go-Go\nCostumes',subtitle:'STAGE & CLUB',body:'Discover men’s stage looks with harnesses, shoulder pieces and other costume components. Compare the available configurations and sizing on each product page.',selection:{audience:['Men']},lowerPortraitOffsetX:-12,ids:['b0b2a75c-f301-45d6-857c-dd6575862619','4da73818-2f50-43de-b326-8b2c63b17983','e2d129b4-eb97-4ab4-ad6b-dfaef040b5fa']},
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
   const matchedArt=(id:string|undefined)=>id&&matched.has(id)?photo(byId.get(id)):null;
   const lowerMaster=matchedArt(spec.lowerArtId);
   const heroArt=matchedArt(spec.heroArtId)||photo(shown[0]);
   const baseArt=lowerMaster&&spec.lowerGallery?spec.lowerGallery:lowerMaster||photo(shown[0]);
   const art=baseArt&&spec.lowerPosition?{...baseArt,position:spec.lowerPosition}:baseArt;
   // Don't publish an arbitrary or empty four-tile design if the scope changes.
   if(matches.length<3||matches.length>=products.length||shown.length<2||!art||!heroArt)return null;
   const entry:CollectionEditTile={id:collectionEditAnchor(spec.heading),heading:spec.heading,body:spec.body,imageUrl:art.src,imageAlt:art.alt,objectPosition:spec.lowerPosition||(spec.lowerGallery&&lowerMaster?spec.lowerGallery.position:collectionEditObjectPosition(spec.heading)),picks:shown.map(p=>({productId:p.canonical_product_id,label:p.card_title||p.h1||spec.heading,slug:p.product_slug||p.canonical_product_id,imageUrl:p.primary_image_url||null,imageAlt:p.primary_image_alt||p.card_title||spec.heading}))};
   const href=catalogPageHref(1,filters,GO_GO_PREVIEW_PATH)+'#catalog';
   looks.push({entry,tileTitle:spec.tileTitle,subtitle:spec.subtitle,href,filterLabels:['Go-Go Dancer',...editorialPresetLabels(filters)],filterKey:href.split('?')[1]?.split('#')[0]||'',matchCount:matches.length,photo:art,heroPhoto:heroArt,lowerPortraitOffsetX:spec.lowerPortraitOffsetX,shown});
 }
 // Owner superseded the generated hero: use the exact first native listing photo.
 const heroPhoto=photo(byId.get(GO_GO_HERO_PRODUCT))||photo(byId.get(SILVER_DANCER))||looks[0].heroPhoto;
 if(!heroPhoto)return null;
 const heroTiles=looks.flatMap(l=>l.heroPhoto&&l.href?[{key:l.entry.id,label:l.entry.heading,title:l.tileTitle,subtitle:l.subtitle,href:l.href,filter:l.filterKey,photo:l.heroPhoto}]:[]);
 const chips=([{label:'Gold',selection:{color:['Gold']}},{label:'Silver',selection:{color:['Silver']}},{label:'Glam',selection:{style:['Glam']}},{label:'Leg Covers',selection:{piece:['Leg Covers']}}] as {label:string;selection:Partial<ShopFilters>}[]).flatMap(({label,selection})=>{
   const filters={...defaultShopFilters(),...selection};const n=filterShopProducts(products,filters).length;
   return n>=3&&n<products.length?[{label,href:catalogPageHref(1,filters,GO_GO_PREVIEW_PATH)+'#catalog'}]:[];
 });
 return {looks,heroTiles,heroPhoto,chips};
}
