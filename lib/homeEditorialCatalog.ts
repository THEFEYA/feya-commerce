import {publicProductPath} from './productPublicPath.ts';
import { COLLECTION_DISCOVERY_PATHS } from '../config/collectionDiscoveryPaths.ts';
import { HOME_COSTUME_PIECES } from '../config/collectionDirectoryEdits.ts';
import {homeCatalogRailCandidateIds} from './homeCatalogRail.ts';
import { productAvailableBaseColors } from './bonanzaColorChoices.ts';
import { CARNIVAL_PRODUCTS } from './carnivalLook.ts';
import { defaultShopFilters, shopPageHref } from './shopCatalogNavigation.ts';
import { mainCompareAtPrice, mainRegularPrice, productSlug, productTitle } from './storefront.ts';
import type { StorefrontProduct } from './types.ts';

export type HomeEditorialPiece = {
  id: string;
  title: string;
  href: string;
  image: string;
  alt: string;
  previous?: number | null;
  regular: number | null;
  sale: number | null;
  currency: string;
  colors: string[];
};

export type HomeEditorialEvent = {
  key: 'showgirl' | 'pole' | 'carnival' | 'halloween';
  label: string;
  group: 'Performance' | 'Events';
  href: string;
  pieces: HomeEditorialPiece[];
};

export const HOME_MEN_STYLES = ['Futuristic', 'Sci-Fi', 'Cyberpunk', 'Post-Apocalyptic'];
export const HOME_MEN_PERSONAS = ['Warrior', 'Robot', 'Alien'];

export const HOME_EDITORIAL_LINKS = {
  couples: '/collections/matching-couple-outfits',
  masks: '/collections/costume-masks',
  headpieces: '/collections/costume-headpieces',
  // Shop combines facet groups with AND. Three featured looks have no persona
  // assigned; the four styles include all four looks and the persona-led armor.
  men: shopPageHref(1, { ...defaultShopFilters(), style: HOME_MEN_STYLES, audience: ['Men'] }),
};

type EventSelection = Omit<HomeEditorialEvent, 'pieces'> & { productIds: readonly string[] };

// Each list starts with the two featured listings. Reserves belong to the same
// released collection or Shop facet and can be used if a featured row retires.
const eventSelections: EventSelection[] = [
  {
    key: 'showgirl', label: 'Showgirl', group: 'Performance', href: COLLECTION_DISCOVERY_PATHS.showgirl,
    productIds: [
      CARNIVAL_PRODUCTS.redHeadpiece,
      CARNIVAL_PRODUCTS.prideFeathers,
      CARNIVAL_PRODUCTS.redStageWomen,
      CARNIVAL_PRODUCTS.showgirl,
      'e247cf0a-cea9-4570-ab68-c8a5505a7845', // Silver chrome showgirl costume
    ],
  },
  {
    key: 'pole', label: 'Pole Dancer', group: 'Performance',
    href: shopPageHref(1, { ...defaultShopFilters(), dance: ['Pole Dancer'] }),
    productIds: [
      '17de9c7b-53d0-4a7d-90d0-3e79f26e3489', // Silver pole dance set
      'b28d72d8-330b-400f-b595-124edc3f78f3', // Metallic Silver Skirt Outfit for Stage
      '56ac8372-da2a-444d-8b8e-4dc196520bf7', // Gold pole dance costume
      'fdd42158-087b-4190-9eb8-fda7f7460258', // Silver futuristic dance set
      '4a4d2214-fc12-41a9-8ce3-f39272a8e22d', // Silver stage costume
    ],
  },
  {
    key: 'carnival', label: 'Carnival', group: 'Events', href: COLLECTION_DISCOVERY_PATHS.carnival,
    productIds: [
      'd0625355-308f-4edd-9c28-e358491c12a3', // Silver Festival Skirt and Top Set for Stage
      CARNIVAL_PRODUCTS.desertGoddess,
      CARNIVAL_PRODUCTS.goldBurlesque, CARNIVAL_PRODUCTS.goldFringe,
    ],
  },
  {
    key: 'halloween', label: 'Halloween', group: 'Events',
    href: shopPageHref(1, { ...defaultShopFilters(), event: ['Halloween'] }),
    productIds: [
      '2a39f8ec-b5c3-403c-8f1a-7e10bb0ab829', // Black Bodysuit Halloween Costume
      '32b1e29b-d709-4e00-a95c-6ad0b4c92704', // Black Goth Costume for Halloween
      '83ea907b-a523-47cf-834f-5a1b16b80339', // Black horns and spine
      '9d6047ad-406d-4279-a10b-2918e111d587', // Red demon with tail
      '1dbf149a-739c-4afa-ba59-3b5f99acfb77', // Black witch bodysuit
      '8223ea35-644b-4bd8-bd05-4ba7810b116a', // Gold horned witch
    ],
  },
];

const menProductIds = [
  '85752f94-b2d7-465e-ace2-40bb77977461', // Silver sci-fi pauldrons
  '4da73818-2f50-43de-b326-8b2c63b17983', // Gold cyberpunk armor
  'b0b2a75c-f301-45d6-857c-dd6575862619', // White futuristic armor
  'e51e0a66-8358-41f9-bd51-2ab4833b24b3', // Silver cyberpunk captain
  '13300fb8-c39d-476f-9485-75747c4e6599', // Silver modular robot
  '0395cb11-424f-407f-a849-7ee3b617ab57', // Gold rave armor with bracers
  '09d41ed1-51be-43b0-aace-fc80e6e50f99', // Segmented Burning Man armor
  '4b0c8180-774d-4d5c-a12c-0864f305d1cb', // Silver desert warrior outfit
];

export function homeEditorialProductIds(): string[] {
  return [...new Set([
    ...eventSelections.flatMap(selection => selection.productIds),
    ...menProductIds,
    ...HOME_COSTUME_PIECES.collections.flatMap(collection => collection.productIds),
    ...homeCatalogRailCandidateIds(),
  ])];
}

// These optimized first-party copies belong to exact versioned catalog photos.
// A new photo in the catalog automatically takes precedence on the storefront.
const localCardPhotos = new Map<string, string>([
  ['https://i.etsystatic.com/54033853/r/il/502378/6297577802/il_fullxfull.6297577802_80jm.jpg', '/assets/home-editorial/pieces/6297577802_80jm.webp'],
  ['https://i.etsystatic.com/54033853/r/il/8f9829/7264540585/il_fullxfull.7264540585_odu3.jpg', '/assets/home-editorial/pieces/7264540585_odu3.webp'],
  ['https://i.etsystatic.com/54033853/r/il/c8de9f/7053864298/il_fullxfull.7053864298_gc8d.jpg', '/assets/home-editorial/pieces/7053864298_gc8d.webp'],
  ['https://i.etsystatic.com/54033853/r/il/79f8e1/6608682031/il_fullxfull.6608682031_kcyt.jpg', '/assets/home-editorial/pieces/6608682031_kcyt.webp'],
  ['https://i.etsystatic.com/54033853/r/il/91be0d/6570762992/il_fullxfull.6570762992_qrjs.jpg', '/assets/home-editorial/pieces/6570762992_qrjs.webp'],
  ['https://i.etsystatic.com/54033853/r/il/70fe6d/6783812454/il_fullxfull.6783812454_owe3.jpg', '/assets/home-editorial/pieces/6783812454_owe3.webp'],
  ['https://i.etsystatic.com/54033853/r/il/71126f/6628915919/il_fullxfull.6628915919_1smg.jpg', '/assets/home-editorial/pieces/6628915919_1smg.webp'],
  ['https://i.etsystatic.com/54033853/r/il/9d8723/6791230317/il_fullxfull.6791230317_hc55.jpg', '/assets/home-editorial/pieces/6791230317_hc55.webp'],
  ['https://i.etsystatic.com/54033853/r/il/8bdf5c/6618062786/il_fullxfull.6618062786_bs2q.jpg', '/assets/home-editorial/pieces/6618062786_bs2q.webp'],
  ['https://i.etsystatic.com/54033853/r/il/e55a44/6803382331/il_fullxfull.6803382331_8i1j.jpg', '/assets/home-editorial/pieces/6803382331_8i1j.webp'],
  ['https://i.etsystatic.com/54033853/r/il/cb5da7/6354379970/il_fullxfull.6354379970_gaxy.jpg', '/assets/home-editorial/pieces/6354379970_gaxy.webp'],
  ['https://i.etsystatic.com/54033853/r/il/22d665/6774361974/il_fullxfull.6774361974_626f.jpg', '/assets/home-editorial/pieces/6774361974_626f.webp'],
  ['https://i.etsystatic.com/54033853/r/il/55e15e/6201048808/il_fullxfull.6201048808_b4d0.jpg', '/assets/home-editorial/pieces/6201048808_b4d0.webp'],
  ['https://i.etsystatic.com/54033853/r/il/cf196f/8042770492/il_fullxfull.8042770492_jmgr.jpg', '/assets/home-editorial/pieces/8042770492_jmgr.webp'],
  ['https://i.etsystatic.com/54033853/r/il/c3fa19/7777842881/il_fullxfull.7777842881_jqk2.jpg', '/assets/home-editorial/pieces/7777842881_jqk2.webp'],
  ['https://i.etsystatic.com/54033853/r/il/71687f/7749700392/il_fullxfull.7749700392_8n3s.jpg', '/assets/home-editorial/pieces/7749700392_8n3s.webp'],
  ['https://i.etsystatic.com/54033853/r/il/d3ea92/7172857446/il_fullxfull.7172857446_kmgd.jpg', '/assets/home-editorial/pieces/7172857446_kmgd.webp'],
]);

function projectPiece(product: StorefrontProduct): HomeEditorialPiece | null {
  if (!product.product_slug || !product.primary_image_url || !(product.card_title || product.h1) ||
      product.storefront_candidate_flag === false || product.needs_price_review || product.needs_label_review) return null;
  const display = mainRegularPrice(product);
  if (display == null || !Number.isFinite(display) || display <= 0) return null;
  const compareAt = mainCompareAtPrice(product);
  const colors = productAvailableBaseColors(product);
  const title = productTitle(product);
  return {
    id: product.canonical_product_id,
    title,
    href: publicProductPath(productSlug(product)),
    image: localCardPhotos.get(product.primary_image_url) ?? product.primary_image_url,
    alt: product.primary_image_alt || title,
    previous: product.previous_card_price_amount,
    regular: compareAt != null && Number.isFinite(compareAt) && compareAt > display ? compareAt : display,
    sale: display,
    currency: product.currency || 'EUR',
    colors: colors.length ? colors : (product.color_options || []),
  };
}

/** Project only merchandise from the current request's approved catalog scope. */
export function buildHomeEditorialCatalog(products: readonly StorefrontProduct[]) {
  const byId = new Map(products.filter(product => product.primary_image_url).map(product => [product.canonical_product_id, product]));
  function picks(ids: readonly string[], count: number): HomeEditorialPiece[] {
    const pieces: HomeEditorialPiece[] = [];
    for (const id of ids) {
      const product = byId.get(id);
      const piece = product && projectPiece(product);
      if (piece) pieces.push(piece);
      if (pieces.length === count) break;
    }
    return pieces;
  }
  const events: HomeEditorialEvent[] = eventSelections.map(({ productIds, ...event }) => ({
    ...event,
    pieces: picks(productIds, 2),
  }));
  return { events, men: picks(menProductIds, 4), productIndex: byId };
}
