import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {ProductCard} from '@/components/ProductCard';
import {StorefrontCarousel} from '@/components/StorefrontCarousel';
import {selectHomeCatalogRail} from '@/lib/homeCatalogRail';
import type {StorefrontProduct} from '@/lib/types';
import homeHeading from './HomeSectionHeading.module.css';

export function HomeCatalogRail({products}:{products:readonly StorefrontProduct[]}) {
  const pieces = selectHomeCatalogRail(products);
  if (!pieces.length) return null;
  return <section className={`container-feya related-pieces ${homeHeading.rail}`}
    data-home-block="catalog-rail" aria-labelledby="home-catalog-heading">
    <div className={homeHeading.railHeader}>
      <h2 id="home-catalog-heading" className={homeHeading.heading}>Explore our pieces</h2>
      <Link href="/shop" prefetch={false} className="catalog-collections-link">Browse full catalog <ArrowUpRight size={13} aria-hidden="true"/></Link>
    </div>
    <StorefrontCarousel label="featured pieces" variant="pieces" count={pieces.length} interval={3000} pauseOnInteraction>
      {pieces.map((product,index) => <ProductCard key={product.canonical_product_id} product={product} index={index}/>)}
    </StorefrontCarousel>
  </section>;
}
