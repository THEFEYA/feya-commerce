// Canonical storefront product IDs selected by the owner for the Carnival review.
export const CARNIVAL_PATH = '/collections/carnival-costumes';
export const CARNIVAL_PRODUCTS = {
  goldSilverCouple: 'f012a88f-44db-4e17-ba57-7f60bb7b5719', // Gold & Silver Festival Couple Costume
  matchingCouple: '057fbd51-52f5-4404-b126-e5d75b8599f4', // Gold Matching Couple Festival Outfits
  purpleSkirt: 'f0e73d70-cf3d-4557-8d59-142c78a106ac', // Purple Holographic Rave Set with Skirt
  goldTopSkirt: 'a9fa4b69-4f79-4669-bd60-783a05d12296', // Gold Top and Skirt Set
  redStageWomen: '84cb55e1-a5a8-473c-abcd-17f0dc4161ab', // Red Stage Outfit For Women
  redStudded: '82d2dc58-e635-4bc1-8571-2587641e627f', // Red Stage Outfit with Studded Details
  pinkDrag: '81224290-77db-4738-923b-65a16d1c691a', // Pink Holographic Drag Bodysuit with Gloves
  holographicTopSkirt: 'a6239781-34bb-42a1-85ae-91a733f7df65', // Holographic Top and Skirt Set
  goldRobot: '6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f', // Gold Sci-Fi Robot Costume with Wings
  mirrorBunny: '6ddd240e-01ae-4ac8-800e-3a14dbac64a0', // Broken Mirror Bunny Costume for Stage
  goldBurlesque: '1a8545eb-f997-4ddf-b6c9-c3c0afa1bd7c', // Gold Burlesque Costume with Feather Headpiece
  goldFringe: 'ffbf1db6-6fae-4606-afbe-013415d6421d', // Gold Festival Fringe Outfit
  goldGoddess: '5e034423-6c04-459b-b7d7-0d10ad564c4e', // Gold Goddess Festival Outfit
  redHeadpiece: '7bc4e89c-155d-45b8-982f-46253b7ed18d', // Red Stage Performance Outfit
  whiteHolographic: 'ad0e3743-70cf-4b59-9da6-88080d7f3651', // White Holographic Festival Skirt and Top Set
  desertGoddess: '5cd806f8-8aaa-4b6e-ae6a-4acc716677a2', // Gold Desert Goddess Costume for Women
  goldRaveSkirt: 'afdb0aea-7a68-45e8-bbdb-5b7b03ec71ea', // Gold Rave Outfit with Skirt for Festivals
  holographicFestival: '7c220537-de7c-4157-99c3-ba1f9144d113', // Holographic Festival Outfit for Women
  prideFeathers: '6a4c1f02-8f02-4aca-b70d-8d9ac66b9b40', // Holographic Pride Rave Outfit with Feathers
  redSpine: 'f473fb62-0440-473c-a7fb-a52dccafebc6', // Red Burlesque Costume with Spine Tail
  wings: '74634519-add3-490f-8ef3-3b4d74a7ca7d', // Holographic Wings Costume
  crown: '2b8d122f-5830-4bc6-8e11-7e3ae594c9b2', // Gold Festival Headpiece and Stage Costume Set
  showgirl: 'ca291096-219d-4269-981c-97f6929da308', // Gold Showgirl Costume for Women
} as const;

const p = CARNIVAL_PRODUCTS;
const removed = new Set<string>([p.goldSilverCouple, p.matchingCouple, p.purpleSkirt]);
const additions = [
  p.goldTopSkirt, p.redStageWomen, p.redStudded, p.pinkDrag, p.holographicTopSkirt,
  p.goldRobot, p.mirrorBunny, p.desertGoddess, p.goldRaveSkirt, p.holographicFestival, p.redSpine,
];

export function isCarnivalProduct(id: string): boolean {
  return !removed.has(id);
}

export function carnivalProductIds(releasedIds: readonly string[]): string[] {
  return [...new Set([...releasedIds.filter(isCarnivalProduct), ...additions])];
}

export const CARNIVAL_FRINGE_LOOK = 'fringe-and-feather-costumes';
export const CARNIVAL_COLOR_LOOK = 'mardi-gras-colors';
export const CARNIVAL_GOLD_LOOK = 'gold-carnival-costumes';
export const CARNIVAL_FRINGE_LABEL = 'Fringe & Feather Costumes';
export const CARNIVAL_COLOR_LABEL = 'Mardi Gras Colors & Holographic Costumes';
export const CARNIVAL_FRINGE_IDS = new Set<string>([
  p.goldBurlesque, p.goldFringe, p.goldGoddess, p.redHeadpiece,
  p.whiteHolographic, p.desertGoddess, p.goldRaveSkirt, p.prideFeathers,
]);
