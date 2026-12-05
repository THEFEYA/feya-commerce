import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {EditorialPicture} from '@/components/EditorialPicture';
import {CollectionArc} from '@/components/home-couture/CollectionArc';
import {HOME_COLLECTIONS, HOME_COLLECTION_START} from '@/components/home-couture/collections';
import {MaterialGuide} from './MaterialGuide';
import styles from './studio.module.css';

const art = '/editorial/about/';
const chart = art + 'feya-size-guide-approved-v1.png';
const makers = [
  {name: 'Nadezhda', role: 'Costume designer', x: 275, y: 331, bend: 201, label: 142},
  {name: 'Evgeny', role: 'Pattern cutter', x: 512, y: 326, bend: 510, label: 500},
  {name: 'Svetlana', role: 'Junior atelier assistant', x: 746, y: 330, bend: 803, label: 858},
];
const leathers = [
  {name: 'Mirror gold', image: 'mirror-gold.webp', alt: 'Gold mirror face curling back to reveal the grained gold underside.'},
  {name: 'Mirror silver', image: 'mirror-silver.webp', alt: 'Silver mirror face and the soft, grained silver underside at the cut edge.'},
];
const questions = [
  {question: 'Can you coordinate looks for a dance cast?', answer: 'Tell us how many performers are in your company or dance school, what each role needs and how the cast moves. We can suggest pieces that read as one ensemble while giving a soloist a distinct silhouette.', measurements: true},
  {question: 'Can you work from a shoot or event brief?', answer: 'Stylists and event organisers can send a moodboard, colour palette and shoot or show date. We’ll suggest silhouettes and finishes that suit the lighting and theme, and discuss which details can be adapted.'},
  {question: 'How do wholesale and partnership orders work?', answer: 'We discuss pricing and terms for each project. Send your preferred designs, quantities, budget, destination and deadline. Our atelier will confirm what we can make, the price and the timing.'},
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
              <Link href="/shop" className={styles.action}>Explore catalog <ArrowUpRight aria-hidden="true" size={14}/></Link>
              <Link href="/collections" className={styles.action}>Explore collections <ArrowUpRight aria-hidden="true" size={14}/></Link>
            </div>
          </div>
          <div className={styles.heroArt}>
            <EditorialPicture src={art + 'about-stage-trio-v2.webp'} width={1536} height={1024} preload mobileMaxWidth={767} mobileSizes="(max-width: 640px) 100vw, 55vw"
              alt="Three TheFEYA stage looks in gold, black mirror and silver, including the faceted bunny mask."/>
          </div>
        </div>
      </section>

      <div className={`${styles.wrap} ${styles.sections}`}>
        <section id="our-story" className={styles.story} aria-labelledby="story-heading">
          <div className={styles.storyTitle}>
            <h2 id="story-heading">Our story</h2>
            <Image src={art + 'feya-story-emblem.webp'} width={614} height={517} unoptimized alt="TheFEYA’s gold butterfly emblem"/>
          </div>
          <p>We made our first costumes in Ukraine for festival nights with friends. We wanted shapes we could spot across a crowded dance floor and pieces we could move in until the last track. When we couldn’t find what we pictured, we drew our own patterns and made the outfits ourselves.</p>
          <p>Today our team still starts with a sketch. At the cutting table it becomes a paper pattern, then a piece we finish by hand and turn under the studio lights. Whether you’re dressing for a first solo or a night in the crowd, we want the costume to say something about you.</p>
        </section>

        <section className={`${styles.darkroom} ${styles.seam}`} aria-labelledby="shoot-heading">
          <div className={`${styles.frame} ${styles.shoot}`}>
            <Image src={art + 'cyclorama.webp'} fill sizes="(max-width: 640px) 100vw, (max-width: 1480px) 51vw, 740px" preload fetchPriority="high"
              alt="A photographer takes a picture of a blonde model in the gold costume on the atelier’s white cyclorama."/>
          </div>
          <div className={styles.shootStory}>
            <p className={styles.kicker}>Inside the FEYA studio</p>
            <h2 id="shoot-heading">When the lights come on</h2>
            <p className={styles.shootIntro}>Our white cyclorama is a few steps from the workbench. We photograph a finished piece on a model or dress form to see how its silhouette and reflections change in the light.</p>
            <div className={`${styles.frame} ${styles.rail}`}>
              <Image src={art + 'showroom.webp'} fill sizes="(max-width: 640px) 100vw, (max-width: 1480px) 42vw, 608px"
                alt="Showroom rails holding finished TheFEYA costumes in gold, silver, black, white and red."/>
            </div>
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
                {makers.map(({name, x, y, bend, label}) => <g key={name}>
                  <path d={`M${x} ${y} Q${bend} 367 ${label} 378`}/>
                  <circle cx={x} cy={y} r="3"/>
                </g>)}
              </svg>
              <figcaption className={styles.teamLabels}>{makers.map(person =>
                <span key={person.name} className={styles.nameplate} style={{left: `${person.label / 10}%`}}>
                  <b>{person.name}</b><span>{person.role}</span>
                </span>
              )}</figcaption>
            </figure>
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

        <section id="who-we-design-for" className={`${styles.audience} ${styles.seam}`} aria-labelledby="audience-heading">
          <h2 id="audience-heading">Who we design for</h2>
          <div className={styles.collectionStage}>
            <CollectionArc items={HOME_COLLECTIONS} startId={HOME_COLLECTION_START}/>
          </div>
        </section>

        <section id="faq" className={`${styles.faq} ${styles.seam}`} aria-labelledby="faq-heading">
          <div className={styles.faqTitle}>
            <h2 id="faq-heading">Atelier FAQ</h2>
            <Link href="/contact" className={styles.inlineLink}>Discuss a project <ArrowUpRight aria-hidden="true" size={14}/></Link>
          </div>
          <div className={styles.notes}>
            {questions.map(({question, answer, measurements}) => <details key={question}>
              <summary>{question}</summary><p>{answer}</p>
              {measurements && <a href={chart} target="_blank" rel="noopener" className={styles.inlineLink}>
                Cast measurement guide <ArrowUpRight aria-hidden="true" size={14}/>
              </a>}
            </details>)}
          </div>
        </section>
        <details className={styles.studioCredit}>
          <summary>Image credits</summary>
          <p>The studio scenes and team portrait are illustrations. The names on the portrait illustrate the three atelier roles.</p>
        </details>
      </div>
    </main>
    <Footer/>
  </>;
}
