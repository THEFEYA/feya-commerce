export const MENS_RAVE_PATH='/collections/mens-rave-outfits';

// Exact listing identities. The underlying products also belong to other collections.
const excludedMensRaveIds=new Set([
  '4da73818-2f50-43de-b326-8b2c63b17983', // Men's Gold Cyberpunk Armor Costume
  'e51e0a66-8358-41f9-bd51-2ab4833b24b3', // Men's Silver Cyberpunk Captain Armor
  '13300fb8-c39d-476f-9485-75747c4e6599', // Men's Silver Robot Costume with Modular Armor
  '85752f94-b2d7-465e-ace2-40bb77977461', // Men's Silver Sci-Fi Armor with Pauldrons
  'b0b2a75c-f301-45d6-857c-dd6575862619', // White Futuristic Armor Costume for Men
  '3a006050-ab78-4b4d-9964-ed8c9f32e923', // Silver Robot Arm Armor for Men
]);

export function isMensRaveProduct(id:string){
  return !excludedMensRaveIds.has(id);
}

export const MENS_RAVE_FAQ=[
  {q:'How should a chest harness fit for a night of dancing?',a:'Measure around the fullest part of your chest and compare it with the size guide for the harness you like. If you plan to wear a top underneath, measure over it. When you try the harness on, raise both arms and turn your shoulders to check how the straps sit.'},
  {q:'How can I style a men’s rave harness for Pride?',a:'For a club night, wear a black chest harness over a mesh tank or on bare skin with your favorite dance shorts. If you want the straps to carry through the whole outfit, look for a set with a matching choker and leg garters.'},
  {q:'Which pieces should I choose for a desert warrior festival look?',a:'Start with sculpted shoulders and bracers over your own trousers for a simpler look. For a stronger silhouette in photos, try a set with a segmented armor skirt. Each listing shows which pieces come with the option you select.'},
  {q:'When should I order my outfit for a festival?',a:'Work back from the day you travel. Add the making time listed for your outfit to the delivery estimate for your country, and leave time for a try-on. If your festival is close, send the studio your destination, travel date and chosen outfit before ordering.'},
];
