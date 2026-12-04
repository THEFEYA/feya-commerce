import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight,ChevronDown,Filter,Check} from 'lucide-react';
import {ProductCard} from '@/components/ProductCard';
import type {EditorialLook} from '@/lib/collectionEditorialCanon';
import styles from './ShoulderArmorLooks.module.css';

export function CollectionEditorialLooks({looks}:{looks:EditorialLook[]}){
  return <section className={`container-feya ${styles.section}`} aria-labelledby="collection-style-guide" data-testid="editorial-shop-by-look">
    <div className={styles.headingRow}><h2 id="collection-style-guide" className={styles.eyebrow}>Shop by look</h2><span aria-hidden="true"/></div>
    <p className={styles.guide}>Find your style with curated selections, then refine the filters to make it your own.</p>
    <div className={styles.grid}>
      {looks.map(({entry,href,filterLabels,matchCount,photo,lowerPortraitOffsetX,shown})=>
        <article data-look-card id={entry.id} key={entry.id} className={styles.panel} data-look-match-count={matchCount} data-look-preset={href||undefined}>
          {photo?<div data-look-portrait className={styles.portrait} style={lowerPortraitOffsetX?{translate:`max(-3rem, ${lowerPortraitOffsetX}%) 0`}:undefined}><Image src={photo.src} alt={photo.alt||entry.heading} fill sizes="(min-width: 1280px) 25vw, (min-width: 650px) 40vw, 48vw" loading="lazy" style={photo.position?{objectPosition:photo.position}:undefined}/></div>:null}
          <div data-look-copy className={styles.copy}>
            <h3 className={styles.title}>{href?<Link href={href} prefetch={false}>{entry.heading}<ArrowUpRight size={17} aria-hidden="true"/></Link>:entry.heading}</h3>
            <p className={styles.body}>{entry.body}</p>
            {href?<><p className={styles.presetFilters} data-testid="editorial-preset-filters"><span className="sr-only">Filters:</span><Filter className={styles.presetIcon} size={11} strokeWidth={1.6} aria-hidden="true"/>{filterLabels.map(label=><span className={styles.presetValue} key={label}><Check size={11} strokeWidth={2.2} aria-hidden="true"/>{label}</span>)}</p>
              <Link className={styles.cta} href={href} prefetch={false} aria-label={`View selection: ${entry.heading}, ${matchCount} pieces`}>View selection <ArrowRight size={15} aria-hidden="true"/></Link></>:null}
          </div>
          <ul className={styles.products} aria-label={`Featured products: ${entry.heading}`}>{shown.map((product,index)=><li className={styles.mini} key={product.canonical_product_id}><ProductCard product={product} index={index}/></li>)}</ul>
        </article>)}
    </div>
  </section>;
}

export function CollectionEditorialFaq({faq}:{faq:readonly {q:string;a:string}[]}){
  const midpoint=Math.ceil(faq.length/2);
  return <section className={`container-feya ${styles.faqSection}`} aria-labelledby="editorial-questions" data-testid="editorial-faq">
    <div className={styles.headingRow}><h2 id="editorial-questions" className={styles.eyebrow}>Questions</h2><span aria-hidden="true"/></div>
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
