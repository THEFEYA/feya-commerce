import type {StorefrontProduct} from '@/lib/types';
import {COLLECTION_DISCOVERY_PATHS} from '../../config/collectionDiscoveryPaths.ts';

// Hero arc of the owner-supplied homepage reference (2026-12-02): "Shop by collection".
// Every tile links to an existing live collection or an existing shop facet; no new SEO owners.
// Images are existing owner-approved editorial crops or the product's own listing photo until
// the owner supplies the category silhouettes (cut-out figures that rise above the frame).
type CollectionSpec={
 id:string;
 label:string;
 lines:string[];
 href:string;
 productId?:string;
 image?:string;
 cutout?:string;
 position:string;
 tone:string;
};
export type CollectionTile={id:string;label:string;lines:string[];href:string;imageUrl:string;imageAlt:string;position:string;tone:string;cutout?:string};

export const HOME_COLLECTIONS:CollectionSpec[]=[
 {id:'futuristic-outfits',label:'Futuristic Outfits',lines:['Futuristic','Outfits'],href:'/shop?style=Futuristic',image:'/editorial/home-couture/futuristic-card-cutout-v1.webp',cutout:'/editorial/home-couture/futuristic-card-cutout-v1.webp',position:'50% 12%',tone:'#7d8893'},
 {id:'go-go-dancer',label:'Go-Go Dancer',lines:['Go-Go','Dancer'],href:COLLECTION_DISCOVERY_PATHS.goGo,productId:'40384eea-fd82-40f4-98e7-804383c42796',cutout:'/editorial/home-couture/go-go-dancer-card-cutout-v1.webp',position:'50% 18%',tone:'#b48a52'},
 {id:'drag-queen',label:'Drag Queen',lines:['Drag','Queen'],href:'/shop?performance=Drag%20Queen',productId:'81224290-77db-4738-923b-65a16d1c691a',cutout:'/editorial/home-couture/drag-queen-card-cutout-v1.webp',position:'50% 14%',tone:'#b2477d'},
 {id:'stage-fashion',label:'Stage & Fashion',lines:['Stage &','Fashion'],href:'/collections/performance-costumes',productId:'12111ddc-2364-4861-bd93-4bbc27ae4b28',cutout:'/editorial/home-couture/stage-fashion-card-cutout-v2.webp',position:'50% 16%',tone:'#7d7a7c'},
 {id:'festival-outfits',label:'Festival Outfits',lines:['Festival','Outfits'],href:'/collections/festival-outfits',productId:'5e034423-6c04-459b-b7d7-0d10ad564c4e',cutout:'/editorial/home-couture/festival-card-cutout-v2.webp',position:'50% 14%',tone:'#c08d4e'},
 {id:'rave-outfits',label:'Rave Outfits',lines:['Rave','Outfits'],href:'/collections/rave-outfits',productId:'c40e0895-a55a-4825-9592-cf6c23a14fe7',cutout:'/editorial/home-couture/rave-card-cutout-v1.webp',position:'50% 14%',tone:'#8d86a3'},
 {id:'cyberpunk-outfits',label:'Cyberpunk Outfits',lines:['Cyberpunk','Outfits'],href:'/collections/cyberpunk-outfits',image:'/editorial/cyberpunk-looks/cyberpunk-hero-approved.webp',cutout:'/editorial/home-couture/cyberpunk-card-cutout-v1.webp',position:'50% 12%',tone:'#4f6f8c'},
 {id:'burning-man-outfits',label:'Burning Man Outfits',lines:['Burning Man','Outfits'],href:'/collections/burning-man-outfits',image:'/editorial/home-couture/burning-man-card-cutout-v2.webp',cutout:'/editorial/home-couture/burning-man-card-cutout-v2.webp',position:'50% 12%',tone:'#a98a64'},
 {id:'carnival-costumes',label:'Carnival Costumes',lines:['Carnival','Costumes'],href:'/collections/carnival-costumes',image:'/editorial/home-couture/carnival-card-cutout-v1.webp',cutout:'/editorial/home-couture/carnival-card-cutout-v1.webp',position:'50% 12%',tone:'#79607e'},
 {id:'cosplay-costumes',label:'Cosplay Costumes',lines:['Cosplay','Costumes'],href:'/collections/cosplay-costumes',image:'/editorial/home-couture/cosplay-owner-cutout-v1.webp',cutout:'/editorial/home-couture/cosplay-owner-cutout-v1.webp',position:'50% 12%',tone:'#b48a52'},
];

/** Tile order matches the reference; Go-Go Dancer starts in front. */
export const HOME_COLLECTION_START='go-go-dancer';

export function homeCollectionTiles(byId:Map<string,StorefrontProduct>):CollectionTile[]{
 return HOME_COLLECTIONS.flatMap(spec=>{
  const product=spec.productId?byId.get(spec.productId):undefined;
  const imageUrl=spec.image||product?.primary_image_url;
  if(!imageUrl)return [];
  return [{id:spec.id,label:spec.label,lines:spec.lines,href:spec.href,imageUrl,imageAlt:product?.primary_image_alt||spec.label,position:spec.position,tone:spec.tone,cutout:spec.cutout}];
 });
}
