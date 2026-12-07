import Image from 'next/image';
import { Check } from 'lucide-react';
import { HomeCostumePieces } from '@/components/CollectionsDirectoryV13';
import { HOME_EDITORIAL_LINKS, HOME_MEN_PERSONAS, HOME_MEN_STYLES, type buildHomeEditorialCatalog } from '@/lib/homeEditorialCatalog';
import { CollectionButton, EditorialPiece } from './EditorialPieces';
import { OccasionSelector } from './OccasionSelector';
import s from './homeEditorial.module.css';
import homeHeading from './HomeSectionHeading.module.css';

const art = '/assets/home-editorial/';

function Checks({ items }: { items: string[] }) {
  return <ul className={s.checks}>{items.map(item => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>;
}

function FeatureTiles() {
  return (
    <div className={s.featureRow} data-home-block="features">
      <article className={s.couples}>
        <Image src={`${art}couples-playa-05.webp`} alt="A couple looking at each other in matching silver festival outfits in the desert" fill sizes="(max-width: 650px) 680px, (max-width: 1050px) 96vw, 48vw" />
        <div className={s.coupleCopy}>
          <h3>Couples Outfits</h3>
          <p>Matching festival looks for two.</p>
          <Checks items={['Raves, EDC & Burning Man', 'Desert warrior & goddess looks']} />
          <CollectionButton href={HOME_EDITORIAL_LINKS.couples}>Shop matching looks</CollectionButton>
        </div>
      </article>
      <div className={s.accessories}>
        {[
          { name: 'Masks', image: 'mirror-bunny.webp', alt: 'Blonde model in a faceted silver mirror bunny mask', items: ['Animal masquerade masks', 'Bunny masquerade masks', 'Cat masquerade masks', 'Futuristic masks'], cta: 'Shop masks', href: HOME_EDITORIAL_LINKS.masks },
          { name: 'Headpieces', image: 'gold-dragon.webp', alt: 'Gold dragon headpiece in profile with a long braided ponytail', items: ['Crown headpieces', 'Horned headpieces', 'Halo headpieces', 'Headdresses'], cta: 'Shop headpieces', href: HOME_EDITORIAL_LINKS.headpieces },
        ].map(category => (
          <article className={s.accessory} key={category.name}>
            <div className={s.accessoryPhoto}>
              <Image src={art + category.image} alt={category.alt} fill sizes="(max-width: 650px) 45vw, (max-width: 1050px) 25vw, 13vw" />
            </div>
            <div className={s.accessoryCopy}>
              <span className={s.kicker}>Costume</span>
              <h3>{category.name}</h3>
              <Checks items={category.items} />
              <CollectionButton href={category.href}>{category.cta}</CollectionButton>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function HomeEditorial({ catalog }: { catalog: ReturnType<typeof buildHomeEditorialCatalog> }) {
  return <>
    <div className={s.editorial}>
      <section aria-labelledby="home-occasions-heading">
        <h2 className={homeHeading.heading} id="home-occasions-heading">Events &amp; Performance</h2>
        <OccasionSelector events={catalog.events} />
      </section>
      <div className={s.divider} aria-hidden="true" />
      <FeatureTiles />
      <section aria-labelledby="home-armor-heading" className={s.mens} data-home-block="mens-armor">
        <h2 className={homeHeading.heading} id="home-armor-heading">Men’s Futuristic Armor</h2>
        <div className={s.armorBand}>
          <div className={s.armorStory}>
            <div className={s.armorHero}>
              <Image src={art + 'silver-armor.webp'} alt="Silver futuristic costume with sculpted shoulders, a mirror waist piece and bracers on a male model" fill sizes="(max-width: 650px) 52vw, (max-width: 1050px) 46vw, 25vw" />
            </div>
            <div className={s.armorCopy}>
              <h3>Wasteland warriors</h3>
              <p>Sculpted armor and bracers for desert festivals and late-night sets.</p>
              <div className={s.taxonomy}>
                <div><h4>Styles</h4><Checks items={HOME_MEN_STYLES} /></div>
                <div><h4>Personas</h4><Checks items={HOME_MEN_PERSONAS} /></div>
              </div>
              <CollectionButton href={HOME_EDITORIAL_LINKS.men}>Shop men’s armor</CollectionButton>
            </div>
          </div>
          {catalog.men.length > 0 && <div className={s.armorPieces} aria-label="Men’s armor selections">
            {catalog.men.map(piece => <EditorialPiece key={piece.id} piece={piece} angled />)}
          </div>}
        </div>
      </section>
    </div>
    <HomeCostumePieces productIndex={catalog.productIndex} />
  </>;
}
