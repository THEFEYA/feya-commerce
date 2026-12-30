import {publicProductPath} from './productPublicPath.ts';
import type {StorefrontProduct} from './types.ts';

/** Only the first server-rendered catalog page is described. The number of
 * matching products is not a promise that every product appears in this list. */
export function editorialCollectionJsonLd(input:{
  origin:string;path:string;title:string;description:string;
  parent:{path:string;title:string};
  products:readonly Pick<StorefrontProduct,'product_slug'|'canonical_product_id'|'card_title'|'h1'>[];
  pageSize:number;
}){
 const url=(path:string)=>new URL(path,input.origin).toString();
 const crumbs=[{path:'/',title:'Home'},input.parent,{path:input.path,title:input.title}];
 const listed=input.products.slice(0,input.pageSize);
 return [
   {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map((crumb,index)=>({'@type':'ListItem',position:index+1,name:crumb.title,item:url(crumb.path)}))},
   {'@context':'https://schema.org','@type':'CollectionPage',name:input.title,description:input.description,url:url(input.path),isPartOf:{'@type':'WebSite',name:'TheFEYA',url:url('/')},mainEntity:{'@type':'ItemList',numberOfItems:input.products.length,itemListElement:listed.map((product,index)=>({'@type':'ListItem',position:index+1,url:url(publicProductPath(product.product_slug||product.canonical_product_id)),name:product.card_title||product.h1||'TheFEYA product'}))}},
 ];
}
export const jsonLdScript=(value:unknown)=>({__html:JSON.stringify(value).replace(/</g,'\\u003c')});
