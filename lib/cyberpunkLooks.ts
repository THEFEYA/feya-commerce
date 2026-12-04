import {buildStorefrontFacets} from './storefrontFacets.ts';
import type {StorefrontProduct} from './types.ts';

export const CYBERPUNK_HIDDEN_LOOKS=['edit-mens-cyberpunk-armor'];

// Additional look memberships within Cyberpunk Outfits, keyed by listing identity.
const additionalLooks=new Map<string,'Robot'|'Post-Apocalyptic'>([
  ['85752f94-b2d7-465e-ace2-40bb77977461','Robot'], // Silver Sci-Fi Armor with Pauldrons
  ['e51e0a66-8358-41f9-bd51-2ab4833b24b3','Robot'], // Silver Cyberpunk Captain Armor
  ['4da73818-2f50-43de-b326-8b2c63b17983','Robot'], // Gold Cyberpunk Armor Costume
  ['fefd1c3e-2fd1-47c9-970f-c30962c1a737','Post-Apocalyptic'], // Gold and Black Burning Man Couple Costume
  ['4b0c8180-774d-4d5c-a12c-0864f305d1cb','Post-Apocalyptic'], // Silver Metallic Outfit for Burning Man
  ['3ec78c4d-7cdb-4628-aa3b-083acefcbe45','Post-Apocalyptic'], // Futuristic Black and Gold Festival Bodysuit
]);

export function cyberpunkLookFacets(product:StorefrontProduct):StorefrontProduct{
  const look=additionalLooks.get(product.canonical_product_id);
  if(!look)return product;
  const group=look==='Robot'?'personas':'styles';
  const facets=product.facets??buildStorefrontFacets({canonical_product_id:product.canonical_product_id});
  if(facets[group].includes(look))return product;
  return {...product,facets:{...facets,[group]:[...facets[group],look]}};
}
