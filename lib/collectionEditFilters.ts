import type {StorefrontProduct} from './types.ts';
import {
  AUDIENCES,COLORS,DANCE,EFFECTS,EVENTS,PARTS,PERFORMANCE,PERSONAS,PIECES,STYLES,
  defaultShopFilters,filterShopProducts,type ShopFilters,
} from './shopCatalogNavigation.ts';

/**
 * Owner request 2026-12-01 16:25: a "shop by look" tile re-assembles the
 * collection catalog with the sidebar filters that describe that look.
 *
 * The filter is derived, never hand-written: only filter values whose words
 * appear in the look's heading (and not in the collection's own name) are
 * considered, and a candidate is kept only when it narrows the collection to
 * at most 90%, keeps at least three pieces and contains at least half of the
 * look's own picks. If nothing qualifies, the look has no filter
 * and its tile keeps pointing at the look's section on the page.
 */

type FilterKey='persona'|'style'|'effect'|'color'|'performance'|'dance'|'audience'|'event'|'piece'|'part';

const VALUES:Record<FilterKey,readonly string[]>={
  persona:PERSONAS,style:STYLES,effect:EFFECTS,color:COLORS,performance:PERFORMANCE,
  dance:DANCE,audience:AUDIENCES,event:EVENTS,piece:PIECES,part:PARTS,
};
// Earlier keys win ties: the most descriptive filters first.
const KEY_ORDER:FilterKey[]=['persona','style','effect','color','performance','dance','audience','event','piece','part'];

// Words that are too generic to tie a filter value to a heading.
const GENERIC=new Set(['full','body','upper','lower','set','dancer','queen','and','or','look','stage','fashion','special','face','head','leather','vegan','natural','fabric','textile','plastic','acrylic']);
const SYNONYMS:Record<string,string>={guy:'men',mens:'men',horned:'horn',headdress:'headpiece',chrome:'mirror'};

function singular(word:string){
  if(word.length>4&&word.endsWith('ies'))return word.slice(0,-3)+'y';
  if(word.length>4&&/(ss|x|z|ch|sh)es$/.test(word))return word.slice(0,-2);
  if(word.length>3&&word.endsWith('s')&&!word.endsWith('ss'))return word.slice(0,-1);
  return word;
}

export function editTokens(text:string):Set<string>{
  const words=text.toLowerCase().replace(/[’']s\b/g,'').replace(/[’']/g,'').split(/[^a-z0-9]+/).filter(Boolean);
  return new Set(words.map(word=>{const one=singular(word);return SYNONYMS[one]||one;}));
}

function valueMatchesHeading(value:string,heading:Set<string>){
  const tokens=[...editTokens(value)].filter(token=>!GENERIC.has(token));
  return tokens.length>0&&tokens.some(token=>heading.has(token));
}

export type CollectionEditFilter={filters:ShopFilters;key:FilterKey;values:string[];matched:number;picks:number};

function withValues(key:FilterKey,values:string[],colorMode:'photo'|'available'='photo'):ShopFilters{
  const filters=defaultShopFilters();
  if(key==='color'){filters.color=values;filters.colorMode=colorMode;}
  else (filters as unknown as Record<FilterKey,string[]>)[key]=values;
  return filters;
}

export function collectionEditFilter(heading:string,pickIds:string[],products:StorefrontProduct[],collectionName=''):CollectionEditFilter|null{
  if(products.length<4)return null;
  const words=editTokens(heading);
  // The collection's own defining term (Rave, Skirt, Mask...) never narrows it.
  const own=editTokens(collectionName);
  const picks=new Set(pickIds);
  const candidates:{filters:ShopFilters;key:FilterKey;values:string[]}[]=[];
  for(const key of KEY_ORDER){
    const matched=VALUES[key].filter(value=>valueMatchesHeading(value,words)&&!valueMatchesHeading(value,own));
    if(!matched.length)continue;
    const sets=matched.length>1?[matched,...matched.map(value=>[value])]:[matched];
    for(const values of sets){
      if(key==='color'){
        candidates.push({filters:withValues(key,values,'photo'),key,values});
        candidates.push({filters:withValues(key,values,'available'),key,values});
      }else candidates.push({filters:withValues(key,values),key,values});
    }
  }
  let best:(CollectionEditFilter&{score:number})|null=null;
  for(const candidate of candidates){
    const result=filterShopProducts(products,candidate.filters);
    if(result.length<3||result.length>products.length*0.9)continue;
    const ids=new Set(result.map(product=>product.canonical_product_id));
    const matched=[...picks].filter(id=>ids.has(id)).length;
    if(picks.size&&matched*2<picks.size)continue;
    const coverage=picks.size?matched/picks.size:1;
    const score=coverage*100-(result.length/products.length)*20-KEY_ORDER.indexOf(candidate.key)*0.1-candidate.values.length*0.05;
    if(!best||score>best.score)best={...candidate,matched,picks:picks.size,score};
  }
  if(!best)return null;
  return {filters:best.filters,key:best.key,values:best.values,matched:best.matched,picks:best.picks};
}
