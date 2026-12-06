import type { StorefrontProduct } from './types.ts';
import { mainRegularPrice, productTitle } from './storefront.ts';
import {hasCollectionSavedLooks,isSavedLookForPath,matchesCollectionSavedLook,type CollectionSavedLook} from './collectionSavedLooks.ts';

export const SHOP_PAGE_SIZE = 20;
export const SHOP_MAX_PARAM_LENGTH = 512;

export const BODY_AREA_TREE = [
  { part: 'Full Body', pieces: ['Bodysuit', 'Dress', 'Full Body Harness'] },
  { part: 'Upper Body', pieces: ['Tops & Bras', 'Corset', 'Harness'] },
  { part: 'Arms', pieces: ['Shoulder', 'Bracelet / Cuff', 'Glove', 'Full Arm'] },
  { part: 'Lower Body', pieces: ['Skirt', 'Belt', 'Panties / Bottom'] },
  { part: 'Head & Face', pieces: ['Mask', 'Headpiece', 'Horns', 'Crown', 'Choker / Collar'] },
  { part: 'Legs', pieces: ['Leg Covers', 'Garter', 'Full Leg'] },
  { part: 'Special', pieces: ['Wings', 'Tail', 'Spine'] },
] as const;

export const PIECES = [
  'Full Look',
  ...BODY_AREA_TREE.flatMap((group) => group.pieces),
];

export const PARTS = BODY_AREA_TREE.map((group) => group.part);
export const COLORS = ['Gold', 'Silver', 'Black', 'White', 'Red', 'Pink', 'Green', 'Blue', 'Brown', 'Holographic'];
export const EVENTS = ['Festival', 'Rave', 'Burning Man', 'Halloween', 'Pride', 'Cosplay'];
export const PERFORMANCE = ['Stage & Fashion', 'Showgirl', 'Drag Queen'];
export const DANCE = ['Go-Go Dancer', 'Pole Dancer'];
export const STYLES = ['Glam', 'Futuristic', 'Sci-Fi', 'Cyberpunk', 'Post-Apocalyptic', 'Fantasy', 'Goth', 'Punk', 'Burlesque', 'Classic'];
export const PERSONAS = ['Warrior', 'Queen', 'Robot', 'Witch', 'Maleficent', 'Alien', 'Demon', 'Goddess', 'Angel', 'Cleopatra', 'Bunny'];
export const AUDIENCES = ['Women', 'Men', 'Unisex', 'Couples'];
export const MATERIALS = ['Vegan Leather', 'Natural Leather', 'Fabric / Textile', 'Acrylic / Mirror Plastic'];
export const EFFECTS = ['Mirror', 'Metallic', 'Iridescent'];
export const SORTS = ['Recommended', 'Price · low to high', 'Price · high to low'];

export const FILTER_SECTION_ORDER = [
  'Audience',
  'Body Area',
  'Price',
  'Color',
  'Event',
  'Performance',
  'Style',
  'Persona',
  'Material',
  'Visual Effect',
] as const;

export type ShopFilters = {
  piece: string[];
  part: string[];
  priceMin: number;
  priceMax: number;
  color: string[];
  colorMode: 'photo' | 'available';
  event: string[];
  performance: string[];
  dance: string[];
  style: string[];
  persona: string[];
  audience: string[];
  material: string[];
  effect: string[];
  search: string;
  sort: string;
  look?: CollectionSavedLook;
};

export const defaultShopFilters = (): ShopFilters => ({
  piece: [],
  part: [],
  priceMin: 0,
  priceMax: 1000,
  color: [],
  colorMode: 'photo',
  event: [],
  performance: [],
  dance: [],
  style: [],
  persona: [],
  audience: [],
  material: [],
  effect: [],
  search: '',
  sort: SORTS[0],
});

export type ShopNavigation = { page: number; filters: ShopFilters };

export const SHOP_FILTER_PARAM_ORDER = [
  'piece','part','min','max','color','color_mode','event','performance','dance',
  'style','persona','audience','material','effect','search','sort','page',
] as const;

const SHOP_TRACKING_PARAM_EXACT = new Set([
  'gclid','dclid','gbraid','wbraid','fbclid','msclkid',
]);

export function isShopTrackingParam(key: string) {
  const normalized=String(key||'').trim().toLowerCase();
  return normalized.startsWith('utm_') || SHOP_TRACKING_PARAM_EXACT.has(normalized);
}

const allowed = (value: string, values: readonly string[]) => {
  const normalized=value.trim().toLowerCase();
  return values.find((item) => item.toLowerCase() === normalized) ?? '';
};

function listParam(raw: string, values: readonly string[]) {
  if (!raw) return [];
  const list = raw.split(',').map((value) => allowed(value, values));
  if (list.some((value) => !value)) return null;
  const unique=[...new Set(list)];
  return unique.sort((a,b)=>values.indexOf(a)-values.indexOf(b));
}

/** Public Shop must not become a 404 because a browser, CDN or attribution
 * service appended an unrelated query key. Known filters retain exact
 * validation; protected previews remain strict by default.
 */
export function parseShopNavigation(
  params: Record<string, string | string[] | undefined>,
  options: { ignoreUnknownParams?: boolean; collectionPath?: string } = {},
): ShopNavigation | null {
  const scalar = (key: string) => typeof params[key] === 'string' ? params[key] as string : '';
  const allowSavedLook=hasCollectionSavedLooks(options.collectionPath);
  const known:readonly string[]=allowSavedLook?[...SHOP_FILTER_PARAM_ORDER,'look']:SHOP_FILTER_PARAM_ORDER;
  if (known.some((key) => typeof params[key] === 'string' && (params[key] as string).length > SHOP_MAX_PARAM_LENGTH)) return null;
  if (!options.ignoreUnknownParams && Object.keys(params).some((key) => !known.includes(key as typeof known[number]) && !isShopTrackingParam(key))) return null;
  if (known.some((key) => Array.isArray(params[key]))) return null;

  const rawPage = scalar('page');
  if (rawPage && !/^[1-9][0-9]*$/.test(rawPage)) return null;
  const page = rawPage ? Number(rawPage) : 1;
  if (!Number.isSafeInteger(page)) return null;

  const filters = defaultShopFilters();
  if(allowSavedLook&&params.look!==undefined){
    const look=scalar('look');
    if(!isSavedLookForPath(look,options.collectionPath))return null;
    filters.look=look;
  }

  const piece = listParam(scalar('piece'), PIECES);
  const part = listParam(scalar('part'), PARTS);
  const event = listParam(scalar('event'), EVENTS);
  const performance = listParam(scalar('performance'), PERFORMANCE);
  const dance = listParam(scalar('dance'), DANCE);
  const style = listParam(scalar('style'), STYLES);
  const persona = listParam(scalar('persona'), PERSONAS);
  const audience = listParam(scalar('audience'), AUDIENCES);
  const material = listParam(scalar('material'), MATERIALS);
  const effect = listParam(scalar('effect'), EFFECTS);

  if ([piece, part, event, performance, dance, style, persona, audience, material, effect].some((value) => value == null)) return null;

  filters.piece = piece!;
  filters.part = part!;
  filters.event = event!;
  filters.performance = performance!;
  filters.dance = dance!;
  filters.style = style!;
  filters.persona = persona!;
  filters.audience = audience!;
  filters.material = material!;
  filters.effect = effect!;

  const colors = listParam(scalar('color'), COLORS);
  if (colors === null) return null;
  filters.color = colors;
  const colorMode = scalar('color_mode');
  if (colorMode && colorMode !== 'available') return null;
  filters.colorMode = colorMode === 'available' ? 'available' : 'photo';

  for (const [param, key] of [['min','priceMin'],['max','priceMax']] as const) {
    const value = scalar(param);
    if (value && (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) > 100000)) return null;
    if (value) filters[key] = Number(value);
  }
  if (filters.priceMin > filters.priceMax) return null;

  filters.search = scalar('search').trim();
  if (filters.search.length > 160) return null;

  const sort = scalar('sort');
  if (sort) {
    const value = allowed(sort, SORTS);
    if (!value) return null;
    filters.sort = value;
  }

  return { page, filters };
}

export function shopPageHref(page: number, filters: ShopFilters = defaultShopFilters()) {
  const params = new URLSearchParams();
  if (filters.piece.length) params.set('piece', filters.piece.join(','));
  if (filters.part.length) params.set('part', filters.part.join(','));
  if (filters.priceMin !== 0) params.set('min', String(filters.priceMin));
  if (filters.priceMax !== 1000) params.set('max', String(filters.priceMax));
  if (filters.color.length) params.set('color', COLORS.filter((value) => filters.color.includes(value)).join(','));
  if (filters.colorMode === 'available') params.set('color_mode', 'available');
  if (filters.event.length) params.set('event', filters.event.join(','));
  if (filters.performance.length) params.set('performance', filters.performance.join(','));
  if (filters.dance.length) params.set('dance', filters.dance.join(','));
  if (filters.style.length) params.set('style', filters.style.join(','));
  if (filters.persona.length) params.set('persona', filters.persona.join(','));
  if (filters.audience.length) params.set('audience', filters.audience.join(','));
  if (filters.material.length) params.set('material', filters.material.join(','));
  if (filters.effect.length) params.set('effect', filters.effect.join(','));
  if (filters.search) params.set('search', filters.search);
  if (filters.sort !== SORTS[0]) params.set('sort', filters.sort);
  if (page > 1) params.set('page', String(page));
  if(filters.look)params.set('look',filters.look);
  return `/shop${params.size ? '?' + params.toString() : ''}`;
}

export function isDiscoveryHubPath(path: string) {
  return path === '/events-performance' || path === '/style';
}

/** Reuse the exact Shop query contract while keeping an immutable collection
 * inside its own route. Never turn a collection's next page into all of Shop.
 */
export function catalogPageHref(page: number, filters: ShopFilters, basePath = '/shop') {
  if (basePath !== '/shop' && !isDiscoveryHubPath(basePath) && !/^\/collections\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(basePath)) {
    throw new Error('INVALID_CATALOG_PATH');
  }
  if(filters.look&&!isSavedLookForPath(filters.look,basePath))throw new Error('INVALID_COLLECTION_LOOK_PATH');
  return basePath + shopPageHref(page, filters).slice('/shop'.length);
}

export function shopNavigationHasFilterState(navigation: ShopNavigation) {
  return shopPageHref(1, navigation.filters) !== '/shop';
}

export function shopNavigationHasUtilityState(navigation: ShopNavigation) {
  return navigation.page > 1 || shopNavigationHasFilterState(navigation);
}

export function shopNavigationNeedsNormalization(
  params: Record<string, string | string[] | undefined>,
  navigation: ShopNavigation,
) {
  const actual=new URLSearchParams();
  const keys=navigation.filters.look?[...SHOP_FILTER_PARAM_ORDER,'look']:SHOP_FILTER_PARAM_ORDER;
  for (const key of keys) {
    const value=params[key];
    // Empty/default filter keys are not canonical state and must disappear.
    if (typeof value==='string' && value) actual.set(key,value);
    else if (value!==undefined) return true;
  }
  const expected=new URL(shopPageHref(navigation.page,navigation.filters),'https://thefeya.invalid').searchParams;
  return actual.toString()!==expected.toString();
}

export function shopHrefWithTracking(
  href: string,
  params: Record<string, string | string[] | undefined>,
) {
  const target=new URL(href,'https://thefeya.invalid');
  for (const [key,value] of Object.entries(params)) {
    if (!isShopTrackingParam(key)) continue;
    if (Array.isArray(value)) {
      for (const entry of value) if (entry) target.searchParams.append(key,entry);
    } else if (typeof value==='string' && value) {
      target.searchParams.append(key,value);
    }
  }
  return target.pathname+(target.searchParams.size?'?'+target.searchParams.toString():'');
}

function searchContains(product: StorefrontProduct, query: string) {
  return `${productTitle(product)} ${product.meta_description || ''} ${product.product_type || ''}`
    .toLowerCase()
    .includes(query.toLowerCase());
}

function hasFacet(values: string[] | undefined, value: string) {
  return Boolean(value && values?.includes(value));
}

function pieceMatches(values: string[] | undefined, value: string) {
  if (value === 'Tops & Bras') return Boolean(values?.includes('Top') || values?.includes('Bra'));
  return hasFacet(values, value);
}

export function availableShopPieces(subtypes: Set<string>) {
  const values = [...subtypes];
  return new Set(PIECES.filter(piece => pieceMatches(values, piece)));
}

function matchesAny(selected: string[], values: string[] | undefined) {
  return !selected.length || selected.some((value) => hasFacet(values, value));
}

function matchesAnyPiece(selected: string[], values: string[] | undefined) {
  return !selected.length || selected.some((value) => pieceMatches(values, value));
}

export function filterShopProducts(products: StorefrontProduct[], filters: ShopFilters) {
  let list = products.filter((product) => {
    const price = mainRegularPrice(product) || 0;
    const facets = product.facets;
    if(filters.look&&!matchesCollectionSavedLook(product,filters.look))return false;

    if (!matchesAnyPiece(filters.piece, facets?.subtypes)) return false;
    if (!matchesAny(filters.part, facets?.parts)) return false;
    if ((filters.priceMin !== 0 || filters.priceMax !== 1000) && (price < filters.priceMin || price > filters.priceMax)) return false;

    if (filters.color.length) {
      if (filters.colorMode === 'available') {
        // Broad discovery: one selected color occurring in any confirmed option.
        const offered = product.color_filter_values ?? facets?.colors ?? [];
        if (!filters.color.some((color) => offered.includes(color))) return false;
      } else {
        // Photo-first discovery: a photographed Black+Gold look needs BOTH
        // filters. This preserves solid Gold looks for "Gold" and avoids
        // pulling in Black+Silver when someone selects Gold+Black.
        const photographed = product.photo_color_filter_values
          ?? (product.canonical_color_label ? [product.canonical_color_label] : []);
        if (!photographed.length || !photographed.every((color) => filters.color.includes(color))) return false;
      }
    }

    if (!matchesAny(filters.event, facets?.events)) return false;
    if (!matchesAny(filters.performance, facets?.performance)) return false;
    if (!matchesAny(filters.dance, facets?.dance)) return false;
    if (!matchesAny(filters.style, facets?.styles)) return false;
    if (!matchesAny(filters.persona, facets?.personas)) return false;
    if (!matchesAny(filters.audience, facets?.audience)) return false;
    if (!matchesAny(filters.material, facets?.materials)) return false;
    if (!matchesAny(filters.effect, facets?.effects)) return false;

    return !filters.search || searchContains(product, filters.search);
  });

  if (filters.sort === 'Price · low to high') list = [...list].sort((a,b)=>(mainRegularPrice(a)||0)-(mainRegularPrice(b)||0));
  if (filters.sort === 'Price · high to low') list = [...list].sort((a,b)=>(mainRegularPrice(b)||0)-(mainRegularPrice(a)||0));

  return list;
}
