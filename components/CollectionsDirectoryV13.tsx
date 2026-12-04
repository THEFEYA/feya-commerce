import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {connection} from 'next/server';
import {cache, Suspense, type CSSProperties} from 'react';
import {ArrowRight, ArrowUpRight, ChevronDown} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {SalePrice} from '@/components/SalePrice';
import {DIRECTORY_SECTIONS, type DirectoryCollection} from '@/config/collectionDirectoryEdits';
import {readDiscoveryHubCatalog} from '@/lib/discoveryHubServer';
import {mainCompareAtPrice, mainRegularPrice, productSlug, productTitle} from '@/lib/storefront';
import type {StorefrontProduct} from '@/lib/types';
import styles from './CollectionsDirectory.module.css';

function ProductExample({product}: {product: StorefrontProduct}) {
  const title = productTitle(product);
  const slug = productSlug(product);
  const price = mainRegularPrice(product);
  const previous = mainCompareAtPrice(product);

  return <Link href={`/shop/${slug}`} prefetch={false} className={styles.sample} data-directory-product={product.canonical_product_id}>
    <span className={styles.samplePhoto}>
      <Image src={product.primary_image_url!} alt={product.primary_image_alt || title} fill
        sizes="(max-width: 599px) 68px, (max-width: 1159px) 19vw, 11vw"/>
    </span>
    <span className={styles.caption}>
      <span className={styles.productName} title={title}>{title}</span>
      {price != null && <span className={styles.price}><SalePrice regular={previous != null && previous > price ? previous : price}
        sale={price} currency={product.currency || 'EUR'} testidPrefix={`directory-price-${slug}`}/></span>}
    </span>
  </Link>;
}

// The product strips share one request-scoped read, including the closed-review gate.
const readProductIndex = cache(async () => {
  await connection();
  let catalog: StorefrontProduct[] | null;
  try {
    catalog = await readDiscoveryHubCatalog();
  } catch {
    // Keep the approved portraits and working collection links during a catalog outage.
    console.warn('collection_directory_product_read_unavailable');
    catalog = [];
  }
  if (catalog === null) notFound();
  return new Map(catalog.filter(p => p.primary_image_url).map(p => [p.canonical_product_id, p]));
});

async function ProductExamples({collection, wide}: {collection: DirectoryCollection; wide: boolean}) {
  const productIndex = await readProductIndex();
  const products = collection.productIds.flatMap(id => productIndex.get(id) || []).slice(0, wide ? 4 : 2);
  if (!products.length) return null;
  return <div className={styles.samples} style={{'--sample-count':products.length} as CSSProperties}
    role="group" aria-label={`Pieces from ${collection.label}`}>
    {products.map(product => <ProductExample key={product.canonical_product_id} product={product}/>)}
  </div>;
}

function CollectionPanel({collection, wide, first}: {
  collection: DirectoryCollection;
  wide: boolean;
  first: boolean;
}) {
  const {slug, label, href, hero, alt, position, description, looks} = collection;

  return <article className={`${styles.panel} ${wide ? styles.wide : ''}`} data-directory-collection={slug} aria-labelledby={`edit-${slug}`}>
    <div className={styles.story}>
      <Link href={href} prefetch={false} aria-hidden="true" tabIndex={-1} className={styles.portrait}>
        <Image src={hero} alt={alt} fill loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined}
          sizes="(max-width: 599px) 41vw, (max-width: 1159px) 24vw, 17vw" style={{objectPosition:position}}/>
      </Link>
      <div className={styles.copy}>
        <h3 id={`edit-${slug}`}><Link href={href} prefetch={false}>{label}</Link></h3>
        <p>{description}</p>
        <details className={styles.looks}>
          <summary>Shop by look <span>({looks.length})</span><ChevronDown size={13} aria-hidden="true"/></summary>
          <ul>{looks.map(look => <li key={look.href}><Link href={look.href} prefetch={false}>{look.label}</Link></li>)}</ul>
        </details>
        <Link href={href} prefetch={false} className={styles.open} aria-label={`View ${label} collection`}>
          View collection <ArrowUpRight size={14} aria-hidden="true"/>
        </Link>
      </div>
    </div>
    <Suspense fallback={<div className={styles.samples} aria-hidden="true"/>}>
      <ProductExamples collection={collection} wide={wide}/>
    </Suspense>
  </article>;
}

function DirectoryGroups() {
  return DIRECTORY_SECTIONS.map((section, index) => <section key={section.id} id={section.id} className={styles.section} aria-labelledby={`section-${section.id}`}>
    <h2 id={`section-${section.id}`} className={styles.sectionTitle}>{section.label}</h2>
    <div className={styles.grid}>{section.collections.map((collection, i) =>
      <CollectionPanel key={collection.slug} collection={collection} wide={section.feature === collection.slug} first={index === 0 && i === 0}/>
    )}</div>
  </section>);
}

export function CollectionsDirectoryV13() {
  return <main className={`visual-commerce-shell relative min-h-screen ${styles.directory}`}>
    <Suspense fallback={null}><Header/></Suspense>
    <div className={`container-feya ${styles.content}`}>
      <header className={styles.intro}>
        <div>
          <h1>All Collections</h1>
          <p>Explore curated TheFEYA looks for festivals, the stage and beyond. Browse a whole collection or go straight to a piece.</p>
        </div>
        <Link href="/shop" prefetch={false} className={styles.shopAll}>Shop all pieces <ArrowRight size={15} aria-hidden="true"/></Link>
      </header>
      <nav className={styles.index} aria-label="Collection families">
        {DIRECTORY_SECTIONS.map(section => <a key={section.id} href={`#${section.id}`}>{section.label}</a>)}
      </nav>
      <DirectoryGroups/>
    </div>
    <Footer/>
  </main>;
}
