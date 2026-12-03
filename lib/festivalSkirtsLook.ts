// Collection-local, owner-selected skirt silhouettes. This is a saved visual
// selection, NOT a global style, a new product facet, or additional membership.
export const FESTIVAL_SKIRTS_PATH='/collections/festival-skirts';
export const SCULPTURAL_SKIRTS_LOOK='sculptural-armor-skirts' as const;
export type FestivalSkirtsLook=typeof SCULPTURAL_SKIRTS_LOOK;
export const SCULPTURAL_SKIRTS_LABEL='Sculptural & Armor Skirts';
export const SCULPTURAL_SKIRTS_IDS:readonly string[]=[
  "d0625355-308f-4edd-9c28-e358491c12a3",
  "f6b85532-eae2-4036-badc-401141c2ad6e",
  "9c845a5a-666a-47b4-99d6-9f0a393bfa1c",
  "12111ddc-2364-4861-bd93-4bbc27ae4b28",
  "a875757c-140d-4fea-83f9-93098406c3b1",
  "1ff57e72-8360-4f9c-8e9c-768b66fe29e5",
  "d06ab9d9-52c5-4f8c-b583-d9e5316eb69c",
  "2b8d122f-5830-4bc6-8e11-7e3ae594c9b2",
  "b6fe4fd9-400d-4fc4-a6e1-2e1dee936371",
  "df2227dc-3d74-4b19-848f-f9210e46dccd"
];
const selected=new Set(SCULPTURAL_SKIRTS_IDS);
export function matchesFestivalSkirtsLook(productId:string,look:FestivalSkirtsLook|undefined){
 return !look||(look===SCULPTURAL_SKIRTS_LOOK&&selected.has(productId));
}
