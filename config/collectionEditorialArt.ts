/**
 * Art direction for the shared collection template until owner-generated
 * editorial images exist (owner review 2026-12-02). Only existing listing
 * photos are referenced; `zoom` crops in from `position` (e.g. waist-up to show
 * a top). Replace an entry with editorial art later without touching code.
 */
export type ArtImage={productId:string;which?:'primary'|'secondary';position?:string;zoom?:number};
export type CollectionArt={
  portrait?:ArtImage;
  looks?:Record<string,{image?:ArtImage;split?:ArtImage[]}>;
};

export const COLLECTION_EDITORIAL_ART:Record<string,CollectionArt>={
  'mens-chest-harnesses':{
    // Waist-up, harness clearly on the body (owner: no full-length jeans shot).
    portrait:{productId:'88d4332c-95bc-4859-a31e-33d6ee89fb4d',position:'50% 10%',zoom:1.08},
    looks:{
      // Wide tile: two waist-up harness photos split by a diagonal, not one stretched shot.
      'edit-matching-sets-for-stage-and-pride':{split:[
        {productId:'596c5ec2-e59e-484f-8f73-89221f2b4171',position:'50% 14%'},
        {productId:'b8ab6fa1-1af6-4c52-b6fb-5b766e6d99da',position:'50% 18%'},
      ]},
    },
  },
  'rave-outfits':{
    // Owner-selected Gold Rave Outfit with Skirt, listing 4366965769, original gallery cover.
    portrait:{productId:'f972aed2-6061-4973-8b20-8e1d2c362d77',position:'50% 18%'},
  },
  'rave-tops':{
    // Festival photo, cropped waist-up so the top is the subject.
    portrait:{productId:'c40e0895-a55a-4825-9592-cf6c23a14fe7',position:'50% 16%',zoom:1.45},
    looks:{
      'edit-silver-and-mirror-metallic-tops':{image:{productId:'657bd6d8-fbe1-4441-abad-f574e3380897',position:'50% 6%',zoom:1.7}},
    },
  },
};
