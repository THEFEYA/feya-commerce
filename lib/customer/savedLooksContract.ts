import {isSavedPiece,type SavedPiece} from '../savedPieces.ts';
export const MAX_SAVED_LOOKS=207;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isSavedLooksEnabled(env:Record<string,string|undefined>){return env.FEYA_CUSTOMER_SAVED_LOOKS_ENABLED==='true';}
export function normalizeSavedLookIds(raw:unknown):string[]|null{
 if(!Array.isArray(raw)||raw.length>MAX_SAVED_LOOKS||raw.some(x=>typeof x!=='string'||!UUID.test(x)))return null;
 return [...new Set((raw as string[]).map(x=>x.toLowerCase()))];
}
export type SavedLooksCommand={action:'merge'|'remove';ids:string[]};
export function savedLooksCommand(raw:unknown):SavedLooksCommand|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Record<string,unknown>;
 if(Object.keys(x).length!==2||!('action'in x)||!('ids'in x)||(x.action!=='merge'&&x.action!=='remove'))return null;
 const ids=normalizeSavedLookIds(x.ids);
 if(!ids?.length||(x.action==='remove'&&ids.length!==1))return null;
 return {action:x.action,ids};
}
export type CurrentLookCard={canonical_product_id:string;product_slug:string|null;card_title:string|null;h1:string|null;primary_image_url:string|null};
export type CustomerSavedLook={id:string;piece:SavedPiece|null};
export function currentLookCards(products:readonly CurrentLookCard[]){
 const map=new Map<string,SavedPiece>();
 for(const p of products){
  const piece={id:p.canonical_product_id.toLowerCase(),slug:p.product_slug||'',title:p.card_title||p.h1||'',image:p.primary_image_url||''};
  if(isSavedPiece(piece))map.set(piece.id,piece);
 }
 return map;
}
export function savedLooksProjection(ids:readonly string[],cards:ReadonlyMap<string,SavedPiece>):CustomerSavedLook[]{
 return ids.map(id=>({id,piece:cards.get(id)??null}));
}
