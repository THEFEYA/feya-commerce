import type {StorefrontProduct} from './types.ts';
import {FESTIVAL_SKIRTS_PATH, SCULPTURAL_SKIRTS_LABEL, SCULPTURAL_SKIRTS_LOOK, matchesFestivalSkirtsLook} from './festivalSkirtsLook.ts';
import {CARNIVAL_COLOR_LABEL, CARNIVAL_COLOR_LOOK, CARNIVAL_FRINGE_IDS, CARNIVAL_FRINGE_LABEL, CARNIVAL_FRINGE_LOOK, CARNIVAL_GOLD_LOOK, CARNIVAL_PATH} from './carnivalLook.ts';
import {COSTUME_MASK_LOOKS, COSTUME_MASKS_PATH} from './costumeMasksLook.ts';

const carnivalColors = new Set(['Purple', 'Green', 'Blue', 'Pink', 'Red', 'Holographic']);

function photoColors(product: StorefrontProduct) {
  return product.photo_color_filter_values ?? [product.canonical_color_label ?? ''];
}

const looks = {
  ...COSTUME_MASK_LOOKS,
  [SCULPTURAL_SKIRTS_LOOK]: {
    path: FESTIVAL_SKIRTS_PATH, label: SCULPTURAL_SKIRTS_LABEL,
    matches: (product: StorefrontProduct) => matchesFestivalSkirtsLook(product.canonical_product_id, SCULPTURAL_SKIRTS_LOOK),
  },
  [CARNIVAL_FRINGE_LOOK]: {
    path: CARNIVAL_PATH, label: CARNIVAL_FRINGE_LABEL,
    matches: (product: StorefrontProduct) => CARNIVAL_FRINGE_IDS.has(product.canonical_product_id),
  },
  [CARNIVAL_GOLD_LOOK]: {
    path: CARNIVAL_PATH, label: 'Gold',
    matches: (product: StorefrontProduct) => {
      const colors = photoColors(product);
      return colors.includes('Gold') && !colors.some(color => carnivalColors.has(color));
    },
  },
  [CARNIVAL_COLOR_LOOK]: {
    path: CARNIVAL_PATH, label: CARNIVAL_COLOR_LABEL,
    matches: (product: StorefrontProduct) => photoColors(product).some(color => carnivalColors.has(color)),
  },
} as const;

export type CollectionSavedLook = keyof typeof looks;

export function hasCollectionSavedLooks(path?: string) {
  return path === FESTIVAL_SKIRTS_PATH || path === CARNIVAL_PATH || path === COSTUME_MASKS_PATH;
}

export function isSavedLookForPath(value: string, path?: string): value is CollectionSavedLook {
  return Object.hasOwn(looks, value) && looks[value as CollectionSavedLook].path === path;
}

export function savedLookLabel(look: CollectionSavedLook) {
  return looks[look].label;
}

export function matchesCollectionSavedLook(product: StorefrontProduct, look: CollectionSavedLook) {
  return looks[look].matches(product);
}
