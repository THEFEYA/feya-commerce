import type {StorefrontProduct} from './types.ts';

export const COSTUME_MASKS_PATH = '/collections/costume-masks';
export const ANIMAL_MASK_LOOK = 'animal-masquerade-masks';
export const WARRIOR_MASK_LOOK = 'cyberpunk-warrior-masks';

export const MASK_PRODUCTS = {
  goldCat: 'c7b07eb1-d003-471b-a3f9-40b1c98edc19',
  goldBunny: 'c9ec5047-d7ca-4a97-9247-8d3fb56a3953',
  brokenMirrorBunny: '6ddd240e-01ae-4ac8-800e-3a14dbac64a0',
  mirrorBunny: '72d8461a-1f64-40eb-b3f7-959a19a0c8fa',
  bunnyPortrait: 'b9a476c7-b902-4fea-bead-ec5b2275e835',
  whiteWarrior: 'f6b85532-eae2-4036-badc-401141c2ad6e',
  blackWarrior: '7bf47f01-8114-4e8f-ba96-632f0fdd8d7d',
  goldGoggles: 'ff0996b6-f369-4313-baf5-2d465d9c06f2',
  whiteFestival: 'bc59df1d-edd3-4e63-9393-175c28d9be2b',
  goldFestival: '51d879ce-f762-4307-b896-efcb2ffd64e9',
  silverSkirtSet: 'd0625355-308f-4edd-9c28-e358491c12a3',
} as const;

const p = MASK_PRODUCTS;
const animalIds = new Set<string>([p.goldCat, p.goldBunny, p.brokenMirrorBunny, p.mirrorBunny, p.bunnyPortrait]);
const warriorIds = new Set<string>([p.whiteWarrior, p.blackWarrior, p.goldGoggles, p.whiteFestival, p.goldFestival, p.silverSkirtSet]);

export const COSTUME_MASK_LOOKS = {
  [ANIMAL_MASK_LOOK]: {
    path: COSTUME_MASKS_PATH, label: 'Animal Masquerade',
    matches: (product: StorefrontProduct) => animalIds.has(product.canonical_product_id),
  },
  [WARRIOR_MASK_LOOK]: {
    path: COSTUME_MASKS_PATH, label: 'Cyberpunk Warrior',
    matches: (product: StorefrontProduct) => warriorIds.has(product.canonical_product_id),
  },
};

// The white festival outfit already has Futuristic. Omit only Glam on this collection.
export function costumeMaskStyles(product: StorefrontProduct): StorefrontProduct {
  if (product.canonical_product_id !== p.whiteFestival || !product.facets?.styles.includes('Glam')) return product;
  return {...product, facets: {...product.facets, styles: product.facets.styles.filter(style => style !== 'Glam')}};
}
