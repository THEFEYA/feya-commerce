export const instant = false;

import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowUpRight,Ruler,Scissors} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {MeasureFigure,type Measure} from './MeasureFigure';
import {WOMEN,MEN,SIZE_CHART_SOURCE,cmRange,inchRange,type ChartRow} from './sizeChart';
import s from './sizeGuide.module.css';

export async function generateMetadata():Promise<Metadata>{
  return{
    title:'Costume Measurements & Size Guide | TheFEYA',
    description:'Learn how to take chest, waist, hip and height measurements for TheFEYA costume sizing and made-to-order fit requests.',
    alternates:{canonical:'/size-guide'},
    robots:await releaseRobotsForPath('/size-guide'),
  };
}

const measures:readonly {kind:Measure;title:string;body:string}[]=[
  {kind:'bust',title:'Bust / Chest',body:'Measure around the fullest part of the bust or chest. Keep the tape level and comfortably close to your body.'},
  {kind:'waist',title:'Waist',body:'Measure around your natural waist, usually the narrowest part of your torso above the navel.'},
  {kind:'hips',title:'Hips',body:'Measure around the fullest part of both hips and the seat, keeping the tape level.'},
  {kind:'height',title:'Height',body:'Stand straight and measure from the floor to the top of your head, without shoes.'},
];
const dimensions=['chest','waist','hips'] as const;

function RangeValue({value}:{value:ChartRow['chest']}){
  return <><span className={s.cm}>{cmRange(value)}<span className={s.rangeUnit}> cm</span></span><span className={s.inches}>{inchRange(value)}<span className={s.rangeUnit}> in</span></span></>;
}
function SizeSymbol({female}:{female:boolean}){
  return <svg className={s.chartSymbol} viewBox="0 0 42 42" fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {female?<><circle cx="21" cy="14" r="10.5"/><path d="M21 25v14M14.5 32h13"/></>:<><circle cx="15.5" cy="26.5" r="10.5"/><path d="M23 19l15-15M27.5 4H38v10.5"/></>}
  </svg>;
}
function SizeChart({kind,rows}:{kind:'women'|'men';rows:readonly ChartRow[]}){
  const female=kind==='women';
  const heading=female?"Women's size chart":"Men's size chart";
  return <section id={kind+'-chart'} className={s.chartPanel} aria-labelledby={kind+'-chart-title'} data-size-chart={kind}>
    <div className={s.chartHeading}>
      <h2 id={kind+'-chart-title'}><SizeSymbol female={female}/>{heading}</h2>
      <span className={s.unit}><strong>cm</strong> · Centimeters <span aria-hidden="true">/</span> <strong>in</strong> · Inches</span>
    </div>
    <table className={s.desktopTable} aria-label={heading+' in centimeters and inches'}>
      <thead><tr><th scope="col">Measurement</th>{rows.map(row=><th key={row.size} scope="col">{row.size}</th>)}</tr></thead>
      <tbody>
        {dimensions.map(key=><tr key={key}><th scope="row">{key==='chest'?(female?'Bust':'Chest'):key==='waist'?'Waist':'Hips'}</th>
          {rows.map(row=><td key={row.size}><RangeValue value={row[key]}/></td>)}
        </tr>)}
        <tr className={s.region}><th scope="row">EU</th>{rows.map(row=><td key={row.size}>{row.eu}</td>)}</tr>
        {female&&<tr className={s.region}><th scope="row">UK</th>{rows.map(row=><td key={row.size}>{row.uk}</td>)}</tr>}
        <tr className={s.region}><th scope="row">US</th>{rows.map(row=><td key={row.size}>{row.us}</td>)}</tr>
      </tbody>
    </table>
    <table className={s.mobileTable} aria-label={heading+' in centimeters and inches'}>
      <thead><tr><th scope="col">Size</th><th scope="col">{female?'Bust':'Chest'}</th><th scope="col">Waist</th><th scope="col">Hips</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.size}>
        <th scope="row"><span className={s.sizeCode}>{row.size}</span><small>EU {row.eu} · US {row.us}{female&&<><br/>UK {row.uk}</>}</small></th>
        {dimensions.map(key=><td key={key}><RangeValue value={row[key]}/></td>)}
      </tr>)}</tbody>
    </table>
  </section>;
}

export default function SizeGuidePage(){
  return <main className={`visual-commerce-shell relative min-h-screen ${s.page}`} data-testid="size-guide-page">
    <Header/>
    <div className={s.content}>
      <section className={s.hero} aria-labelledby="size-guide-title">
        <div className={s.heroRibbon} aria-hidden="true">
          <Image src="/editorial/size-guide/hero-v3.webp" alt="" fill unoptimized priority sizes="100vw"/>
        </div>
        <div className={`container-feya ${s.heroContent}`}>
          <div className={s.heroCopy}>
          <div className={s.kicker}>Fit · Measurements · Made to order</div>
          <h1 id="size-guide-title">Size Guide</h1>
          <p>Use a soft tape measure and take your actual body measurements. Please do not add extra ease.</p>
          <nav className={s.jumpLinks} aria-label="Size chart shortcuts">
            <a href="#women-chart">Women’s chart <span aria-hidden="true">↓</span></a>
            <a href="#men-chart">Men’s chart <span aria-hidden="true">↓</span></a>
          </nav>
          </div>
        </div>
      </section>
      <div className={`container-feya ${s.sections}`}>
        <section aria-labelledby="how-to-measure">
          <h2 id="how-to-measure" className={s.heading}>How to measure</h2>
          <div className={s.measureGrid}>
            {measures.map(({kind,title,body})=><article key={kind} className={s.measureCard} data-measurement={kind}>
              <div className={s.figure}><MeasureFigure kind={kind}/></div>
              <div className={s.measureCopy}><h3>{title}</h3><p>{body}</p></div>
            </article>)}
          </div>
        </section>

        <div className={s.chartStack} data-testid="size-chart-tables">
          <SizeChart kind="women" rows={WOMEN}/>
          <SizeChart kind="men" rows={MEN}/>
          <p className={s.chartNote}>Height is measured separately; it is not assigned to a standard size. Available sizes depend on the design. <a href={SIZE_CHART_SOURCE} target="_blank" rel="noopener noreferrer">View reference chart <ArrowUpRight size={12} aria-hidden="true"/></a></p>
        </div>

        <section className={s.notes} aria-label="Fit and custom measurements">
          <article className={s.note}><Ruler size={36} strokeWidth={1.5} aria-hidden="true"/><div><h2>Fit notes</h2><p>Use the size options and chart on the product page first. Adjustability varies by design; check the description and selected configuration.</p></div></article>
          <article className={s.note}><Scissors size={36} strokeWidth={1.5} aria-hidden="true"/><div><h2>Custom measurements</h2><p>For a non-standard fit, send your measurements before ordering so we can confirm the options for that piece. Personalized work may follow different <Link href="/returns">return rules</Link>.</p><Link className={s.contactLink} href="/contact">Contact the studio <ArrowUpRight size={13} aria-hidden="true"/></Link></div></article>
        </section>
      </div>
    </div>
    <Footer/>
  </main>;
}
