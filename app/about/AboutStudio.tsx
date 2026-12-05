import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {MaterialGuide} from './MaterialGuide';
import styles from './studio.module.css';

const art = '/editorial/about/';
const chart = art + 'feya-size-guide-approved-v1.png';
const collectionArt = '/editorial/home-couture/';
const makers = [
  {name: 'Nadezhda', role: 'Costume designer', portrait: 'nadezhda.webp'},
  {name: 'Evgeny', role: 'Pattern cutter', portrait: 'evgeny.webp'},
  {name: 'Svetlana', role: 'Junior atelier assistant', portrait: 'svetlana.webp'},
];
const finishes = [
  {name: 'Mirror gold', image: 'mirror-gold.webp', detail: 'Smooth face, soft grained reverse.'},
  {name: 'Mirror silver', image: 'mirror-silver.webp', detail: 'The same bonded construction.'},
  {name: 'Mirror acrylic', image: 'mirror-acrylic.webp', detail: 'Rigid, sculpted costume forms.'},
];
const audiences = [
  {name: 'Performers', href: '/collections/performance-costumes', image: 'stage-fashion-card-cutout-v2.webp', tone: '#736665'},
  {name: 'Drag artists', href: '/shop?performance=Drag%20Queen', image: 'drag-queen-card-cutout-v1.webp', tone: '#7f3b61'},
  {name: 'Dancers', href: '/collections/go-go-dancer-outfits', image: 'go-go-dancer-card-cutout-v1.webp', tone: '#886a40'},
  {name: 'Stylists', href: '/contact', image: 'futuristic-card-cutout-v1.webp', tone: '#546979'},
  {name: 'Festival looks', href: '/collections/festival-outfits', image: 'festival-card-cutout-v2.webp', tone: '#775832'},
  {name: 'Cosplay & fantasy', href: '/collections/cosplay-costumes', image: 'cosplay-owner-cutout-v1.webp', tone: '#836844'},
];

export default function AboutStudio() {
  return <>
    <Header coutureLogo/>
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="about-title">
        <svg className={styles.arc} viewBox="0 0 1440 450" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="about-studio-light" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#b48b52" stopOpacity="0"/><stop offset=".48" stopColor="#d9ad6a" stopOpacity=".35"/>
            <stop offset="1" stopColor="#d9b477" stopOpacity=".03"/>
          </linearGradient></defs>
          <path d="M490 465 C700 200 1120 325 1455 0" fill="none" stroke="url(#about-studio-light)" strokeWidth="2"/>
        </svg>
        <div className={`${styles.wrap} ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>The art of transformation</p>
            <h1 id="about-title">About TheFEYA</h1>
            <p className={styles.tagline}>Wear your imagination.</p>
            <p className={styles.lead}>We’re an independent design studio in Ukraine. We make sculptural costumes by hand for the stage, festivals, drag, cosplay and editorial shoots.</p>
            <div className={styles.actions}>
              <Link href="/collections" className={styles.action}>Explore collections <ArrowUpRight aria-hidden="true" size={14}/></Link>
              <a href={chart} className={styles.action} target="_blank" rel="noopener">Measurements &amp; fit <ArrowUpRight aria-hidden="true" size={14}/></a>
            </div>
          </div>
          <div className={styles.heroArt}>
            <Image src={art + 'about-three-models-approved-v1.png'} width={646} height={346} preload sizes="(max-width: 640px) 100vw, 55vw"
              alt="Three TheFEYA stage looks in gold, black mirror and silver, including the faceted bunny mask."/>
          </div>
        </div>
      </section>

      <div className={`${styles.wrap} ${styles.sections}`}>
        <section className={styles.darkroom} aria-labelledby="shoot-heading">
          <figure>
            <div className={`${styles.frame} ${styles.shoot}`}>
              <Image src={art + 'cyclorama.webp'} fill sizes="(max-width: 640px) 100vw, 62vw" preload fetchPriority="high"
                alt="A photographer takes a picture of a blonde model in the gold costume on the atelier’s white cyclorama."/>
            </div>
            <figcaption className={styles.frameCaption}><b>The studio cyclorama</b><span>Gold mirror stage look</span></figcaption>
          </figure>
          <div className={styles.shootStory}>
            <p className={styles.kicker}>Inside the FEYA studio</p>
            <h2 id="shoot-heading">When the lights come on</h2>
            <p className={styles.shootIntro}>The white cyclorama is a few steps from our workbench. We can photograph a finished costume on a model or a dress form, then look at how its silhouette and reflections change with the light.</p>
            <div className={`${styles.frame} ${styles.rail}`}>
              <Image src={art + 'showroom.webp'} fill sizes="(max-width: 640px) 100vw, 30vw"
                alt="Showroom rails holding finished TheFEYA costumes in gold, silver, black, white and red."/>
            </div>
            <h3>Try it in the showroom</h3>
            <p className={styles.fittingCopy}>Compare finished pieces and try on the design you have in mind.</p>
            <Link href="/contact" className={styles.inlineLink}>Ask about a fitting <ArrowUpRight aria-hidden="true" size={14}/></Link>
          </div>
        </section>

        <section className={`${styles.teamMaterials} ${styles.seam}`} aria-label="Team and materials">
          <article>
            <p className={styles.kicker}>Handmade in Ukraine</p>
            <h2>Inside the FEYA Atelier</h2>
            <div className={`${styles.frame} ${styles.teamPhoto}`}>
              <Image src={art + 'atelier-team.webp'} fill sizes="(max-width: 640px) 100vw, 50vw"
                alt="Illustration of the three makers at the black cutting table with the blue hand press and rolls of mirror-finish material."/>
            </div>
            <ul className={styles.people}>{makers.map(person => <li key={person.name}>
              <Image src={art + person.portrait} width={37} height={37} alt=""/>
              <div><span className={styles.personName}>{person.name}</span><span className={styles.role}>{person.role}</span></div>
            </li>)}</ul>
            <p className={styles.credit}>Illustrative team portrait and example names.</p>
          </article>
          <article className={styles.materials}>
            <p className={styles.kicker}>Materials &amp; craftsmanship</p>
            <h2>Premium Materials,<br/>Real Impact</h2>
            <p className={styles.materialIntro}>We bond two layers of mirror vegan leather so the gold or silver holds a curve and feels soft against the body. For rigid, sculptural pieces, we shape mirror acrylic.</p>
            <ul className={styles.samples}>{finishes.map(sample => <li key={sample.name}>
              <Image src={art + sample.image} width={100} height={100} alt=""/>
              <strong>{sample.name}</strong><p>{sample.detail}</p>
            </li>)}</ul>
            <p className={styles.spec}>Approx. 2 mm on this sample · Wipe with a damp cloth.</p>
            <MaterialGuide/>
          </article>
        </section>

        <section className={styles.seam} aria-labelledby="audience-heading">
          <p className={styles.kicker}>For performance</p>
          <h2 id="audience-heading">Who we design for</h2>
          <div className={styles.audiences}>{audiences.map(item => <Link key={item.name} href={item.href} prefetch={false} className={styles.audienceCard}>
            <span className={styles.audienceArt} style={{background: `radial-gradient(ellipse at 50% 35%, ${item.tone}, #201c19 85%)`}}>
              <Image src={collectionArt + item.image} fill sizes="(max-width: 640px) 45vw, (max-width: 790px) 30vw, 15vw" alt=""/>
            </span>
            <strong>{item.name}</strong>
          </Link>)}</div>
        </section>

        <section className={`${styles.journal} ${styles.seam}`} aria-labelledby="notes-heading">
          <div><p className={styles.kicker}>The FEYA Journal</p><h2 id="notes-heading">Atelier notes</h2></div>
          <div className={styles.notes}>
            <details><summary>Caring for a mirror finish</summary>
              <p>Wipe mirror vegan leather gently with a damp cloth. Do not wash or soak it. For mixed-material costumes, follow the instructions for that design.</p>
              <Link href="/care" className={styles.inlineLink}>Care &amp; storage <ArrowUpRight aria-hidden="true" size={14}/></Link>
            </details>
            <details><summary>Finding your fit</summary>
              <p>Measure your bust, waist and hips with a soft tape. Ask us about strap placement or a fit adjustment for the design you have in mind.</p>
              <a href={chart} target="_blank" rel="noopener" className={styles.inlineLink}>Open the size chart <ArrowUpRight aria-hidden="true" size={14}/></a>
            </details>
          </div>
        </section>
        <p className={styles.studioCredit}>Studio scenes are illustrations. <Link href="/contact">Ask for available production photos</Link>.</p>
      </div>
    </main>
    <Footer/>
  </>;
}
