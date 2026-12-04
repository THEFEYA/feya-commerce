/**
 * Art direction for the shared collection template until owner-generated
 * editorial images exist (owner review 2026-12-02). Only existing listing
 * photos are referenced; `zoom` crops in from `position` (e.g. waist-up to show
 * a top). Replace an entry with editorial art later without touching code.
 */
import {MASK_PRODUCTS} from '../lib/costumeMasksLook.ts';

type ArtSource =
  | {productId:string;which?:'primary'|'secondary';galleryUrl?:string;src?:never;alt?:never}
  | {src:`/editorial/${string}`;alt:string;productId?:never;which?:never;galleryUrl?:never};
export type ArtImage=ArtSource & {position?:string;zoom?:number;shiftX?:number};
export type PortraitStyle={cutout?:boolean;backlight?:'blue-violet'};
export type CollectionArt={
  intro?:string;
  portrait?:ArtImage & PortraitStyle;
  hiddenLooks?:string[];
  hiddenChips?:string[];
  heroOrder?:string[];
  looks?:Record<string,{image?:ArtImage;lowerImage?:ArtImage;lowerPortraitOffsetX?:number;hover?:ArtImage;split?:ArtImage[];displayHeading?:string;displayBody?:string;includePortraitCard?:boolean;featuredProductIds?:readonly string[];cardReplacements?:Record<string,string>}>;
};

export const COLLECTION_EDITORIAL_ART:Record<string,CollectionArt>={
  'mens-rave-outfits':{
    intro:'Wear a black chest harness to a club night or take sculpted warrior shoulders to an open-air rave. Layer a harness over mesh or pair gold festival armor with your own trousers.',
    portrait:{src:'/editorial/mens-rave/festival-dancer.webp',alt:'Festival dancer in a black chest harness and amber glasses, arms outstretched beside an outdoor stage',position:'44% 43%'},
    hiddenLooks:['edit-armor-sets-for-edc-and-big-rave-nights','edit-cyberpunk-and-sci-fi-armor'],
    looks:{
      'edit-desert-warrior-looks-for-dusty-festivals':{
        displayHeading:'Desert Warrior Festival Looks',
        displayBody:'Gold shoulders and bracers catch the afternoon light at an open-air rave. Pair them with loose trousers, or choose a segmented armor skirt for a fuller warrior silhouette.',
      },
      'edit-harnesses-to-layer-or-to-start-small':{
        displayHeading:'Men’s Rave Harnesses',
        displayBody:'A black chest harness lets a mesh tank show through the straps. Wear it on bare skin for a club night or choose a matching choker and leg garters for a Pride festival.',
      },
    },
  },
  'edc-outfits':{
    // Keep the existing central photograph when changing the first catalog row.
    portrait:{productId:'f972aed2-6061-4973-8b20-8e1d2c362d77',position:'50% 18%'},
    hiddenLooks:['edit-bodysuits-and-harness-layers','edit-matching-outfits-for-couples-and-guys'],
    looks:{
      'edit-holographic-sets-that-catch-the-lights':{lowerPortraitOffsetX:-11},
      'edit-gold-and-silver-sets-for-a-glam-look':{lowerPortraitOffsetX:-15},
    },
  },
  'costume-masks':{
    intro:'Sculpted animal masks and angular warrior facepieces are made for festival stages and masquerade balls. Many are styled with a matching corset, skirt or armor. Each listing shows which pieces you can order.',
    portrait:{productId:MASK_PRODUCTS.bunnyPortrait,position:'50% 18%'},
    hiddenLooks:['edit-mirror-bunny-masks','edit-futuristic-masks-for-carnival-and-parties'],
    looks:{
      'edit-gold-cat-and-bunny-masks':{
        displayHeading:'Animal Masquerade Masks',
        displayBody:'Tall mirrored rabbit ears and a sculpted gold cat mask frame the face. Wear them with a fitted corset or matching top for a masquerade ball or festival set.',
        image:{productId:MASK_PRODUCTS.goldCat,position:'50% clamp(7px, 0.75vw, 12px)'},
        hover:{productId:MASK_PRODUCTS.goldBunny,position:'50% clamp(7px, 0.75vw, 12px)'},
        lowerImage:{productId:MASK_PRODUCTS.goldCat,position:'76% 14%',zoom:1.13},
        lowerPortraitOffsetX:-11,
        featuredProductIds:[MASK_PRODUCTS.brokenMirrorBunny,MASK_PRODUCTS.goldBunny],
      },
      'edit-warrior-masks-for-desert-festivals':{
        displayHeading:'Cyberpunk Warrior Masks',
        displayBody:'Angular face armor, a black hood and red-lens goggles give these looks their sci-fi character. Find a mask to wear with layered shoulders or a matching skirt and top.',
        image:{productId:MASK_PRODUCTS.whiteWarrior,position:'50% 12%'},
        hover:{productId:MASK_PRODUCTS.blackWarrior,position:'50% 12%'},
        lowerImage:{productId:MASK_PRODUCTS.whiteWarrior,position:'87% 12%',zoom:1.25},
        lowerPortraitOffsetX:-17,
        featuredProductIds:[MASK_PRODUCTS.blackWarrior,MASK_PRODUCTS.goldGoggles],
      },
    },
  },
  'costume-headpieces':{
    intro:'Our costume headpieces include horns, showgirl headdresses, fantasy crowns and carnival masks. Most are designed with a matching bodysuit, top or skirt, and each product page shows whether the headpiece can be ordered on its own. Each piece is made to order.',
    portrait:{productId:'50c370fb-3f41-4e49-8e3b-cbc5e1dd478b',position:'50% 12%'}, // Bodysuit Halloween Costume for Women
    hiddenChips:['glam','mirror'],
    looks:{
      'edit-horned-headpieces':{
        image:{productId:'a74a2415-92a4-488c-b4d2-7bdeb601a0c4',which:'secondary',position:'50% 11%'},
        hover:{
          productId:'83ea907b-a523-47cf-834f-5a1b16b80339',
          // Fifth photo of Black Leather Horns Headpiece Cosplay Set with Spine.
          galleryUrl:'https://i.etsystatic.com/54033853/r/il/3b8d26/6650798145/il_fullxfull.6650798145_gkpw.jpg',
          position:'-8% 0%',zoom:1.75,
        },
        lowerImage:{productId:'a3aa7148-889a-42de-9d2d-2e0fca631ed4',position:'82% 8%',zoom:1.09},
        lowerPortraitOffsetX:-9,
      },
      'edit-fantasy-and-sci-fi-characters':{
        displayHeading:'Fantasy Crowns & Sci-Fi Headpieces',
        displayBody:'Pointed crowns frame a dark fantasy look. Holographic headpieces sweep back from the temples like wings for a sci-fi stage or cosplay outfit.',
        image:{productId:'12a0faf1-9c3c-44e2-bbf1-1583ac309a46',position:'50% 13%'},
        lowerImage:{productId:'12a0faf1-9c3c-44e2-bbf1-1583ac309a46',position:'65% 28%',zoom:1.08},
        lowerPortraitOffsetX:-9,
      },
      'edit-bunny-and-cat-looks':{
        displayHeading:'Carnival & Masquerade Masks',
        displayBody:'Gold cat masks, mirrored bunny ears and sculpted silver masks frame the face for a parade or masquerade ball. Explore them with matching bodysuits, tops and skirts.',
        hover:{productId:'c7b07eb1-d003-471b-a3f9-40b1c98edc19',position:'55% 0%',zoom:1.24},
        lowerImage:{productId:'72d8461a-1f64-40eb-b3f7-959a19a0c8fa',position:'79% 26%',zoom:1.08},
        lowerPortraitOffsetX:-9,
        featuredProductIds:[
          'c9ec5047-d7ca-4a97-9247-8d3fb56a3953', // Gold Bunny Costume
          'c7b07eb1-d003-471b-a3f9-40b1c98edc19', // Gold Cat Costume for Women
        ],
      },
    },
  },
  'mens-chest-harnesses':{
    // Waist-up, harness clearly on the body (owner: no full-length jeans shot).
    portrait:{productId:'88d4332c-95bc-4859-a31e-33d6ee89fb4d',position:'50% 10%',zoom:1.08},
    looks:{
      // Wide tile: two waist-up harness photos split by a diagonal, not one stretched shot.
      'edit-suspender-styles-for-a-shirt-or-vest':{includePortraitCard:true,lowerImage:{productId:'7cf4ea37-cd11-4203-860c-7eed4ae965ba',position:'70% 30%',zoom:1.13,shiftX:-10}},
      'edit-chest-straps-and-material-choices':{includePortraitCard:true,lowerImage:{productId:'de38a842-37c4-40a7-86b4-393341c4c9aa',position:'72% 52%',zoom:1.12}},
      'edit-matching-sets-for-stage-and-pride':{includePortraitCard:true,lowerImage:{productId:'596c5ec2-e59e-484f-8f73-89221f2b4171',position:'68% 48%',zoom:1.42,shiftX:-10},split:[
        {productId:'f3f7a334-3b77-44ce-bb2a-b0daff184ab1',which:'secondary',position:'50% 36%',zoom:1.52},
        {productId:'b8ab6fa1-1af6-4c52-b6fb-5b766e6d99da',position:'50% 18%'},
      ]},
    },
  },
  'showgirl-costumes':{
    looks:{
      'edit-showgirl-sets-with-a-headpiece':{image:{productId:'7bc4e89c-155d-45b8-982f-46253b7ed18d',position:'50% 22%'},hover:{productId:'7bc4e89c-155d-45b8-982f-46253b7ed18d',which:'secondary',position:'50% 22%'}},
      'edit-gold-looks-with-fringe-and-shine':{image:{productId:'ffbf1db6-6fae-4606-afbe-013415d6421d',which:'secondary',position:'50% 22%'},hover:{productId:'ffbf1db6-6fae-4606-afbe-013415d6421d',which:'primary',position:'50% 22%'},lowerImage:{productId:'ffbf1db6-6fae-4606-afbe-013415d6421d',which:'secondary',position:'50% 22%'},cardReplacements:{'ffbf1db6-6fae-4606-afbe-013415d6421d':'9e47719d-1afd-4298-808e-bacae86bbc38'},displayHeading:'Gold Showgirl Costume Sets',displayBody:'Gold costume sets bring a warm metallic glow to stage and cabaret looks. Explore coordinated full outfits with sculpted tops, belts, skirts or other matching pieces, depending on the design.'},
      'edit-burlesque-and-cabaret-looks':{cardReplacements:{'7bc4e89c-155d-45b8-982f-46253b7ed18d':'a6239781-34bb-42a1-85ae-91a733f7df65'}},
      'edit-holographic-sets-with-feathers-and-petals':{displayHeading:'Holographic Showgirl Costume Sets',lowerImage:{productId:'4033e707-98e2-45ad-9fd6-b7d615673fa3',position:'50% 18%'},cardReplacements:{'4033e707-98e2-45ad-9fd6-b7d615673fa3':'6a4c1f02-8f02-4aca-b70d-8d9ac66b9b40'}},
    },
  },
  'rave-outfits':{
    portrait:{
      src:'/editorial/rave-looks/silver-braid-hero-v1.webp',
      alt:'Rave outfit with sculpted silver shoulders, mirrored sunglasses and a long black braid',
      position:'50% 100%',cutout:true,backlight:'blue-violet',
    },
  },
  'rave-tops':{
    hiddenChips:['bra tops','top only'],
    hiddenLooks:['edit-corset-and-armor-tops','edit-bra-tops-and-minimal-sets'],
    heroOrder:['edit-gold-tops-with-matching-skirts','edit-holographic-tops-for-laser-light','edit-silver-and-mirror-metallic-tops'],
    // Festival photo, cropped waist-up so the top is the subject.
    portrait:{productId:'c40e0895-a55a-4825-9592-cf6c23a14fe7',position:'50% 16%',zoom:1.45},
    looks:{
      'edit-gold-tops-with-matching-skirts':{cardReplacements:{'a9fa4b69-4f79-4669-bd60-783a05d12296':'df2227dc-3d74-4b19-848f-f9210e46dccd'}},
      'edit-silver-and-mirror-metallic-tops':{image:{productId:'657bd6d8-fbe1-4441-abad-f574e3380897',position:'50% 6%',zoom:1.7},displayHeading:'Silver & Mirror Metallic Outfits with Tops',displayBody:'Explore coordinated outfits and costume sets featuring silver or mirror-finish tops. These are styled looks with tops, skirts or other matching pieces, rather than a selection of standalone tops only. Choose the full set or a separately available top on the product page.',split:[{productId:'f36acd08-1591-4e15-8ad2-96bc22ec4b77',position:'50% 48%'},{productId:'e247cf0a-cea9-4570-ab68-c8a5505a7845',position:'50% 50%'}]},
    },
  },
};
