type ReviewedPiece = 'top' | 'bra' | 'skirt';

type ReviewedListing = {
  draftId: string;
  previousSellable: readonly string[];
  additions: readonly ReviewedPiece[];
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
    previousSellable: [], additions: ['skirt'],
  },
  'a94b5c1b-3346-4868-b0f6-7a60d954530e': { // 1885178663
    draftId: '49c35be3-1ef1-43ef-962a-83554040605a',
    previousSellable: [], additions: ['top'],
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
    previousSellable: [], additions: ['bra'],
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
};

export function reviewedShopPieceAdditions(productId: string | undefined, draftId: string | undefined, sellable: Set<string>): readonly ReviewedPiece[] {
  if (!productId || !draftId) return [];
  const reviewed = reviewedListings[productId];
  if (!reviewed || reviewed.draftId !== draftId) return [];
  if (reviewed.previousSellable.length !== sellable.size || !reviewed.previousSellable.every(piece => sellable.has(piece))) return [];
  return reviewed.additions;
}
