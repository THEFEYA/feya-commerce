import {publicProductPath} from '@/lib/productPublicPath';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {connection} from 'next/server';
import {cache, Suspense, type CSSProperties} from 'react';
import {ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {HomeCostumePiecesSection} from '@/components/home-editorial/HomeCostumePiecesSection';
import {SalePrice} from '@/components/SalePrice';
import {DIRECTORY_SECTIONS, HOME_COSTUME_PIECES, type DirectoryCollection} from '@/config/collectionDirectoryEdits';
import {readDiscoveryHubCatalog} from '@/lib/discoveryHubServer';
import {mainCompareAtPrice, mainRegularPrice, productSlug, productTitle} from '@/lib/storefront';
import type {StorefrontProduct} from '@/lib/types';
import styles from './CollectionsDirectory.module.css';
import homeHeading from './home-editorial/HomeSectionHeading.module.css';

function ProductExample({product, onHome}: {product: StorefrontProduct; onHome: boolean}) {
  const title = productTitle(product);
  const slug = productSlug(product);
  const price = mainRegularPrice(product);
  const previous = mainCompareAtPrice(product);

  return <Link href={publicProductPath(slug)} prefetch={false} className={styles.sample} data-directory-product={product.canonical_product_id}>
    <span className={styles.samplePhoto}>
      <Image src={product.primary_image_url!} alt={product.primary_image_alt || title} fill
        sizes={onHome ? "(max-width: 650px) 46vw, (max-width: 1159px) 19vw, 13vw" : "(max-width: 599px) 68px, (max-width: 1159px) 19vw, 11vw"}/>
    </span>
    <span className={styles.caption}>
      <span className={styles.productName} title={title}>{title}</span>
      {price != null && <span className={styles.price}><SalePrice previous={product.previous_card_price_amount} regular={previous != null && previous > price ? previous : price}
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

type ProductIndex = ReadonlyMap<string, StorefrontProduct>;

async function ProductExamples({collection, wide, homeProducts}: {collection: DirectoryCollection; wide: boolean; homeProducts?: ProductIndex}) {
  const productIndex = homeProducts ?? await readProductIndex();
  const products = collection.productIds.flatMap(id => productIndex.get(id) || []).slice(0, wide ? 4 : 2);
  if (!products.length) return null;
  return <div className={styles.samples} style={{'--sample-count':products.length} as CSSProperties}
    role="group" aria-label={`Pieces from ${collection.label}`}>
    {products.map(product => <ProductExample key={product.canonical_product_id} product={product} onHome={!!homeProducts}/>)}
  </div>;
}

function CollectionPanel({collection, wide, first, homeProducts}: {
  collection: DirectoryCollection;
  wide: boolean;
  first: boolean;
  homeProducts?: ProductIndex;
}) {
  const {slug, label, href, hero, alt, position, description, looks} = collection;

  return <article className={`${styles.panel} ${wide ? styles.wide : ''}`} data-directory-collection={slug} aria-labelledby={`edit-${slug}`}>
    <div className={styles.story}>
      <Link href={href} prefetch={false} aria-hidden="true" tabIndex={-1} className={styles.portrait}>
        <Image src={hero} alt={alt} fill loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined}
          sizes="(max-width: 599px) max(270px, 52vw), (max-width: 1159px) max(360px, 32vw), max(390px, 23vw)"
          style={{objectPosition:position}}/>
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
      <ProductExamples collection={collection} wide={wide} homeProducts={homeProducts}/>
    </Suspense>
  </article>;
}

function DirectoryGroup({section, first = false, homeProducts}: {
  section: typeof DIRECTORY_SECTIONS[number];
  first?: boolean;
  homeProducts?: ProductIndex;
}) {
  const id = homeProducts ? 'costume-pieces' : section.id;
  const Section = homeProducts ? HomeCostumePiecesSection : 'section';
  return <Section id={id} aria-labelledby={`section-${id}`}
    className={homeProducts ? `${styles.directory} ${styles.section} ${styles.homePieces}` : styles.section}>
    <div className="container-feya">
      <h2 id={`section-${id}`} className={homeProducts ? homeHeading.heading : styles.sectionTitle}>{section.label}</h2>
      <div className={styles.grid}>{section.collections.map((collection, i) =>
        <CollectionPanel key={collection.slug} collection={collection} wide={section.feature === collection.slug} first={first && i === 0} homeProducts={homeProducts}/>
      )}</div>
    </div>
  </Section>;
}

function DirectoryGroups() {
  return DIRECTORY_SECTIONS.map((section, i) => <DirectoryGroup key={section.id} section={section} first={i === 0}/>);
}

export function HomeCostumePieces({productIndex}: {productIndex: ProductIndex}) {
  return <DirectoryGroup section={HOME_COSTUME_PIECES} homeProducts={productIndex}/>;
}

const ribbonPortraits = [
  {src: '/editorial/collections-directory/festival-sun-crown.webp', position: '50% 4%'},
  {src: '/editorial/collections-directory/gold-braid-stage.webp', position: '50% 0%'},
  {src: '/editorial/collections-directory/pink-braids-rave.webp', position: '50% 0%'},
];

function CollectionIntro() {
  return <>
    <header className={styles.intro}>
      <div className={styles.ribbon} aria-hidden="true">
        {ribbonPortraits.map(portrait => <span className={styles.ribbonPhoto} key={portrait.src}>
          <Image src={portrait.src} alt="" fill loading="eager"
            sizes="(max-width: 599px) 36vw, max(240px, 24vw)" style={{objectPosition:portrait.position}}/>
        </span>)}
      </div>
      <div className={`container-feya ${styles.introInner}`}>
        <div className={styles.introText}>
          <h1>All Collections</h1>
          <p>Choose a look for your event, or start with a single piece.</p>
        </div>
      </div>
    </header>
    <div className="container-feya">
      <div className={styles.directoryNav}>
        <nav className={styles.index} aria-label="Collection families">
          {DIRECTORY_SECTIONS.map(section => (
            <a key={section.id} href={`#${section.id}`}>
              {section.label}<ArrowDownRight size={14} strokeWidth={1.6} aria-hidden="true"/>
            </a>
          ))}
        </nav>
        <Link href="/shop" prefetch={false} className={styles.shopAll} aria-label="Shop all pieces">
          <span>Shop all<span className={styles.shopAllSuffix}> pieces</span></span><ArrowRight size={15} aria-hidden="true"/>
        </Link>
      </div>
    </div>
  </>;
}

const questionColumns = [
  [
    {question: 'Which collection fits my event?', answer: <>Start with <a href="#festivals">Festivals &amp; Rave</a> for a dance weekend, <a href="#stage">Stage &amp; Carnival</a> for a show or parade, or <a href="#fantasy">Fantasy &amp; Sci-Fi</a> for cosplay. Looking for a single finishing touch? Head to <a href="#pieces">Costume Pieces</a>.</>},
    {question: 'Which pieces work for dancing?', answer: <>Start with <Link href="/collections/go-go-dancer-outfits" prefetch={false}>Go-Go Dancer Outfits</Link>. If your choreography includes overhead arm movements, look closely at the shoulders. For turns and floorwork, compare skirt lengths and any trailing details.</>},
    {question: 'Where can we find matching outfits?', answer: <>Open <Link href="/collections/matching-couple-outfits" prefetch={false}>Matching Couple Festival Outfits</Link>. You’ll find coordinated looks for two, including gold and silver pieces with different silhouettes.</>},
    {question: 'Can I see every piece in one color?', answer: <>Choose a color to narrow the collection you’re browsing. To find, for example, a silver skirt, top and headpiece across the whole store, open <Link href="/shop?color=Silver" prefetch={false}>Shop all with Silver selected</Link>.</>},
  ],
  [
    {question: 'What’s included in the look?', answer: <>Check the pieces listed for the option you select. A mask or headpiece worn in the photo may be sold separately.</>},
    {question: 'How do I choose my size?', answer: <>Start with the size options on the piece you like. Our <Link href="/size-guide" prefetch={false}>size guide</Link> shows where to measure. If you’re between sizes, send the <Link href="/contact" prefetch={false}>studio</Link> your measurements and the product link so we can help with that design.</>},
    {question: 'What is the armor made of?', answer: <>Depending on the design, we use mirror acrylic or metallic vegan leather. The product description tells you which materials give your chosen piece its shape and finish.</>},
    {question: 'Can my outfit arrive before my show?', answer: <>Making a piece typically takes 3–5 business days, plus <Link href="/shipping" prefetch={false}>shipping</Link>. Send us the product link, your destination and your show date <Link href="/contact" prefetch={false}>before ordering</Link> so we can check the timing for you.</>},
  ],
];

function CollectionQuestions() {
  return <section id="questions" aria-labelledby="collections-questions-title" className={styles.questions}>
    <div className="container-feya">
      <h2 id="collections-questions-title">Questions about the collections</h2>
      <div className={styles.questionGrid}>
        {questionColumns.map(column => <div key={column[0].question} className={styles.questionColumn}>
          {column.map(({question, answer}, index) => <details className={styles.question} key={question} open={index === 0}>
            <summary>{question}<span aria-hidden="true" className={styles.indicator}/></summary>
            <p>{answer}</p>
          </details>)}
        </div>)}
      </div>
    </div>
  </section>;
}

export function CollectionsDirectoryV13() {
  return <main className={`visual-commerce-shell relative min-h-screen ${styles.directory}`}>
    <Suspense fallback={null}><Header/></Suspense>
    <div className={styles.content}>
      <CollectionIntro/>
      <DirectoryGroups/>
      <CollectionQuestions/>
    </div>
    <Footer/>
  </main>;
}
