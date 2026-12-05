import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {CollectionArc} from '@/components/home-couture/CollectionArc';
import {HOME_COLLECTIONS, HOME_COLLECTION_START} from '@/components/home-couture/collections';
import {MaterialGuide} from './MaterialGuide';
import styles from './studio.module.css';

const art = '/editorial/about/';
const chart = art + 'feya-size-guide-approved-v1.png';
const makers = [
  {name: 'Nadezhda', role: 'Costume designer', x: 282, y: 382, elbow: 226, label: 166},
  {name: 'Evgeny', role: 'Pattern cutter', x: 500, y: 372, elbow: 500, label: 500},
  {name: 'Svetlana', role: 'Junior atelier assistant', x: 748, y: 379, elbow: 809, label: 834},
];
const leathers = [
  {name: 'Mirror gold', image: 'mirror-gold.webp', alt: 'Gold mirror face curling back to reveal the grained gold underside.'},
  {name: 'Mirror silver', image: 'mirror-silver.webp', alt: 'Silver mirror face and the soft, grained silver underside at the cut edge.'},
];
const questions = [
  {question: 'What comes with the look in a photo?', answer: 'Some looks are offered as a full set and others as individual pieces. The product description and the option you select list what comes with your order.'},
  {question: 'How do I choose my size?', answer: 'Measure your bust, waist and hips with a soft tape and compare them with our size chart. If you fall between sizes, send us your measurements and the design you’re considering. We can check its fit and which straps adjust.', href: chart, link: 'Open the size chart'},
  {question: 'Can you make a costume in time for my show?', answer: 'Send us the design, your event date and the delivery destination before you order. We’ll check the time needed in the atelier and the shipping options for that date.', href: '/shipping', link: 'Production & shipping times'},
  {question: 'Can I see a finished piece or arrange a fitting?', answer: 'Send us the design and colour you have in mind. We can share available photos of the finished piece or check which sizes will be in the showroom for a fitting.', href: '/contact', link: 'Contact the atelier'},
  {question: 'Which mirror finish will move with me?', answer: 'For a piece that bends with the body, look for mirror vegan leather. Our bonded layers hold a curve while staying flexible. Mirror acrylic holds a rigid, sculpted shape. Each product page lists the materials used.'},
  {question: 'How should I clean the costume after a show?', answer: 'Gently wipe mirror vegan leather with a soft, damp cloth and let it air-dry. Keep bonded pieces out of the wash. For a costume with several finishes, follow the care instructions for that design.', href: '/care', link: 'Care & storage'},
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
              <Image src={art + 'cyclorama.webp'} fill sizes="(max-width: 640px) 82vw, (max-width: 1480px) 50vw, 726px" preload fetchPriority="high"
                alt="A photographer takes a picture of a blonde model in the gold costume on the atelier’s white cyclorama."/>
            </div>
            <figcaption className={styles.frameCaption}><b>The studio cyclorama</b><span>Gold mirror stage look</span></figcaption>
          </figure>
          <div className={styles.shootStory}>
            <p className={styles.kicker}>Inside the FEYA studio</p>
            <h2 id="shoot-heading">When the lights come on</h2>
            <p className={styles.shootIntro}>Our white cyclorama is a few steps from the workbench. We photograph a finished piece on a model or dress form to see how its silhouette and reflections change in the light.</p>
            <div className={`${styles.frame} ${styles.rail}`}>
              <Image src={art + 'showroom.webp'} fill sizes="(max-width: 640px) 100vw, (max-width: 1480px) 42vw, 608px"
                alt="Showroom rails holding finished TheFEYA costumes in gold, silver, black, white and red."/>
            </div>
            <h3>Try it in the showroom</h3>
            <p className={styles.fittingCopy}>Compare finished pieces and try on the design you have in mind.</p>
            <Link href="/contact" className={styles.inlineLink}>Ask about a fitting <ArrowUpRight aria-hidden="true" size={14}/></Link>
          </div>
        </section>

        <section id="atelier" className={`${styles.teamMaterials} ${styles.seam}`} aria-label="Team and materials">
          <article>
            <p className={styles.kicker}>Handmade in Ukraine</p>
            <h2>Inside the FEYA Atelier</h2>
            <figure className={`${styles.frame} ${styles.teamPhoto}`}>
              <Image src={art + 'atelier-team.webp'} fill sizes="(max-width: 960px) 100vw, (max-width: 1480px) 61vw, 876px"
                alt="Illustration of the three makers at the black cutting table with the blue hand press and rolls of mirror-finish material."/>
              <svg className={styles.leaders} viewBox="0 0 1000 667" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                {makers.map(({name, x, y, elbow, label}) => <g key={name}>
                  <polyline points={`${x},${y} ${elbow},448 ${label},448 ${label},512`}/>
                  <circle cx={x} cy={y} r="5"/>
                </g>)}
              </svg>
              <figcaption className={styles.teamLabels}>{makers.map(person =>
                <span key={person.name} className={styles.nameplate} style={{left: `${person.label / 10}%`}}>
                  <b>{person.name}</b><span>{person.role}</span>
                </span>
              )}</figcaption>
            </figure>
            <p className={styles.credit}>Illustrative team portrait and example names.</p>
          </article>
          <article className={styles.materials}>
            <p className={styles.kicker}>Materials &amp; craftsmanship</p>
            <h2>Premium Materials,<br/>Real Impact</h2>
            <p className={styles.materialIntro}>We heat-press a mirror face to a soft, grained backing. The two layers of vegan leather hold a curve and flex with the body.</p>
            <ul className={styles.samples}>{leathers.map(sample => <li key={sample.name}>
              <div className={styles.swatch}><Image src={art + sample.image} fill sizes="(max-width: 640px) 41vw, (max-width: 960px) 22vw, 185px" alt={sample.alt}/></div>
              <strong>{sample.name}</strong>
            </li>)}</ul>
            <p className={styles.spec}>Approx. 2 mm on the bonded sample.</p>
            <MaterialGuide/>
            <div className={styles.acrylic}>
              <div className={styles.swatch}><Image src={art + 'mirror-acrylic.webp'} fill sizes="80px" alt="Curved surface of a rigid gold mirror-acrylic bodice."/></div>
              <div><h3>Mirror acrylic</h3><p>We shape rigid panels into sculpted bodices and armour.</p></div>
            </div>
          </article>
        </section>

        <section id="our-story" className={`${styles.story} ${styles.seam}`} aria-labelledby="story-heading">
          <h2 id="story-heading">Our story</h2>
          <p>We made our first costumes for our own festival nights. We could picture the silhouettes we wanted on the dance floor, so we drew the patterns, cut the pieces and wore them ourselves.</p>
          <p>Those first designs grew into our atelier in Ukraine. Today we make original costumes together, with the same idea in mind. Whether you’re stepping onstage or into a crowd, what you wear should feel unmistakably yours.</p>
        </section>

        <section id="who-we-design-for" className={`${styles.audience} ${styles.seam}`} aria-labelledby="audience-heading">
          <p className={styles.kicker}>For performance</p>
          <h2 id="audience-heading">Who we design for</h2>
          <div className={styles.collectionStage}>
            <CollectionArc items={HOME_COLLECTIONS} startId={HOME_COLLECTION_START}/>
          </div>
        </section>

        <section id="faq" className={`${styles.faq} ${styles.seam}`} aria-labelledby="faq-heading">
          <h2 id="faq-heading">Frequently asked questions</h2>
          <div className={styles.notes}>
            {questions.map(({question, answer, href, link}) => <details key={question}>
              <summary>{question}</summary><p>{answer}</p>
              {href && <a href={href} target={href === chart ? '_blank' : undefined} rel={href === chart ? 'noopener' : undefined} className={styles.inlineLink}>
                {link} <ArrowUpRight aria-hidden="true" size={14}/>
              </a>}
            </details>)}
          </div>
        </section>
        <p className={styles.studioCredit}>Studio scenes are illustrations. <Link href="/contact">Ask for available production photos</Link>.</p>
      </div>
    </main>
    <Footer/>
  </>;
}
