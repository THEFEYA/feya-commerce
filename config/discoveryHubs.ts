import { COLLECTION_DISCOVERY_PATHS } from './collectionDiscoveryPaths.ts';
import {isArchivedCollectionPath} from './collectionArchive.ts';
import {
  EVENTS_PERFORMANCE_MEGA_PREVIEWS,
  SHOP_MEGA_PREVIEWS,
  STYLE_MEGA_PREVIEWS,
} from './megaMenuPresentation.ts';

export type DiscoveryHubTile = {
  code: string;
  label: string;
  pieceCount?: number;
  href: string;
  eyebrow: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  imagePosition?: string;
  role: 'owner' | 'filter' | 'support';
};

function imageFrom(map:Record<string,{imageUrl:string}>,label:string){
  return map[label]?.imageUrl || '';
}

const BASE_EVENT_TILES:DiscoveryHubTile[]=[
  {
    code:'festival-outfits',pieceCount:111,
    label:'Festival Outfits',
    href:'/collections/festival-outfits',
    eyebrow:'Festival',
    description:'Statement looks for festival nights and large-scale events.',
    imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Festival'),
    imageAlt:'Festival outfit by TheFEYA',
    role:'owner',
  },
  {
    code:'rave-outfits',pieceCount:40,
    label:'Rave Outfits',
    href:'/collections/rave-outfits',
    eyebrow:'Rave',
    description:'High-impact pieces for rave and EDM styling.',
    imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Rave'),
    imageAlt:'Rave outfit by TheFEYA',
    role:'owner',
  },
  {
    code:'burning-man-outfits',pieceCount:45,
    label:'Burning Man Outfits',
    href:'/collections/burning-man-outfits',
    eyebrow:'Desert',
    description:'Sculptural statement pieces for desert-event styling.',
    imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Burning Man'),
    imageAlt:'Burning Man look by TheFEYA',
    role:'owner',
  },
  {
    code:'performance-costumes',pieceCount:94,
    label:'Stage & Performance',
    href:'/collections/performance-costumes',
    eyebrow:'Performance',
    description:'Camera-facing pieces for stage, fashion and live performance.',
    imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Stage & Fashion'),
    imageAlt:'Stage performance outfit by TheFEYA',
    role:'owner',
  },
  {
    code:'festival-skirts',pieceCount:56,
    label:'Festival Skirts',
    href:'/collections/festival-skirts',
    eyebrow:'Festival · Skirts',
    description:'Skirt-led looks for festival styling.',
    imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Skirts'),
    imageAlt:'Festival skirt by TheFEYA',
    role:'owner',
  },
];

// Additional approved existing collection destinations; never infer indexation from a tile.
const ADDITIONAL_EVENT_TILES:DiscoveryHubTile[]=[
  {code:'edc-outfits',pieceCount:21,label:'EDC Outfits',href:COLLECTION_DISCOVERY_PATHS.edc,eyebrow:'Festival',description:'Outfits and individual pieces for EDM festivals.',imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'EDC'),imageAlt:'Holographic EDC outfit by TheFEYA',role:'owner'},
  {code:'mens-rave-outfits',pieceCount:17,label:'Men’s Rave Outfits',href:COLLECTION_DISCOVERY_PATHS.mensRave,eyebrow:'Festival',description:'Black chest harnesses and desert warrior outfits for club nights and outdoor festivals.',imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Men’s Rave Outfits'),imageAlt:'Gold men’s warrior costume by TheFEYA',role:'owner'},
  {code:'carnival-costumes',pieceCount:26,label:'Carnival Costumes',href:COLLECTION_DISCOVERY_PATHS.carnival,eyebrow:'Carnival',description:'Sculptural costumes for carnival and Mardi Gras.',imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Carnival & Mardi Gras'),imageAlt:'Gold crown and carnival costume by TheFEYA',role:'owner'},
  {code:'showgirl-costumes',pieceCount:22,label:'Showgirl Costumes',href:COLLECTION_DISCOVERY_PATHS.showgirl,eyebrow:'Performance',description:'Statement stage sets with metallic finishes and headpieces.',imageUrl:'https://i.etsystatic.com/54033853/r/il/6e18d7/6744208793/il_fullxfull.6744208793_en2a.jpg',imageAlt:'Gold fringe showgirl outfit by TheFEYA',role:'owner'},
  {code:'go-go-dancer-outfits',pieceCount:30,label:'Go-Go Dancer Outfits',href:COLLECTION_DISCOVERY_PATHS.goGo,eyebrow:'Performance',description:'Bodysuits, skirt sets and futuristic dance looks.',imageUrl:'https://i.etsystatic.com/54033853/r/il/fb7e7b/7355470341/il_fullxfull.7355470341_6y5c.jpg',imageAlt:'Silver stage top with pointed shoulders by TheFEYA',role:'support'},
  {
    code:'cosplay-costumes',label:'Cosplay Costumes',href:COLLECTION_DISCOVERY_PATHS.cosplay,
    eyebrow:'Cosplay',description:'Original fantasy costumes, sculptural armor and creature-inspired looks.',
    imageUrl:imageFrom(EVENTS_PERFORMANCE_MEGA_PREVIEWS,'Cosplay'),imageAlt:'Gold bodysuit and tall curved horns against a coral background',
    pieceCount:52,role:'support',
  },
];

const eventCollections = [...BASE_EVENT_TILES, ...ADDITIONAL_EVENT_TILES];
export const EVENTS_PERFORMANCE_HUB_TILES = eventCollections.filter(tile =>
  tile.href !== COLLECTION_DISCOVERY_PATHS.festivalSkirts && tile.href !== COLLECTION_DISCOVERY_PATHS.mensRave);

export const STYLE_HUB_TILES:DiscoveryHubTile[]=[
  ['Glam','Glam'],
  ['Futuristic','Futuristic'],
  ['Sci-Fi','Sci-Fi'],
  ['Cyberpunk','Cyberpunk'],
  ['Post-Apocalyptic','Post-Apocalyptic'],
  ['Fantasy','Fantasy'],
  ['Goth','Goth'],
  ['Punk','Punk'],
].map(([code,label])=>({
  code:String(code).toLowerCase().replace(/[^a-z0-9]+/g,'-'),
  label,
  href:label==='Cyberpunk'?COLLECTION_DISCOVERY_PATHS.cyberpunk:'/shop?style='+encodeURIComponent(label),
  eyebrow:'Style',
  description:'Browse '+label+' pieces across the current TheFEYA catalog.',
  imageUrl:imageFrom(STYLE_MEGA_PREVIEWS,label),
  imageAlt:label+' style by TheFEYA',
  role:label==='Cyberpunk'?'owner' as const:'filter' as const,
}));

// Governed membership snapshots as of 2026-12-02, with EDC, Men's Rave and Stage exclusions on 4 December.
// Go-Go is the 30-record discovery scope.
// These counts are snapshot evidence, not live inventory or sales metrics.
type DirectoryGroup={code:string;label:string;description:string;tiles:readonly DiscoveryHubTile[]};
const directoryGroups:readonly DirectoryGroup[]=[
  {
    code:'shop',
    label:'Shop by piece',
    description:'Start from the piece you want, then refine by fit, color and context.',
    tiles:[
      {
        code:'shoulder-armor',pieceCount:80,label:'Shoulder Armor',href:'/collections/shoulder-armor',eyebrow:'Upper body',
        description:'Sculptural shoulder pieces for stage, festival and costume styling.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Shoulders'),imageAlt:'Shoulder armor by TheFEYA',role:'owner' as const,
      },
      {
        code:'bodysuits',pieceCount:30,label:'Costume Bodysuits',href:'/collections/bodysuits',eyebrow:'Full body',
        description:'Complete bodysuit designs for performance and statement looks.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Bodysuits'),imageAlt:'Costume bodysuit by TheFEYA',role:'owner' as const,
      },
      {
        code:'costume-masks',pieceCount:11,label:'Costume Masks',href:'/collections/costume-masks',eyebrow:'Head & face',
        description:'Decorative masks for stage, costume and editorial styling.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Masks'),imageAlt:'Costume mask by TheFEYA',role:'owner' as const,
      },
      {
        code:'costume-headpieces',pieceCount:34,label:'Costume Headpieces',href:'/collections/costume-headpieces',eyebrow:'Head & face',
        description:'Sculptural crowns and headpieces for complete looks.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Headpieces'),imageAlt:'Costume headpiece by TheFEYA',role:'owner' as const,
      },
      {
        code:'mens-chest-harnesses',pieceCount:7,label:'Men’s Chest Harnesses',href:'/collections/mens-chest-harnesses',eyebrow:'Upper body',
        description:'Compare suspender-style harnesses, chest straps and matching stage sets.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Men’s Chest Harnesses'),imageAlt:'Black chest harness with crossed front straps',role:'owner' as const,
      },
      {
        code:'rave-tops',pieceCount:42,label:'Rave Tops',href:COLLECTION_DISCOVERY_PATHS.raveTops,eyebrow:'Upper body',
        description:'Rave and festival tops with separately available top configurations.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Rave Tops'),imageAlt:'Silver futuristic top by TheFEYA',role:'owner' as const,
      },
      {
        code:'costume-belts',pieceCount:13,label:'Costume Belts',href:'/collections/costume-belts',eyebrow:'Lower body',
        description:'Decorative waist pieces designed to finish a coordinated look.',
        imageUrl:imageFrom(SHOP_MEGA_PREVIEWS,'Belts'),imageAlt:'Costume belt by TheFEYA',role:'owner' as const,
      },
    ],
  },
  {
    code:'events_performance',
    label:'Events & performance',
    description:'Browse the strongest event and performance collections without digging through a registry.',
    tiles:eventCollections,
  },
  {
    code:'style',label:'Shop by style',description:'Explore a curated collection built around a distinct visual direction.',
    tiles:[{code:'cyberpunk-outfits',pieceCount:28,label:'Cyberpunk Outfits',href:COLLECTION_DISCOVERY_PATHS.cyberpunk,eyebrow:'Style',description:'Futuristic armor and cyber-inspired costume designs.',imageUrl:imageFrom(STYLE_MEGA_PREVIEWS,'Cyberpunk'),imageAlt:'Silver cyberpunk shoulder armor by TheFEYA',role:'owner'}],
  },
];

export const COLLECTION_DIRECTORY_GROUPS=directoryGroups.map(group=>({
  ...group,tiles:group.tiles.filter(tile=>!isArchivedCollectionPath(tile.href)),
}));

