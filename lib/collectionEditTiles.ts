import type {SearchLandingContentModule} from '@/lib/searchLandingPageServer';

type TileProduct={
  canonical_product_id:string;
  product_slug?:string|null;
  primary_image_url?:string|null;
  primary_image_alt?:string|null;
};

export type CollectionEditPick={productId:string;label:string;slug:string;imageUrl:string|null;imageAlt:string};

export type CollectionEditTile={
  id:string;
  heading:string;
  body:string;
  imageUrl:string|null;
  imageAlt:string;
  objectPosition:string;
  picks:CollectionEditPick[];
};

export function collectionEditAnchor(heading:string):string{
  const slug=heading.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
  return `edit-${slug||'look'}`;
}

// Landscape tiles crop portrait product photos, so the focal band follows the
// part of the outfit the edit is about (a skirt edit shows the skirt, a mask
// or headpiece edit shows the head).
export function collectionEditObjectPosition(heading:string):string{
  if(/skirt|fringe|belt|waist|leg/i.test(heading))return '50% 68%';
  if(/mask|headpiece|headdress|horn|hood|helmet|crown/i.test(heading))return '50% 12%';
  if(/armou?r|warrior|bracer|gauntlet|shoulder|pauldron|harness|corset|top/i.test(heading))return '50% 24%';
  return '50% 30%';
}

// One entry per module, in order. Picks keep the module's labels and are limited
// to products in this page's membership; the cover is the first pick with a
// primary photo (null when none, so the module still renders as text).
export function buildCollectionEditTiles(modules:SearchLandingContentModule[],products:TileProduct[]):CollectionEditTile[]{
  const byId=new Map(products.map(product=>[product.canonical_product_id,product]));
  const tiles:CollectionEditTile[]=[];
  const used=new Set<string>();
  for(const module of modules){
    const picks:CollectionEditPick[]=[];
    for(const pick of module.picks||[]){
      const product=byId.get(pick.product_id);
      if(!product?.product_slug)continue;
      picks.push({
        productId:pick.product_id,
        label:pick.label,
        slug:product.product_slug,
        imageUrl:product.primary_image_url||null,
        imageAlt:product.primary_image_alt||pick.label,
      });
    }
    const cover=picks.find(pick=>pick.imageUrl);
    let id=collectionEditAnchor(module.heading);
    while(used.has(id))id=`${id}-2`;
    used.add(id);
    tiles.push({
      id,
      heading:module.heading,
      body:module.body,
      imageUrl:cover?.imageUrl||null,
      imageAlt:cover?.imageAlt||module.heading,
      objectPosition:collectionEditObjectPosition(module.heading),
      picks,
    });
  }
  return tiles;
}

export function collectionEditTilesWithCover(entries:CollectionEditTile[]):(CollectionEditTile&{imageUrl:string})[]{
  return entries.filter((entry):entry is CollectionEditTile&{imageUrl:string}=>Boolean(entry.imageUrl));
}
