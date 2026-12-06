import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {ProductCard} from '@/components/ProductCard';
import {StorefrontCarousel} from '@/components/StorefrontCarousel';
import {selectHomeCatalogRail} from '@/lib/homeCatalogRail';
import type {StorefrontProduct} from '@/lib/types';

export function HomeCatalogRail({products}:{products:readonly StorefrontProduct[]}) {
  const pieces = selectHomeCatalogRail(products);
  if (!pieces.length) return null;
  return <section className="container-feya related-pieces pt-7 pb-7 sm:pt-9 sm:pb-10"
    data-home-block="catalog-rail" aria-labelledby="home-catalog-heading">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id="home-catalog-heading" className="display-section text-bone text-[clamp(23px,2.4vw,32px)]">Explore our pieces</h2>
      <Link href="/shop" prefetch={false} className="catalog-collections-link">Browse full catalog <ArrowUpRight size={13} aria-hidden="true"/></Link>
    </div>
    <StorefrontCarousel label="featured pieces" variant="pieces" count={pieces.length} interval={3000} pauseOnInteraction>
      {pieces.map((product,index) => <ProductCard key={product.canonical_product_id} product={product} index={index}/>)}
    </StorefrontCarousel>
  </section>;
}
