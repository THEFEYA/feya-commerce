import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight,ChevronDown,Filter,Check} from 'lucide-react';
import {ProductCard} from '@/components/ProductCard';
import type {StorefrontProduct} from '@/lib/types';
import type {CollectionEditTile} from '@/lib/collectionEditTiles';
import {catalogPageHref,defaultShopFilters,filterShopProducts,type ShopFilters} from '@/lib/shopCatalogNavigation';
import styles from './ShoulderArmorLooks.module.css';
import {shoulderPresetLabels} from '@/lib/shoulderCollectionScope';

// Owner-approved editorial order. The original governed headings, body copy,
// product IDs, pricing and product links are kept; art is a separate asset.
const LOOKS=[
  {id:'edit-shoulder-armor-for-men',key:'men',alt:'Gold layered shoulder costume armor worn by a man with a gold mesh face covering'},
  {id:'edit-shoulders-as-part-of-a-full-outfit',key:'full',alt:'White stage outfit with layered gold shoulder armor, gold belt and braided hair'},
  {id:'edit-gold-warrior-shoulders',key:'gold',alt:'Gold one-shoulder armor in glossy vegan leather worn by a desert warrior'},
  {id:'edit-silver-and-futuristic-pauldrons',key:'silver',alt:'Front-facing platinum-haired model wearing silver layered pauldrons and mirrored glasses'},
] as const;
type LookKey=(typeof LOOKS)[number]['key'];

export function hasShoulderLookLayout(entries:CollectionEditTile[]){
  return entries.length===LOOKS.length&&LOOKS.every(look=>entries.some(entry=>entry.id===look.id));
}

export function shoulderLookPreset(id:string,products:StorefrontProduct[]):ShopFilters|null{
  const key:LookKey|undefined=LOOKS.find(look=>look.id===id)?.key;
  if(!key)return null;
  const filters=defaultShopFilters();
  if(key==='full'){
    // A selected piece list is OR in the existing Shop contract. The collection
    // itself supplies the Shoulder constraint. Only use Full Look alone if
    // EVERY member is shoulder-tagged, otherwise don't promise a false preset.
    const scope=defaultShopFilters();scope.piece=['Shoulder'];
    if(filterShopProducts(products,scope).length!==products.length)return null;
    filters.piece=['Full Look'];
    return filters;
  }
  filters.piece=['Shoulder'];
  if(key==='men')filters.audience=['Men'];
  if(key==='gold'){filters.color=['Gold'];filters.persona=['Warrior'];}
  if(key==='silver'){filters.color=['Silver'];filters.style=['Futuristic'];}
  return filters;
}

export function ShoulderArmorLooks({entries,products,catalogPath}:{entries:CollectionEditTile[];products:StorefrontProduct[];catalogPath:string}){
  const byId=new Map(products.map(product=>[product.canonical_product_id,product]));
  return <section className={`container-feya ${styles.section}`} aria-labelledby="collection-style-guide" data-testid="shoulder-shop-by-look">
    <div className={styles.headingRow}><h2 id="collection-style-guide" className={styles.eyebrow}>Shop by look</h2><span aria-hidden="true"/></div>
    <p className={styles.guide}>Find your style with curated selections, then refine the filters to make it your own.</p>
    <div className={styles.grid}>
      {LOOKS.map(look=>{
        const tile=entries.find(entry=>entry.id===look.id);
        if(!tile)return null;
        const f=shoulderLookPreset(tile.id,products);
        const matches=f?filterShopProducts(products,f):[];
        const ids=new Set(matches.map(p=>p.canonical_product_id));
        const curated=tile.picks.map(pick=>byId.get(pick.productId)).filter((p):p is StorefrontProduct=>Boolean(p));
        // The approved design shows the second and third existing curated
        // products. Keep them if they match; don't invent a replacement SKU.
        const preferred=[...curated.slice(1),...curated.slice(0,1)];
        const shown=(f?preferred.filter(p=>ids.has(p.canonical_product_id)):preferred).slice(0,2);
        const href=f&&matches.length>shown.length?catalogPageHref(1,f,catalogPath)+'#catalog':null;
        return <article data-look-card id={tile.id} key={tile.id} className={`${styles.panel} ${styles[look.key]}`} data-look-match-count={f?matches.length:undefined} data-look-preset={href||undefined}>
          <div data-look-portrait className={styles.portrait}><Image src={`/editorial/shoulder-looks/${look.key}-portrait.webp`} alt={look.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 650px) 40vw, 48vw" loading="lazy" unoptimized/></div>
          <div data-look-copy className={styles.copy}>
            <h3 className={styles.title}>{href?<Link href={href} prefetch={false}>{tile.heading}<ArrowUpRight size={17} aria-hidden="true"/></Link>:tile.heading}</h3>
            <p className={styles.body}>{tile.body}</p>
            {href&&f?<>
              <p className={styles.presetFilters} data-testid="shoulder-preset-filters">
                <span className="sr-only">Filters:</span>
                <Filter className={styles.presetIcon} size={11} strokeWidth={1.6} aria-hidden="true"/>
                {shoulderPresetLabels(f).map(label=><span className={styles.presetValue} key={label}><Check size={11} strokeWidth={2.2} aria-hidden="true"/>{label}</span>)}
              </p>
              <Link className={styles.cta} href={href} prefetch={false} aria-label={`View selection: ${tile.heading}, ${matches.length} pieces`}>View selection <ArrowRight size={15} aria-hidden="true"/></Link>
            </>:null}
          </div>
          <ul className={styles.products} aria-label={`Featured products: ${tile.heading}`}>
            {shown.map((product,index)=><li className={styles.mini} key={product.canonical_product_id}><ProductCard product={product} index={index}/></li>)}
          </ul>
        </article>;
      })}
    </div>
  </section>;
}

/** Same original question/answer copy, rendered on the server and disclosed
 * with native details. No JS required and no hidden/rewritten SEO content. */
export function ShoulderArmorFaq({faq}:{faq:readonly {q:string;a:string}[]}){
  const midpoint=Math.ceil(faq.length/2);
  return <section className={`container-feya ${styles.faqSection}`} aria-labelledby="shoulder-questions" data-testid="shoulder-faq">
    <div className={styles.headingRow}><h2 id="shoulder-questions" className={styles.eyebrow}>Questions</h2><span aria-hidden="true"/></div>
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
