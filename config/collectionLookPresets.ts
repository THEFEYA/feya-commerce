import type {ShopFilters} from '../lib/shopCatalogNavigation';
import {ANIMAL_MASK_LOOK,WARRIOR_MASK_LOOK} from '../lib/costumeMasksLook.ts';

/**
 * Owner review 2026-12-02 (template preview): each "Shop by look" preset must
 * show and apply the filters a customer would expect, e.g. Rave Tops →
 * "Gold tops with matching skirts" = Top ✓ Skirt ✓ Gold ✓.
 *
 * Rules (same contract as the approved Shoulder Armor presets):
 * - Different filter groups combine with AND; values inside one group are OR.
 *   Never express AND as two values in Piece.
 * - The collection itself is an immutable scope. Where a collection is a
 *   garment type, its scope is shown as a permanent first check (e.g. "Top"),
 *   not added as a removable Piece value.
 * - A curated preset is used only when it keeps at least two pieces; otherwise
 *   the page falls back to the derived filter (collectionEditFilters).
 * - Look ids are the governed anchors of the approved module headings.
 */
export type LookPresetSpec=Partial<Pick<ShopFilters,'piece'|'color'|'style'|'persona'|'audience'|'effect'|'event'|'performance'|'dance'|'look'>>;

export const COLLECTION_SCOPE_LABEL:Record<string,string>={
  'rave-tops':'Top',
  'festival-skirts':'Skirt',
  'bodysuits':'Bodysuit',
  'costume-belts':'Belt',
  'costume-headpieces':'Headpiece',
  'costume-masks':'Mask',
  'mens-chest-harnesses':'Harness',
};

export const COLLECTION_LOOK_PRESETS:Record<string,Record<string,LookPresetSpec>>={
  'rave-tops':{
    'edit-gold-tops-with-matching-skirts':{piece:['Skirt'],color:['Gold']},
    'edit-holographic-tops-for-laser-light':{color:['Holographic']},
    'edit-corset-and-armor-tops':{piece:['Corset']},
    'edit-bra-tops-and-minimal-sets':{piece:['Panties / Bottom']},
    // Owner: metallic and silver are the same finish here; filter by Silver.
    'edit-silver-and-mirror-metallic-tops':{color:['Silver']},
  },
  'showgirl-costumes':{
    'edit-showgirl-sets-with-a-headpiece':{piece:['Headpiece']},
    'edit-gold-looks-with-fringe-and-shine':{color:['Gold'],piece:['Full Look']},
    'edit-silver-and-chrome-showgirl-sets':{color:['Silver'],piece:['Full Look']},
    'edit-holographic-sets-with-feathers-and-petals':{color:['Holographic']},
    'edit-burlesque-and-cabaret-looks':{style:['Burlesque']},
  },
  'festival-skirts':{
    'edit-metallic-skirt-and-top-sets':{piece:['Tops & Bras']},
    'edit-holographic-and-white-skirts':{color:['Holographic','White']},
  },
  'bodysuits':{
    'edit-metallic-and-armor-bodysuits':{color:['Gold','Silver']},
    'edit-holographic-bodysuits':{effect:['Iridescent']},
  },
  'burning-man-outfits':{
    'edit-couple-costumes':{audience:['Couples']},
  },
  'carnival-costumes':{
    'edit-feather-and-crown-headpieces':{piece:['Headpiece','Crown']},
    'edit-matching-looks-for-couples':{audience:['Couples']},
    'edit-showgirl-sets-in-gold-and-silver':{performance:['Showgirl'],color:['Gold','Silver']},
  },
  'costume-belts':{
    'edit-futuristic-silver-belts':{style:['Futuristic'],color:['Silver']},
    'edit-armor-belts-for-warrior-costumes':{persona:['Warrior']},
  },
  'costume-headpieces':{
    'edit-showgirl-and-goddess-headdresses':{performance:['Showgirl']},
    'edit-fantasy-and-sci-fi-characters':{style:['Sci-Fi','Fantasy']},
    'edit-bunny-and-cat-looks':{piece:['Mask']},
  },
  'costume-masks':{
    'edit-gold-cat-and-bunny-masks':{look:ANIMAL_MASK_LOOK},
    'edit-warrior-masks-for-desert-festivals':{look:WARRIOR_MASK_LOOK},
  },
  'edc-outfits':{
    'edit-holographic-sets-that-catch-the-lights':{color:['Holographic']},
    'edit-gold-and-silver-sets-for-a-glam-look':{color:['Gold','Silver']},
  },
  'festival-outfits':{
    'edit-gold-and-silver-festival-sets':{color:['Gold','Silver'],piece:['Full Look']},
    'edit-matching-looks-and-accessories':{audience:['Couples']},
  },
  'mens-rave-outfits':{
    'edit-desert-warrior-looks-for-dusty-festivals':{persona:['Warrior']},
    'edit-harnesses-to-layer-or-to-start-small':{piece:['Harness']},
  },
  'performance-costumes':{
    'edit-robot-sci-fi-and-armor-looks':{style:['Sci-Fi','Cyberpunk']},
    'edit-drag-and-character-costumes':{performance:['Drag Queen']},
  },
  'rave-outfits':{
    'edit-futuristic-cyberpunk-and-armor-looks':{style:['Futuristic','Cyberpunk']},
  },
};
