import type {CollectionArt} from '../config/collectionEditorialArt.ts';
import type {ShopFilters} from './shopCatalogNavigation.ts';
import {CARNIVAL_COLOR_LABEL, CARNIVAL_COLOR_LOOK, CARNIVAL_FRINGE_LABEL, CARNIVAL_FRINGE_LOOK, CARNIVAL_GOLD_LOOK, CARNIVAL_PRODUCTS as p} from './carnivalLook.ts';

const headpieces = 'edit-feather-and-crown-headpieces';
const gold = 'edit-showgirl-sets-in-gold-and-silver';
const fringe = 'edit-fringe-and-feathers-that-move';
const colors = 'edit-mardi-gras-colors-purple-green-and-gold';
const goldCarnivalPhoto = {
  src: '/editorial/carnival-looks/gold-carnival-original.webp',
  alt: 'Gold shoulder armor, bracers and a fringe skirt with a white cape at a carnival parade',
} as const;

export const CARNIVAL_PRESETS: Record<string, Partial<ShopFilters>> = {
  [headpieces]: {piece: ['Headpiece', 'Crown']},
  [gold]: {look: CARNIVAL_GOLD_LOOK},
  [fringe]: {look: CARNIVAL_FRINGE_LOOK},
  [colors]: {look: CARNIVAL_COLOR_LOOK},
};

export const CARNIVAL_ART: CollectionArt = {
  hiddenLooks: ['edit-matching-looks-for-couples'],
  looks: {
    [headpieces]: {
      hover: {productId: p.redHeadpiece, position: '52% 2%', zoom: 1.48},
      lowerImage: {productId: p.redHeadpiece, which: 'primary', position: '56% 4%', zoom: 1.04},
      lowerPortraitOffsetX: -16,
      featuredProductIds: [p.goldBurlesque, p.redHeadpiece],
    },
    [gold]: {
      displayHeading: 'Gold Carnival Costumes',
      displayBody: 'Mirror-finish tops, gold armor and open skirts catch the light as you turn. Explore the gold looks for a parade or a stage entrance.',
      image: {...goldCarnivalPhoto, position: '50% 5%'},
      hover: {productId: p.showgirl, which: 'secondary'},
      lowerImage: {...goldCarnivalPhoto, position: '55% 8%'},
      lowerPortraitOffsetX: -13,
      featuredProductIds: [p.goldGoddess, p.goldBurlesque],
    },
    [fringe]: {
      displayHeading: CARNIVAL_FRINGE_LABEL,
      displayBody: 'Long fringe swings with each step. Layered petals and feather-shaped pieces add movement at the waist, shoulders or crown.',
      lowerImage: {productId: p.goldFringe, position: '58% 50%', zoom: 1.09, shiftX: -7},
      featuredProductIds: [p.prideFeathers, p.goldGoddess],
    },
    [colors]: {
      displayHeading: CARNIVAL_COLOR_LABEL,
      displayBody: 'Red stage sets, pink bodysuits and holographic wings bring color to a carnival look. Iridescent panels change shade as you move through the lights.',
      image: {productId: p.wings, position: '50% 20%'},
      hover: {productId: p.wings, which: 'secondary', position: '50% 18%'},
      lowerImage: {productId: p.wings, position: '56% 22%', zoom: 1.09, shiftX: -8},
      // The owner paired a gold winged look with the pink bodysuit as editorial recommendations.
      featuredProductIds: [p.goldRobot, p.pinkDrag],
    },
  },
};

export const CARNIVAL_FAQ = [
  {
    q: 'Does the costume come with the headpiece, wings or gloves in the photos?',
    a: 'Open the product page and select the option you want. Its list of pieces shows which accessories come with that set and which pieces you can order separately.',
  },
  {
    q: 'Which costumes show movement best for a parade or dance number?',
    a: 'The long strips on the Gold Festival Fringe Outfit swing around the hips as you walk or turn. For a shorter silhouette, look at the layered petals on the Red Stage Performance Outfit. You can compare both in Fringe & Feather Costumes.',
  },
  {
    q: 'How do I choose a size if my top and skirt measurements differ?',
    a: 'Send us your bust, waist and hip measurements with the link to your chosen design. We can check the fit of each piece and tell you which sizing or strap adjustments are available for that outfit.',
  },
  {
    q: 'How early should I order for Mardi Gras or carnival?',
    a: 'Allow about four weeks before you travel. If your parade date is close, send us the design, destination and date you need it in hand so we can check the current making time and delivery options.',
  },
];
