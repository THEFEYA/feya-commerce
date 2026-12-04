import {COLLECTION_DIRECTORY_GROUPS} from './discoveryHubs.ts';

export type DirectoryCollection = {
  slug: string;
  href: string;
  label: string;
  description: string;
  hero: string;
  alt: string;
  position: string;
  productIds: readonly string[];
  looks: readonly {label: string; href: string}[];
};

type DirectoryArt = Omit<DirectoryCollection, 'slug' | 'href' | 'label'>;

// Portraits, product identities and look destinations from the approved storefront.
// Current product photography, titles, prices and availability come from the catalog.
const approvedArt: Readonly<Record<string, DirectoryArt>> = {
  "festival-outfits": {
    description: "Gold fringe, holographic sets and desert armor, with matching looks for two.",
    hero: "https://i.etsystatic.com/54033853/r/il/f45b8c/8067515012/il_fullxfull.8067515012_rimi.jpg",
    alt: "A gold fringe top and skirt from the Desert Goddess festival costume.",
    position: "50% 20%",
    productIds: [
      "f012a88f-44db-4e17-ba57-7f60bb7b5719",
      "5602d557-9d98-454b-bc98-9b9ea84b442f",
      "b524764b-6dba-4c51-be55-f1ec92fc60cf",
      "9d1d101d-e1d1-48fd-ac41-65c07dd5ce05",
    ],
    looks: [
      {label: "Gold & Silver Skirt Sets", href: "/collections/festival-outfits?piece=Skirt&color=Gold%2CSilver#catalog"},
      {label: "Holographic Festival Looks", href: "/collections/festival-outfits?color=Holographic&color_mode=available#catalog"},
      {label: "Desert Festival Warrior Armor", href: "/collections/festival-outfits?persona=Warrior#catalog"},
      {label: "Matching Festival Looks", href: "/collections/festival-outfits?audience=Couples#catalog"},
    ],
  },
  "rave-outfits": {
    description: "Mirror finishes, holographic layers and futuristic sets for dance floors after dark.",
    hero: "/editorial/rave-looks/silver-braid-hero-v1.webp",
    alt: "Sculpted silver shoulders, mirrored sunglasses and a long black braid.",
    position: "50% 100%",
    productIds: [
      "0403df9f-3ff9-498d-b3d9-69ad64b3dd4c",
      "dfd36bcb-88f9-40fb-95c9-8e6e4c609fdd",
      "39d33dfd-1a01-458a-94c7-8372f344bce5",
      "6bfcc9e6-3d45-4ef4-934f-12dd9dfc4532",
    ],
    looks: [
      {label: "Metallic, chrome and silver rave sets", href: "/collections/rave-outfits?color=Silver#catalog"},
      {label: "Holographic rave wear", href: "/collections/rave-outfits?color=Holographic#catalog"},
      {label: "Futuristic, cyberpunk and armor looks", href: "/collections/rave-outfits?style=Futuristic%2CCyberpunk#catalog"},
      {label: "Outfits for New Year’s Eve and indoor winter raves", href: "/collections/rave-outfits#edit-outfits-for-new-years-eve-and-indoor-winter-raves"},
    ],
  },
  "mens-rave-outfits": {
    description: "Chest harnesses and desert warrior sets for club nights and outdoor festivals.",
    hero: "/editorial/mens-rave/festival-dancer.webp",
    alt: "Dancer in a black chest harness and amber glasses at an outdoor rave.",
    position: "44% 43%",
    productIds: [
      "1eb4b55c-dedf-4399-92fd-c94c8d962091",
      "596c5ec2-e59e-484f-8f73-89221f2b4171",
      "f3f7a334-3b77-44ce-bb2a-b0daff184ab1",
      "8635ab3f-cf01-42fb-a4da-508c7fd0db65",
    ],
    looks: [
      {label: "Desert Warrior Festival Looks", href: "/collections/mens-rave-outfits?persona=Warrior#catalog"},
      {label: "Men’s Rave Harnesses", href: "/collections/mens-rave-outfits?piece=Harness#catalog"},
    ],
  },
  "burning-man-outfits": {
    description: "Warrior armor, sculpted shoulders and coordinating desert looks for two.",
    hero: "/editorial/home-couture/burning-man-hero-owner-original-v2.webp",
    alt: "Model in a gold winged headband and sculpted gold collar with a white festival outfit.",
    position: "50% 100%",
    productIds: [
      "457416ed-92b3-4450-a5b0-ff4e27ee11a2",
      "fefd1c3e-2fd1-47c9-970f-c30962c1a737",
      "a6a81b75-c4a2-4b64-a2a9-48a221b08dc1",
      "b6e0171f-4d42-4d71-88b1-ee0d4e0e109e",
    ],
    looks: [
      {label: "Female Warrior Armor", href: "/collections/burning-man-outfits?persona=Warrior&audience=Women#catalog"},
      {label: "Futuristic & Glam Costumes", href: "/collections/burning-man-outfits?style=Glam%2CFuturistic#catalog"},
      {label: "Couple costumes", href: "/collections/burning-man-outfits?audience=Couples#catalog"},
      {label: "Men’s Desert Armor Outfits", href: "/collections/burning-man-outfits?persona=Warrior&audience=Men#catalog"},
    ],
  },
  "edc-outfits": {
    description: "Holographic outfits and bright gold or silver sets that catch the stage lights.",
    hero: "https://i.etsystatic.com/54033853/r/il/1a58d6/7186673460/il_fullxfull.7186673460_7uih.jpg",
    alt: "Gold harness top with pointed shoulders, pleated hip skirt and garters.",
    position: "50% 18%",
    productIds: [
      "f0e73d70-cf3d-4557-8d59-142c78a106ac",
      "9c59e997-1e03-463b-8f3d-3259c71d05d0",
      "dfd36bcb-88f9-40fb-95c9-8e6e4c609fdd",
      "158e7824-4876-4991-b506-e3f6f4aa8371",
    ],
    looks: [
      {label: "Holographic sets that catch the lights", href: "/collections/edc-outfits?color=Holographic#catalog"},
      {label: "Gold and silver sets for a glam look", href: "/collections/edc-outfits?color=Gold%2CSilver#catalog"},
    ],
  },
  "performance-costumes": {
    description: "Showgirl headpieces, dance sets, sci-fi armor and sculptural drag costumes.",
    hero: "https://i.etsystatic.com/54033853/r/il/91be0d/6570762992/il_fullxfull.6570762992_qrjs.jpg",
    alt: "Silver stage costume with a mask, sculpted top and skirt.",
    position: "50% 20%",
    productIds: [
      "6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f",
      "f473fb62-0440-473c-a7fb-a52dccafebc6",
      "2b8d122f-5830-4bc6-8e11-7e3ae594c9b2",
      "e46d7064-6d80-42db-b321-beb8bbdccc69",
    ],
    looks: [
      {label: "Showgirl & Headpiece Sets", href: "/collections/performance-costumes?piece=Headpiece#catalog"},
      {label: "Dance & Go-Go Costumes", href: "/collections/performance-costumes?dance=Go-Go+Dancer#catalog"},
      {label: "Robot & Sci-Fi Armor Looks", href: "/collections/performance-costumes?persona=Robot#catalog"},
      {label: "Drag Show Costumes", href: "/collections/performance-costumes?performance=Drag+Queen#catalog"},
    ],
  },
  "showgirl-costumes": {
    description: "Feathered headpieces, gold fringe and chrome sets for showgirl and cabaret looks.",
    hero: "https://i.etsystatic.com/54033853/r/il/aff92e/7271330753/il_fullxfull.7271330753_ngjm.jpg",
    alt: "Performer on stage in a reflective gold halter top and sculpted waist piece.",
    position: "50% 18%",
    productIds: [
      "1a8545eb-f997-4ddf-b6c9-c3c0afa1bd7c",
      "103ff46a-892a-4961-80b1-e6996727c395",
      "6a4c1f02-8f02-4aca-b70d-8d9ac66b9b40",
      "9e47719d-1afd-4298-808e-bacae86bbc38",
    ],
    looks: [
      {label: "Showgirl sets with a headpiece", href: "/collections/showgirl-costumes?piece=Headpiece#catalog"},
      {label: "Gold Showgirl Costume Sets", href: "/collections/showgirl-costumes?piece=Full+Look&color=Gold#catalog"},
      {label: "Silver and chrome showgirl sets", href: "/collections/showgirl-costumes?piece=Full+Look&color=Silver#catalog"},
      {label: "Holographic Showgirl Costume Sets", href: "/collections/showgirl-costumes?color=Holographic#catalog"},
      {label: "Burlesque and cabaret looks", href: "/collections/showgirl-costumes?style=Burlesque#catalog"},
    ],
  },
  "go-go-dancer-outfits": {
    description: "Dance bodysuits, skirt sets and futuristic looks for women and men.",
    hero: "https://i.etsystatic.com/54033853/r/il/fb7e7b/7355470341/il_fullxfull.7355470341_6y5c.jpg",
    alt: "Dancer in silver pointed shoulders, a sculpted silver top and a ring-linked belt.",
    position: "50% 12%",
    productIds: [
      "df030151-5853-46c1-be89-06f059224a44",
      "e46d7064-6d80-42db-b321-beb8bbdccc69",
      "b0b2a75c-f301-45d6-857c-dd6575862619",
      "e7238b1d-565c-4c4d-a7ae-a4402de80720",
    ],
    looks: [
      {label: "Dance Bodysuits", href: "/collections/go-go-dancer-outfits?piece=Bodysuit#catalog"},
      {label: "Skirt & Stage Looks", href: "/collections/go-go-dancer-outfits?piece=Skirt#catalog"},
      {label: "Futuristic Dance Looks", href: "/collections/go-go-dancer-outfits?style=Futuristic#catalog"},
      {label: "Men’s Go-Go Costumes", href: "/collections/go-go-dancer-outfits?audience=Men#catalog"},
    ],
  },
  "carnival-costumes": {
    description: "Feathered crowns, fringed skirts and colorful holographic parade looks.",
    hero: "/editorial/home-couture/carnival-hero-cutout-v1.webp",
    alt: "Gold carnival costume with reflective strips and a matching handheld mask.",
    position: "50% 100%",
    productIds: [
      "7bc4e89c-155d-45b8-982f-46253b7ed18d",
      "5e034423-6c04-459b-b7d7-0d10ad564c4e",
      "81224290-77db-4738-923b-65a16d1c691a",
      "6739b15c-f2f3-4a26-9e2a-3a0b5a3e2d2f",
    ],
    looks: [
      {label: "Feather and crown headpieces", href: "/collections/carnival-costumes?piece=Headpiece%2CCrown#catalog"},
      {label: "Gold Carnival Costumes", href: "/collections/carnival-costumes?look=gold-carnival-costumes#catalog"},
      {label: "Fringe & Feather Costumes", href: "/collections/carnival-costumes?look=fringe-and-feather-costumes#catalog"},
      {label: "Mardi Gras Colors & Holographic Costumes", href: "/collections/carnival-costumes?look=mardi-gras-colors#catalog"},
    ],
  },
  "cosplay-costumes": {
    description: "Dark fantasy crowns, golden armor and creature-inspired costume details.",
    hero: "/editorial/cosplay-looks/gold-horned-corset-coral.webp",
    alt: "Model in a gold horned headdress and sculpted corset against a coral backdrop.",
    position: "50% 0%",
    productIds: [
      "5124ce7f-daf1-45f7-bbe2-0f97f17ecaea",
      "98600aa8-307b-4165-a8ae-38e347c114bd",
      "a767a1c1-65e7-4c0a-bd18-7a92f8ea4986",
      "7bb70eab-b2f5-4079-96e7-d116484d1466",
    ],
    looks: [
      {label: "Dark Fantasy", href: "/collections/cosplay-costumes?color=Black&style=Fantasy%2CGoth#catalog"},
      {label: "Golden Glamour", href: "/collections/cosplay-costumes?color=Gold&style=Glam%2CFantasy#catalog"},
      {label: "Futuristic Cosplay", href: "/collections/cosplay-costumes?color=Silver&style=Futuristic#catalog"},
      {label: "Creature-Inspired Cosplay", href: "/collections/cosplay-costumes?piece=Mask%2CWings%2CTail#catalog"},
    ],
  },
  "cyberpunk-outfits": {
    description: "Chrome shoulders, robot suits and holographic armor for a futuristic silhouette.",
    hero: "/editorial/cyberpunk-looks/cyberpunk-hero-approved.webp",
    alt: "Model with teal braids, a black zip-front corset and sculpted blue arm armor.",
    position: "50% 0%",
    productIds: [
      "2973f3ae-6097-49c0-ab91-21a9697560cc",
      "51a30d6f-a588-49b9-b077-5f33488efd36",
      "e39f9164-4001-4f63-9407-a1ddd3d962dd",
      "a83b1b51-79be-4cae-a943-661060a34080",
    ],
    looks: [
      {label: "Women’s Silver & Chrome Cyber Armor", href: "/collections/cyberpunk-outfits?color=Silver&style=Cyberpunk&audience=Women#catalog"},
      {label: "Robot & Cyborg Costumes", href: "/collections/cyberpunk-outfits?persona=Robot#catalog"},
      {label: "Holographic Cyber Looks", href: "/collections/cyberpunk-outfits?color=Holographic&color_mode=available#catalog"},
      {label: "Post-Apocalyptic Glam Outfits", href: "/collections/cyberpunk-outfits?style=Post-Apocalyptic#catalog"},
    ],
  },
  "shoulder-armor": {
    description: "Gold warrior shoulders and silver futuristic pauldrons, worn alone or styled in a full outfit.",
    hero: "/editorial/shoulder-hero-preview/hero-gold-smile-v1.webp",
    alt: "Braided model in a white bodysuit, gold headband and layered gold shoulder armor.",
    position: "50% 10%",
    productIds: [
      "5f0df65c-4b04-4905-80c5-53bd7e807063",
      "043406cd-0a96-45c5-8796-57c5cc4b276e",
      "85752f94-b2d7-465e-ace2-40bb77977461",
      "453ffb2e-2ed9-4e8d-b74c-e891604f9644",
    ],
    looks: [
      {label: "Silver and Futuristic Pauldrons", href: "/collections/shoulder-armor?piece=Shoulder&color=Silver&style=Futuristic#catalog"},
      {label: "Shoulder Armor for Men", href: "/collections/shoulder-armor?piece=Shoulder&audience=Men#catalog"},
      {label: "Gold Warrior Shoulders", href: "/collections/shoulder-armor?piece=Shoulder&color=Gold&persona=Warrior#catalog"},
      {label: "Shoulders as Part of a Full Outfit", href: "/collections/shoulder-armor?piece=Full+Look#catalog"},
    ],
  },
  "festival-skirts": {
    description: "Discover metallic skirt sets, moving fringe and sculptural armor skirts.",
    hero: "https://i.etsystatic.com/54033853/r/il/0210a4/6696170658/il_fullxfull.6696170658_mjzp.jpg",
    alt: "Back view of a gold fringe festival skirt.",
    position: "67% 72%",
    productIds: [
      "79754caa-9c09-4241-8c08-d0c9e60db460",
      "c35b5b75-7e6e-492b-9528-6a126384086e",
      "df2227dc-3d74-4b19-848f-f9210e46dccd",
      "7c220537-de7c-4157-99c3-ba1f9144d113",
    ],
    looks: [
      {label: "Silver & Metallic Skirts", href: "/collections/festival-skirts?color=Silver#catalog"},
      {label: "Fringe skirts that move", href: "/collections/festival-skirts#edit-fringe-skirts-that-move"},
      {label: "Holographic and white skirts", href: "/collections/festival-skirts?color=White%2CHolographic#catalog"},
      {label: "Sculptural & Armor Skirts", href: "/collections/festival-skirts?look=sculptural-armor-skirts#catalog"},
    ],
  },
  "rave-tops": {
    description: "Gold tops with matching skirts, holographic tops and silver mirror designs.",
    hero: "https://i.etsystatic.com/54033853/r/il/64e7f0/6993816945/il_fullxfull.6993816945_5rs4.jpg",
    alt: "Holographic disc top with harness straps and layered shoulders at a festival.",
    position: "50% 16%",
    productIds: [
      "9c845a5a-666a-47b4-99d6-9f0a393bfa1c",
      "256c75b4-f378-4b21-8321-9d5766bd209c",
      "a6beccc2-bbd3-4040-8e29-af06efd6dd97",
      "9d1d101d-e1d1-48fd-ac41-65c07dd5ce05",
    ],
    looks: [
      {label: "Gold tops with matching skirts", href: "/collections/rave-tops?piece=Skirt&color=Gold#catalog"},
      {label: "Holographic tops for laser light", href: "/collections/rave-tops?color=Holographic#catalog"},
      {label: "Silver & Mirror Metallic Outfits with Tops", href: "/collections/rave-tops?color=Silver#catalog"},
    ],
  },
  "bodysuits": {
    description: "One-piece looks for fantasy, dance and stage, from sculpted armor to holographic finishes.",
    hero: "https://i.etsystatic.com/54033853/r/il/16d4c8/7030793148/il_fullxfull.7030793148_lqs6.jpg",
    alt: "Silver metallic bodysuit with matching shoulder armor and arm cuffs.",
    position: "50% 20%",
    productIds: [
      "f81adf93-49a7-489c-b3a8-02520accce59",
      "a97ca78f-ed0d-4f17-a18d-8d54efd2679a",
      "a3aa7148-889a-42de-9d2d-2e0fca631ed4",
      "09f51ad4-6b90-4311-aa5a-54f91cf4b7bf",
    ],
    looks: [
      {label: "Metallic & Armor Bodysuits", href: "/collections/bodysuits?persona=Warrior#catalog"},
      {label: "Holographic Bodysuits", href: "/collections/bodysuits?color=Holographic&color_mode=available#catalog"},
      {label: "Fantasy Bodysuits", href: "/collections/bodysuits?style=Fantasy#catalog"},
      {label: "Dance & Go-Go Bodysuits", href: "/collections/bodysuits?dance=Go-Go+Dancer#catalog"},
    ],
  },
  "mens-chest-harnesses": {
    description: "Suspender-style harnesses, chest straps and coordinated sets for stage and Pride.",
    hero: "https://i.etsystatic.com/54033853/r/il/d60bd5/6790434356/il_fullxfull.6790434356_c9l6.jpg",
    alt: "A black leather chest harness with crossed front straps.",
    position: "50% 10%",
    productIds: [
      "7cf4ea37-cd11-4203-860c-7eed4ae965ba",
      "b8ab6fa1-1af6-4c52-b6fb-5b766e6d99da",
      "882793f6-15ca-4617-a579-5cd47290ce72",
      "596c5ec2-e59e-484f-8f73-89221f2b4171",
    ],
    looks: [
      {label: "Suspender styles for a shirt or vest", href: "/collections/mens-chest-harnesses#edit-suspender-styles-for-a-shirt-or-vest"},
      {label: "Chest straps and material choices", href: "/collections/mens-chest-harnesses#edit-chest-straps-and-material-choices"},
      {label: "Matching sets for stage and Pride", href: "/collections/mens-chest-harnesses?event=Pride#catalog"},
    ],
  },
  "costume-masks": {
    description: "Sculpted animal masks and cyberpunk face pieces for masquerades and performance.",
    hero: "https://i.etsystatic.com/54033853/r/il/703097/6773599400/il_fullxfull.6773599400_g1mx.jpg",
    alt: "Sculpted mirrored rabbit mask and matching costume.",
    position: "50% 18%",
    productIds: [
      "7bf47f01-8114-4e8f-ba96-632f0fdd8d7d",
      "c9ec5047-d7ca-4a97-9247-8d3fb56a3953",
      "6ddd240e-01ae-4ac8-800e-3a14dbac64a0",
      "ff0996b6-f369-4313-baf5-2d465d9c06f2",
    ],
    looks: [
      {label: "Animal Masquerade Masks", href: "/collections/costume-masks?look=animal-masquerade-masks#catalog"},
      {label: "Cyberpunk Warrior Masks", href: "/collections/costume-masks?look=cyberpunk-warrior-masks#catalog"},
    ],
  },
  "costume-headpieces": {
    description: "Tall horns, showgirl headdresses and pointed crowns for fantasy and sci-fi looks.",
    hero: "https://i.etsystatic.com/54033853/r/il/9ad190/6297355058/il_fullxfull.6297355058_pnz8.jpg",
    alt: "A pointed black crown worn with a dark fantasy costume.",
    position: "50% 12%",
    productIds: [
      "8b4e23fd-456e-462b-a6b3-8aaa0333debe",
      "c661cd70-55e4-445e-97ab-591e22d02221",
      "5e034423-6c04-459b-b7d7-0d10ad564c4e",
      "c7b07eb1-d003-471b-a3f9-40b1c98edc19",
    ],
    looks: [
      {label: "Horned headpieces", href: "/collections/costume-headpieces?piece=Horns#catalog"},
      {label: "Showgirl and goddess headdresses", href: "/collections/costume-headpieces?performance=Showgirl#catalog"},
      {label: "Fantasy Crowns & Sci-Fi Headpieces", href: "/collections/costume-headpieces?style=Sci-Fi%2CFantasy#catalog"},
      {label: "Carnival & Masquerade Masks", href: "/collections/costume-headpieces?piece=Mask#catalog"},
    ],
  },
};

const activeTiles = new Map(COLLECTION_DIRECTORY_GROUPS.flatMap(group => group.tiles.map(tile => [tile.code, tile] as const)));

function section(id: string, label: string, slugs: string[], feature?: string) {
  const collections = slugs.flatMap(slug => {
    const tile = activeTiles.get(slug);
    return tile ? [{slug, href: tile.href, label: tile.label, ...approvedArt[slug]}] : [];
  });
  return {id, label, collections, feature};
}

export const DIRECTORY_SECTIONS = [
  section("festivals", "Festivals & Rave", ["festival-outfits", "rave-outfits", "mens-rave-outfits", "burning-man-outfits", "edc-outfits"], "festival-outfits"),
  section("stage", "Stage & Carnival", ["performance-costumes", "showgirl-costumes", "go-go-dancer-outfits", "carnival-costumes"]),
  section("fantasy", "Fantasy & Sci-Fi", ["cosplay-costumes", "cyberpunk-outfits"]),
  section("pieces", "Costume Pieces", ["shoulder-armor", "festival-skirts", "rave-tops", "bodysuits", "mens-chest-harnesses", "costume-masks", "costume-headpieces"], "shoulder-armor"),
];
export const DIRECTORY_BY_PATH = new Map(DIRECTORY_SECTIONS.flatMap(group => group.collections.map(collection => [collection.href, collection] as const)));
