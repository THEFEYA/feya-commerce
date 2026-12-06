import {COLLECTION_DISCOVERY_PATHS as paths} from './collectionDiscoveryPaths.ts';
import {STYLE_MEGA_PREVIEWS} from './megaMenuPresentation.ts';
import type {DiscoveryHubTile} from './discoveryHubs.ts';

type TileArt = readonly [label: string, href: string, image: string, alt: string, position?: string];
const collectionArt = '/editorial/collections-directory/';
const occasionArt = '/assets/home-editorial/';
const listingArt = 'https://i.etsystatic.com/54033853/r/il/';

// Collection portraits and the primary photos of the approved listings. Header previews have
// their own crops; the two discovery pages use these portraits at the same square aspect ratio.
function tiles(eyebrow: string, entries: readonly TileArt[]): DiscoveryHubTile[] {
  return entries.map(([label, href, imageUrl, imageAlt, imagePosition]) => ({
    code: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label, href, eyebrow,
    description: 'Explore ' + label + ' pieces by TheFEYA.', imageUrl, imageAlt, imagePosition,
    role: href.includes('?') ? 'filter' : [paths.goGo, paths.cosplay].some(path => path === href) ? 'support' : 'owner',
  }));
}

export const OWNER_EVENTS_HUB_TILES = tiles('Events & Performance', [
  ['Festival Outfits','/collections/festival-outfits', collectionArt+'festival-sun-crown.webp','Gold fringe and a sunburst crown at a festival'],
  ['Rave','/collections/rave-outfits','/editorial/rave-looks/silver-braid-hero-v1.webp','Silver mirrored shoulders and a long black braid'],
  ['Burning Man','/collections/burning-man-outfits','/editorial/home-couture/burning-man-hero-owner-original-v2.webp','Desert festival look with gold wings at the temples'],
  ['EDC', paths.edc, collectionArt+'pink-braids-rave.webp','Holographic rave outfit with bright pink braids'],
  ['Carnival & Mardi Gras',paths.carnival,occasionArt+'events-carnival.webp','Gold shoulder armor and a white cape at a carnival parade','50% 12%'],
  ['Halloween','/events-performance?event=Halloween#hub-products',occasionArt+'events-halloween.webp','Skull makeup with crossed arms and a gold halo','50% 6%'],
  ['Pride','/events-performance?event=Pride#hub-products',listingArt+'cb5da7/6354379970/il_fullxfull.6354379970_gaxy.jpg','Holographic Pride Rave Outfit with Feathers'],
  ['Cosplay',paths.cosplay,'/editorial/cosplay-looks/gold-horned-corset-coral.webp','Cosplay model wearing gold horns and a sculpted corset'],
  ['Performance','/collections/performance-costumes',collectionArt+'silver-stage-set.webp','Silver sculpted stage costume','75% 15%'],
  ['Fashion','/events-performance?performance=Stage+%26+Fashion#hub-products','/editorial/home-couture/stage-fashion-card-cutout-v2.webp','Runway look from the Stage and Fashion selection'],
  ['Showgirl',paths.showgirl,occasionArt+'events-showgirl.webp','Red and gold showgirl costume with white wings','50% 8%'],
  ['Drag Queen','/events-performance?performance=Drag+Queen#hub-products','/editorial/home-couture/drag-queen-card-cutout-v1.webp','Drag performer with sculptural curls and a full skirt'],
  ['Go-Go Dancer',paths.goGo,'/editorial/go-go-looks/go-go-hero-gold-black-natural-v2.webp','Go-go dancer in a black and gold performance costume'],
  ['Pole Dancer','/events-performance?dance=Pole+Dancer#hub-products',occasionArt+'events-pole.webp','Pole dancer wearing a sculpted silver top and skirt','50% 8%'],
]);

const styleFilter = (style: string) => '/style?style='+encodeURIComponent(style)+'#hub-products';
export const OWNER_STYLE_HUB_TILES = tiles('Style', [
  ['Glam',styleFilter('Glam'),collectionArt+'gold-braid-stage.webp','Gold stage styling with a long braid'],
  ['Futuristic',styleFilter('Futuristic'),'/editorial/home-couture/futuristic-card-cutout-v1.webp','Chrome bodysuit with pointed mirror shoulders and a silver visor','50% 0%'],
  ['Sci-Fi',styleFilter('Sci-Fi'),occasionArt+'silver-armor.webp','Male performer in sculpted silver sci-fi armor'],
  ['Cyberpunk',paths.cyberpunk,STYLE_MEGA_PREVIEWS.Cyberpunk.imageUrl,'Silver cyberpunk shoulder and arm armor'],
  ['Post-Apocalyptic',styleFilter('Post-Apocalyptic'),listingArt+'e5d737/7238314434/il_fullxfull.7238314434_b5n9.jpg','Black bodysuit with gold armor in a desert setting'],
  ['Fantasy',styleFilter('Fantasy'),'/editorial/cosplay-looks/gold-horned-armor-hero.webp','Fantasy costume with tall horns and gold armor'],
  ['Goth',styleFilter('Goth'),collectionArt+'black-crown.webp','Dark gothic headpiece with a black crown'],
  ['Punk',styleFilter('Punk'),listingArt+'aec363/6607563120/il_fullxfull.6607563120_acyd.jpg','Black chain and harness costume'],
  ['Burlesque',styleFilter('Burlesque'),listingArt+'8c7325/6774568817/il_fullxfull.6774568817_hu7j.jpg','Gold burlesque costume with a feather headpiece'],
  ['Classic',styleFilter('Classic'),STYLE_MEGA_PREVIEWS.Classic.imageUrl,'Coordinated gold stage top and skirt'],
]);
