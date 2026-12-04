import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight,ChevronDown,Filter,Check} from 'lucide-react';
import {ProductCard} from '@/components/ProductCard';
import type {StorefrontProduct} from '@/lib/types';
import type {CollectionEditTile} from '@/lib/collectionEditTiles';
import type {CollectionArt} from '@/config/collectionEditorialArt';
import {filterShopProducts,type ShopFilters} from '@/lib/shopCatalogNavigation';
import styles from './CollectionTemplateLooks.module.css';

/**
 * Owner canon 2026-12-02: "Shop by look" panels for every collection follow the
 * approved Shoulder Armor composition — portrait, serif title with arrow, copy,
 * the exact preset values (filter icon + checks), a neutral "View selection" CTA
 * that opens the same filtered catalog as the hero tile, and two product cards.
 * An odd number of looks never leaves an empty cell: the look with the most
 * matching pieces moves to the end and spans the full row with four cards.
 * Governed headings, copy and picks are rendered unchanged.
 */
export type EditorialLookPreset={href:string;filters:ShopFilters;labels:string[]};

function orderLooks(entries:CollectionEditTile[],matchCount:(entry:CollectionEditTile)=>number){
  if(entries.length<3||entries.length%2===0)return {ordered:entries,wideId:null as string|null};
  let wide=entries[0];
  for(const entry of entries)if(matchCount(entry)>matchCount(wide))wide=entry;
  return {ordered:[...entries.filter(entry=>entry.id!==wide.id),wide],wideId:wide.id};
}

export type EditorialLookArt={imageUrl:string;objectPosition:string;zoom?:number;shiftX?:number;alt?:string};

export function CollectionTemplateLooks({entries,products,presets,art,lookConfig}:{entries:CollectionEditTile[];products:StorefrontProduct[];presets:Map<string,EditorialLookPreset|null>;art?:Map<string,EditorialLookArt>;lookConfig?:CollectionArt['looks']}){
  const byId=new Map(products.map(product=>[product.canonical_product_id,product]));
  const matchesFor=new Map(entries.map(entry=>{const preset=presets.get(entry.id);return [entry.id,preset?filterShopProducts(products,preset.filters):[]] as const;}));
  const {ordered,wideId}=orderLooks(entries,entry=>matchesFor.get(entry.id)?.length||entry.picks.length);
  return <section className={`container-feya ${styles.section}`} aria-labelledby="collection-style-guide" data-testid="collection-template-looks">
    <div className={styles.headingRow}><h2 id="collection-style-guide" className={styles.eyebrow}>Shop by look</h2><span aria-hidden="true"/></div>
    <p className={styles.guide}>Find your style with curated selections, then refine the filters to make it your own.</p>
    <div className={styles.grid}>
      {ordered.map(tile=>{
        const preset=presets.get(tile.id)||null;
        const matches=matchesFor.get(tile.id)||[];
        const ids=new Set(matches.map(p=>p.canonical_product_id));
        const wide=tile.id===wideId;
        const lookArt=art?.get(tile.id);
        const portraitId=tile.picks.find(pick=>pick.imageUrl)?.productId;
        const curated=tile.picks.map(pick=>byId.get(pick.productId)).filter((p):p is StorefrontProduct=>Boolean(p)&&p!.canonical_product_id!==portraitId);
        const inPreset=preset?curated.filter(p=>ids.has(p.canonical_product_id)):curated;
        const fill=preset?matches.filter(p=>p.canonical_product_id!==portraitId&&!inPreset.includes(p)):[];
        // Explicit route-local owner picks are independent of the existing filter.
        // Never invent an extra item or modify membership to fill a card slot.
        const config=lookConfig?.[tile.id];
        // Move the portrait and its fade together so no image edge shows beside the copy.
        const portraitStyle=config?.lowerPortraitOffsetX
          ? {transform:`translateX(${config.lowerPortraitOffsetX}%)`}
          : undefined;
        const restore=config?.includePortraitCard&&portraitId&&(!preset||ids.has(portraitId))?byId.get(portraitId):undefined;
        const baseShown=[...inPreset,...fill,...(restore?[restore]:[])].slice(0,wide?4:2);
        const shown=config?.featuredProductIds
          ? config.featuredProductIds.flatMap(id=>byId.get(id)??[]).slice(0,wide?4:2)
          : [...new Map(baseShown.map(product=>{
          const replacement=config?.cardReplacements?.[product.canonical_product_id];
          const chosen=(replacement?byId.get(replacement):undefined)||product;
          return [chosen.canonical_product_id,chosen] as const;
        })).values()];
        return <article data-look-card id={tile.id} key={tile.id} className={`${styles.panel} ${wide?styles.wide:''}`} data-look-match-count={preset?matches.length:undefined} data-look-preset={preset?.href}>
          {lookArt||tile.imageUrl?<div data-look-portrait className={styles.portrait} style={portraitStyle}><div className={styles.zoomBox} style={lookArt&&(lookArt.shiftX||(lookArt.zoom&&lookArt.zoom!==1))?{transform:`translateX(${lookArt.shiftX||0}%) scale(${lookArt.zoom||1})`,transformOrigin:lookArt.objectPosition}:undefined}><Image src={lookArt?.imageUrl||tile.imageUrl!} alt={lookArt?.alt||tile.imageAlt} fill sizes={lookArt?.zoom&&lookArt.zoom>1?'(min-width: 1280px) 40vw, (min-width: 650px) 70vw, 100vw':wide?'(min-width: 1280px) 22vw, (min-width: 650px) 40vw, 58vw':'(min-width: 1280px) 18vw, (min-width: 650px) 40vw, 58vw'} loading="lazy" style={{objectPosition:lookArt?.objectPosition||tile.objectPosition}}/></div></div>:null}
          <div data-look-copy className={styles.copy}>
            <h3 className={styles.title}>{preset?<Link href={preset.href} prefetch={false}>{tile.heading}<ArrowUpRight size={17} aria-hidden="true"/></Link>:tile.heading}</h3>
            <p className={styles.body}>{tile.body}</p>
            {preset?<>
              <p className={styles.presetFilters} data-testid="collection-preset-filters">
                <span className="sr-only">Filters:</span>
                <Filter className={styles.presetIcon} size={11} strokeWidth={1.6} aria-hidden="true"/>
                {preset.labels.map(label=><span className={styles.presetValue} key={label}><Check size={11} strokeWidth={2.2} aria-hidden="true"/>{label}</span>)}
              </p>
              <Link className={styles.cta} href={preset.href} prefetch={false} aria-label={`View selection: ${tile.heading}, ${matches.length} pieces`}>View selection <ArrowRight size={15} aria-hidden="true"/></Link>
            </>:null}
          </div>
          {shown.length?<ul className={styles.products} aria-label={`Featured products: ${tile.heading}`}>
            {shown.map((product,index)=><li className={styles.mini} key={product.canonical_product_id}><ProductCard product={product} index={index}/></li>)}
          </ul>:null}
        </article>;
      })}
    </div>
  </section>;
}

/** Same governed question/answer copy, two quiet columns with native disclosure. */
export function CollectionTemplateFaq({faq}:{faq:readonly {q:string;a:string}[]}){
  const midpoint=Math.ceil(faq.length/2);
  return <section className={`container-feya ${styles.faqSection}`} aria-labelledby="collection-questions" data-testid="collection-template-faq">
    <div className={styles.headingRow}><h2 id="collection-questions" className={styles.eyebrow}>Questions</h2><span aria-hidden="true"/></div>
    <div className={styles.faqGrid}>
      {[faq.slice(0,midpoint),faq.slice(midpoint)].filter(items=>items.length>0).map((items,column)=><div className={styles.faqColumn} key={column}>
        {items.map((item,index)=><details className={styles.question} key={item.q+'-'+index}>
          <summary><span>{item.q}</span><ChevronDown size={18} strokeWidth={1.7} aria-hidden="true"/></summary>
          <p>{item.a}</p>
        </details>)}
      </div>)}
    </div>
  </section>;
}
