type ReviewedPiece = 'top' | 'bra' | 'skirt' | 'headpiece' | 'mask' | 'choker' | 'panties' | 'belt' | 'bodysuit' | 'pants';
type ReviewedChild = 'horns' | 'leg covers' | 'garters';

type ReviewedListing = {
  draftId: string;
  previousSellable: readonly string[];
  additions: readonly ReviewedPiece[];
  childAdditions?: readonly ReviewedChild[];
};

// Each addition is a separately orderable option in this product revision.
const reviewedListings: Record<string, ReviewedListing> = {
  '51487104-166f-45e0-a528-d8b27a6258d6': { // 1760981376
    draftId: '57f0ff48-ab5f-49ac-a184-33be4bb718c9',
    previousSellable: [], additions: ['top'],
  },
  '4033e707-98e2-45ad-9fd6-b7d615673fa3': { // 1784463593
    draftId: '3e540f07-42b2-4145-8055-4f881b720d6c',
    previousSellable: [], additions: ['top', 'skirt'],
  },
  'b28d72d8-330b-400f-b595-124edc3f78f3': { // 1842881838
    draftId: '2350f395-a15e-4847-b9f1-77a2da63ba37',
    previousSellable: ['skirt'], additions: ['top'],
  },
  '98600aa8-307b-4165-a8ae-38e347c114bd': { // 1882682017
    draftId: '83ed5c0f-e191-45d2-b13a-424f50952a80',
    previousSellable: [], additions: ['choker', 'mask', 'skirt'],
  },
  'a94b5c1b-3346-4868-b0f6-7a60d954530e': { // 1885178663
    draftId: '49c35be3-1ef1-43ef-962a-83554040605a',
    previousSellable: [], additions: ['headpiece', 'top'],
  },
  '067628e8-3ecd-4979-8501-6da61ca2f51a': { // 1890025125
    draftId: '5200b0ec-d196-4d51-b751-1199a5985ccf',
    previousSellable: ['skirt'], additions: ['top'],
  },
  '11d2b7ca-3a13-4bcb-b1f2-b91565a20e7e': { // 1900339755
    draftId: 'aef8ada3-deca-4451-a50e-82f91abee8e7',
    previousSellable: [], additions: ['skirt'],
  },
  '40384eea-fd82-40f4-98e7-804383c42796': { // 1901540523
    draftId: '8b121a9f-e21e-4977-aa19-e5d497421332',
    previousSellable: [], additions: ['bra', 'skirt'],
  },
  'ec204df6-13b6-4deb-b493-04391501d72d': { // 4331115124
    draftId: '621608a3-ebd1-464f-8c71-76d38441a829',
    previousSellable: [], additions: ['bra', 'choker'],
  },
  'd42b9d73-1327-49fa-bfab-9a732b133772': { // 4340584466
    draftId: '7270a4b6-2647-4ab3-aedd-af1bf65f9e1a',
    previousSellable: [], additions: ['skirt'],
  },
  'e46d7064-6d80-42db-b321-beb8bbdccc69': { // 4397331078
    draftId: '4d2ccdb7-f44f-4da2-9676-55861feb843a',
    previousSellable: ['skirt'], additions: ['top'],
  },
  '3cffa988-7f84-4fbf-b6e2-67a6164f7dc2': { // 4490122240
    draftId: 'e94a1bd3-9670-4e07-890b-ff2fb055ec19',
    previousSellable: [], additions: ['skirt'],
  },
  '9d6047ad-406d-4279-a10b-2918e111d587': { // 1779245327
    draftId: '557634fa-e0c4-4895-b999-bc9f038334d5',
    previousSellable: [], additions: ['bodysuit'],
  },
  '8441aa63-d524-4ee4-8bdb-2d7b3f6c3bcf': { // 1780316635
    draftId: '771ceacc-085c-4e64-a58c-372bbbdfe413',
    previousSellable: [], additions: ['bodysuit'],
  },
  '2a39f8ec-b5c3-403c-8f1a-7e10bb0ab829': { // 1785419292
    draftId: '37c47867-283a-4d72-b918-d9fae1532196',
    previousSellable: ['bodysuit', 'headpiece'], additions: [],
    childAdditions: ['garters', 'leg covers'],
  },
  '5124ce7f-daf1-45f7-bbe2-0f97f17ecaea': { // 1785673048
    draftId: 'a21c15db-14e1-440b-9ac5-aea6a32aafc0',
    previousSellable: ['arms', 'skirt', 'spine'], additions: ['choker'],
  },
  'd06ab9d9-52c5-4f8c-b583-d9e5316eb69c': { // 1786396925
    draftId: '40cc611a-3d5a-4967-95a4-8f1422c9c1b4',
    previousSellable: ['arms', 'skirt', 'top'], additions: ['choker'],
  },
  'e39f9164-4001-4f63-9407-a1ddd3d962dd': { // 1792447742
    draftId: '843e2b31-62fd-4a02-b17b-4424bd768027',
    previousSellable: [], additions: ['bodysuit'],
    childAdditions: ['leg covers'],
  },
  '8223ea35-644b-4bd8-bd05-4ba7810b116a': { // 1823479818
    draftId: 'c69960b7-b750-4ea4-8e20-442ccd9ccd9c',
    previousSellable: ['bodysuit', 'headpiece', 'legs'], additions: [],
    childAdditions: ['horns'],
  },
  'b18d342a-c323-4f11-8c98-d5eb5f543e12': { // 1842478040
    draftId: 'ea07a9eb-9879-47d5-a824-78572985c5ce',
    previousSellable: ['bodysuit', 'headpiece', 'legs'], additions: [],
    childAdditions: ['horns'],
  },
  'b6fe4fd9-400d-4fc4-a6e1-2e1dee936371': { // 1866805089
    draftId: '1a3c0eef-e3f5-4dcb-ad88-5ef0f2a2c240',
    previousSellable: ['skirt', 'top'], additions: ['choker'],
  },
  'a606be83-50aa-462d-ae54-04e9ce7aeb3b': { // 1866836527
    draftId: '6455b451-9554-4823-8792-2bac428470be',
    previousSellable: ['bodysuit'], additions: ['headpiece'],
  },
  '1dbf149a-739c-4afa-ba59-3b5f99acfb77': { // 1884800699
    draftId: '4e1d7ec7-3617-4ee0-b631-a1f37849c81e',
    previousSellable: ['bodysuit', 'headpiece', 'legs', 'shoulders'], additions: [],
    childAdditions: ['leg covers'],
  },
  '50c370fb-3f41-4e49-8e3b-cbc5e1dd478b': { // 1904672353
    draftId: 'f60f7d29-055e-40c3-80a9-5dc1a15acbe2',
    previousSellable: ['bodysuit', 'headpiece', 'legs'], additions: [],
    childAdditions: ['garters', 'leg covers'],
  },
  '9e47719d-1afd-4298-808e-bacae86bbc38': { // 4332886854
    draftId: '64449f3e-4e7b-4e16-b100-7b09d5093b0c',
    previousSellable: ['legs', 'shoulders', 'skirt', 'top'], additions: ['panties'],
  },
  'e2d129b4-eb97-4ab4-ad6b-dfaef040b5fa': { // 4364725679
    draftId: '7b2776b2-2a37-4b10-b8ff-c7360184a53a',
    previousSellable: ['arms', 'legs', 'shoulders'], additions: ['choker'],
  },
  '32b1e29b-d709-4e00-a95c-6ad0b4c92704': { // 4373243487
    draftId: 'd7690604-a925-48f8-bc2d-56548c3e279c',
    previousSellable: ['arms', 'legs', 'panties', 'shoulders', 'skirt', 'top'], additions: [],
    childAdditions: ['garters'],
  },
  '7bf47f01-8114-4e8f-ba96-632f0fdd8d7d': { // 4449718197
    draftId: '9b168a32-9633-4413-b781-942e29b89995',
    previousSellable: ['arms', 'mask'], additions: ['headpiece', 'pants'],
  },
  '85752f94-b2d7-465e-ace2-40bb77977461': { // 4508715749
    draftId: '9ef0aec0-85ed-468a-b99f-2ddf660677cb',
    previousSellable: ['legs', 'shoulders'], additions: ['belt'],
  },
};

export function getReviewedShopPieces(productId: string | undefined, draftId: string | undefined, sellable: Set<string>): ReviewedListing | undefined {
  if (!productId || !draftId) return undefined;
  const reviewed = reviewedListings[productId];
  if (!reviewed || reviewed.draftId !== draftId) return undefined;
  if (reviewed.previousSellable.length !== sellable.size || !reviewed.previousSellable.every(piece => sellable.has(piece))) return undefined;
  return reviewed;
}
