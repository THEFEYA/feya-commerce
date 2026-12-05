export const instant = true;

import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight, Camera, ChevronDown, Crown, Layers, Mic, Package, Ruler, Scissors, Shirt, Sparkles, Tent} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {releaseRobotsForPath} from '@/lib/searchReleaseIndexationServer';
import {HOME_COLLECTIONS} from '@/components/home-couture/collections';

export async function generateMetadata():Promise<Metadata>{
  return{
    title:'About TheFEYA Atelier',
    description:'Learn how TheFEYA approaches handmade stage, festival and performance pieces, from sculptural design to made-to-order production.',
    alternates:{canonical:'/about'},
    robots:await releaseRobotsForPath('/about'),
  };
}

// Read-only reuse of the approved collection artwork. All image framing is
// local to About; no original image, collection or homepage is modified.
const art='/editorial/home-couture/';
const gold=art+'cosplay-owner-cutout-v1.webp';
const silver=art+'futuristic-card-cutout-v1.webp';
const leather=art+'cyberpunk-card-cutout-v1.webp';
const dance=art+'go-go-dancer-card-cutout-v1.webp';
const festival=art+'festival-card-cutout-v2.webp';
const audiences=[
  {id:'stage-fashion',title:'Performers',desc:'Statement looks for stage, concerts and DJ sets.',icon:Mic},
  {id:'drag-queen',title:'Drag artists',desc:'Expressive pieces for transformative looks.',icon:Crown},
  {id:'go-go-dancer',title:'Dancers',desc:'Sculptural costumes for dance and show concepts.',icon:Shirt},
  {id:'futuristic-outfits',title:'Stylists',desc:'Distinctive shapes for editorials, shoots and screen.',icon:Camera,href:'/collections'},
  {id:'festival-outfits',title:'Festival looks',desc:'Bold styling for festivals and themed events.',icon:Tent},
  {id:'cosplay-costumes',title:'Cosplay & fantasy',desc:'Character-led silhouettes and imaginative details.',icon:Sparkles},
] as const;
const notes=[
  {id:'sculpture',category:'Design',title:'The Art of Sculptural Costumes',image:gold,position:'58% 72%',size:'170% auto',intro:'A closer look at shape, reflection and visual presence.',body:'Start with a defining silhouette: angular shoulders, a sculpted corset or an expressive headpiece. Pair it with simpler layers so the costume remains the focus. Consider the lighting and camera angles for the event before choosing your finish.',href:'/collections/shoulder-armor',link:'Explore shoulder armor'},
  {id:'festival',category:'Style',title:'Festival Looks: Build Your Statement',image:festival,position:'50% 25%',size:'100% auto',intro:'Ideas for building a coordinated festival look.',body:'Choose the main piece first, then coordinate the color and finish of your accessories. Check the listing configuration to see which pieces are included. Plan around the date of your event, production time and shipping.',href:'/collections/festival-outfits',link:'Explore festival outfits'},
  {id:'materials',category:'Materials',title:'Mirror Acrylic & Vegan Leather',image:silver,position:'50% 59%',size:'165% auto',intro:'Two materials, different shapes and visual effects.',body:'Mirror acrylic creates structured reflective forms; vegan leather can be used for straps, panels and glossy surfaces. Metallic appearance does not mean a piece is made of metal. Check each listing for its material composition and care requirements.',href:'/care',link:'Care & storage'},
  {id:'fit',category:'Fit & sizing',title:'Finding Your Fit',image:dance,position:'51% 48%',size:'175% auto',intro:'What to measure before you place your order.',body:'Use a soft measuring tape to take chest, waist and hip measurements and compare them with the relevant product size guide. Adjustments depend on the specific design; contact the studio before ordering to discuss a non-standard request.',href:'/size-guide',link:'Measurements & sizing'},
];

function DetailPhoto({src,label,className='',position='50% 72%',size='160% auto'}:{src:string;label:string;className?:string;position?:string;size?:string}){
  return <div role="img" aria-label={label} className={'about-detail-photo '+className} style={{backgroundImage:'url("'+src+'")',backgroundPosition:position,backgroundSize:size}}/>;
}

function Action({href,children}:{href:string;children:React.ReactNode}){
  return <Link className="about-action" href={href}>{children}<ArrowUpRight aria-hidden="true" size={14}/></Link>;
}

export default function AboutPage(){
  return <main className="visual-commerce-shell relative min-h-screen">
    <Header coutureLogo/>
    <div className="about-feya">
      <section className="about-hero" aria-labelledby="about-title">
        <svg className="about-light" viewBox="0 0 1440 650" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="aboutArc" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#b48b52" stopOpacity="0"/><stop offset=".43" stopColor="#f3d9ac" stopOpacity=".85"/><stop offset=".72" stopColor="#b99662" stopOpacity=".38"/><stop offset="1" stopColor="#d9b477" stopOpacity=".08"/></linearGradient>
            <filter id="aboutBloom" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
          </defs>
          <path d="M470 610 C700 270 1260 430 1490 10" fill="none" stroke="#c28c4e" strokeWidth="19" strokeOpacity=".22" filter="url(#aboutBloom)"/>
          <path d="M470 610 C700 270 1260 430 1490 10" fill="none" stroke="url(#aboutArc)" strokeWidth="2"/>
        </svg>
        <div className="container-feya about-hero-inner">
          <div className="about-hero-copy">
            <p className="about-kicker">The Art of Transformation</p>
            <h1 id="about-title">About TheFEYA</h1>
            <p className="about-tagline">Wear your imagination.</p>
            <p className="about-lead">TheFEYA is an independent design studio creating handmade statement pieces for stage, festivals, drag, cosplay and editorial styling. We combine sculptural silhouettes, mirror acrylic and vegan leather to turn imaginative looks into reality.</p>
            <div className="about-actions"><Action href="/collections">Explore collections</Action><a className="about-action" href="/editorial/about/feya-size-guide-approved-v1.png" target="_blank" rel="noopener noreferrer" aria-label="Measurements and fit — open size chart image in a new tab">Measurements &amp; fit<ArrowUpRight aria-hidden="true" size={14}/></a></div>
          </div>
          <div className="about-hero-portrait">
            <Image src="/editorial/about/about-three-models-approved-v1.png" alt="Three TheFEYA costume looks: gold and black harness styling, a faceted mirror bunny mask and corset, and silver reflective stagewear" width={646} height={346} preload unoptimized/>
          </div>
        </div>
      </section>

      <div className="container-feya about-content">
        <section className="about-split" aria-labelledby="about-design">
          <DetailPhoto src={gold} label="Close-up of the gold corset's reflective panels and rivets" className="about-split-photo" position="60% 75%" size="195% auto"/>
          <div className="about-split-copy">
            <p className="about-kicker">Design language</p>
            <h2 id="about-design">Sculptural. Expressive. Performance-Driven.</h2>
            <p>For us, costume is a form of transformation. Our designs combine dramatic silhouettes, architectural lines and reflective surfaces to create distinctive looks for the stage, the festival and the camera.</p>
            <div className="about-icon-row">
              <span><Layers/>Sculptural<br/>silhouettes</span>
              <span><Sparkles/>Expressive<br/>finishes</span>
              <span><Shirt/>Performance &amp;<br/>editorial styling</span>
            </div>
          </div>
        </section>

        <section className="about-materials about-panel" aria-labelledby="about-materials">
          <div className="about-material-intro">
            <p className="about-kicker">Materials &amp; craftsmanship</p>
            <h2 id="about-materials">Premium Materials,<br/>Real Impact</h2>
            <p>We work with mirror acrylic, vegan leather and product-specific materials chosen for their visual effect and structure. Each product page identifies the actual materials and pieces you can order.</p>
          </div>
          <div className="about-samples">
            <article>
              <DetailPhoto src={gold} label="Gold mirror acrylic finish, enlarged costume detail" className="about-sample about-sample-gold" size="465% auto" position="61% 73%"/>
              <h3>Mirror acrylic</h3><p>Reflective, sculptural surfaces with a striking mirror effect.</p>
            </article>
            <article>
              <DetailPhoto src={leather} label="Black glossy corset surface, enlarged editorial detail" className="about-sample about-sample-black" size="520% auto" position="50% 48%"/>
              <h3>Vegan leather</h3><p>Glossy and structured finishes for panels, straps and accessories.</p>
            </article>
            <article>
              <DetailPhoto src={silver} label="Silver mirror finish, enlarged costume detail" className="about-sample about-sample-silver" size="445% auto" position="47% 60%"/>
              <h3>Metallic finishes</h3><p>Gold, silver and other reflective effects, depending on the design.</p>
            </article>
          </div>
        </section>

        <section className="about-split about-atelier" aria-labelledby="about-atelier">
          <DetailPhoto src={dance} label="Detail of layered gold armor elements, fastenings and coordinated costume construction" className="about-split-photo" position="50% 54%" size="160% auto"/>
          <div className="about-split-copy">
            <p className="about-kicker">Made to order</p>
            <h2 id="about-atelier">Inside the FEYA Atelier</h2>
            <p>Our pieces are handmade to order in our atelier in Ukraine, with attention to the details of each design. Standard production is typically 3–5 days before dispatch. Worldwide shipping and express options are available.</p>
            <div className="about-icon-row">
              <span><Scissors/>Handmade<br/>to order</span>
              <Link href="/shipping"><Package/>Worldwide<br/>shipping</Link>
              <Link href="/size-guide"><Ruler/>Fit guidance &amp;<br/>sizing help</Link>
            </div>
            <p className="about-help">Please confirm any non-standard adjustments with the studio before placing an order. Production begins promptly; the current store policy does not offer discretionary cancellation after ordering. See <Link href="/returns">returns &amp; exchanges</Link> or <Link href="/contact">contact the studio</Link>.</p>
          </div>
        </section>

        <section className="about-audience" aria-labelledby="about-audience">
          <p className="about-kicker">Who we create for</p>
          <h2 id="about-audience">For Creative Worlds and Bold Identities</h2>
          <p>Created for performers, artists, dancers, stylists and everyone who sees costume as part of creative expression.</p>
          <div className="about-audience-grid">
            {audiences.map(item=>{
              const tile=HOME_COLLECTIONS.find(collection=>collection.id===item.id);
              if(!tile)return null;
              const Icon=item.icon;
              const href='href' in item?item.href:tile.href;
              return <Link key={item.id} href={href} className="about-audience-card" style={{background:'radial-gradient(ellipse at 50% 22%, '+tile.tone+'66, #171411 76%)'}}>
                <div className="about-audience-image">
                  <Image src={tile.cutout} alt={tile.label+' — TheFEYA editorial styling'} fill sizes="(max-width: 580px) 46vw, (max-width: 1000px) 30vw, 15vw" unoptimized/>
                </div>
                <div className="about-audience-copy"><Icon size={16} aria-hidden="true"/><h3>{item.title}</h3><p>{item.desc}</p></div>
              </Link>;
            })}
          </div>
        </section>

        <section className="about-journal" aria-labelledby="about-journal">
          <div className="about-journal-heading">
            <div><p className="about-kicker">The FEYA Journal</p><h2 id="about-journal">Inspiration, Styling &amp; Atelier Notes</h2></div>
            <Action href="/collections">Explore collections</Action>
          </div>
          <div className="about-journal-grid">
            {notes.map(note=><article key={note.id} className="about-note">
              <DetailPhoto src={note.image} label={note.title+' — costume detail'} position={note.position} size={note.size} className="about-note-image"/>
              <p className="about-kicker">{note.category}</p>
              <details>
                <summary><h3>{note.title}</h3><ChevronDown size={16} aria-hidden="true"/></summary>
                <p>{note.body}</p><Link className="about-note-link" href={note.href}>{note.link} <ArrowUpRight size={13} aria-hidden="true"/></Link>
              </details>
              <p className="about-note-intro">{note.intro}</p>
            </article>)}
          </div>
        </section>
      </div>
    </div>
    <Footer/>
    <style>{ABOUT_CSS}</style>
  </main>;
}

const ABOUT_CSS=`
.about-feya{color:var(--bone);background:radial-gradient(ellipse at 80% 6%,#2b2118 0%,transparent 29%),radial-gradient(ellipse at 22% 72%,#1d1712 0%,transparent 30%),#0b0b0d;font-family:Manrope,system-ui,sans-serif;overflow:hidden}
.about-feya p{margin:0;color:var(--bone-dim);font-size:clamp(13px,1.04vw,16px);line-height:1.6}
.about-feya h1,.about-feya h2,.about-feya .about-note h3{font-family:Georgia,'Times New Roman',serif;color:#f7f3ec;font-weight:400;letter-spacing:-.04em;margin:0;line-height:1.07}
.about-feya h2{font-size:clamp(27px,3.05vw,47px);text-wrap:balance}
.about-feya h1{font-size:clamp(49px,6.1vw,89px);line-height:.98;letter-spacing:-.06em}
.about-feya .about-kicker{font-size:10px;font-weight:600;letter-spacing:.23em;text-transform:uppercase;color:#e5bc70;line-height:1.3;margin-bottom:12px}
.about-hero{position:relative;isolation:isolate;padding-top:100px;overflow:hidden;background:radial-gradient(ellipse at 73% 41%,#66472b69 0%,#2c20184d 37%,transparent 67%)}
.about-light{position:absolute;width:100%;height:100%;inset:0;pointer-events:none;z-index:-1}
.about-hero-inner{min-height:clamp(410px,32vw,475px);display:grid;grid-template-columns:52% 48%;align-items:center;position:relative}
.about-hero-copy{position:relative;z-index:2;padding:14px 0 18px}
.about-feya .about-tagline{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:400;font-size:clamp(29px,3.6vw,50px);color:var(--gold-warm);letter-spacing:-.025em;line-height:1.1;margin:7px 0 17px}
.about-feya .about-lead{max-width:530px;font-size:clamp(14px,1.16vw,17px)}
.about-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}
.about-action{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:39px;border:1px solid #d4b26a80;border-radius:28px;padding:8px 18px;font-size:10px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;background:#0d0b0a45;color:#f4e9d8;transition:box-shadow .25s,border-color .25s,background .25s;text-decoration:none}
.about-action:hover,.about-action:focus-visible{border-color:var(--gold-warm);background:#d4b26a12;box-shadow:0 0 18px #d4b26a26}
.about-hero-portrait{height:100%;position:relative;min-width:0;align-self:stretch}
.about-hero-portrait img{position:absolute;right:-20px;bottom:0;width:min(122%,850px);height:auto;max-width:none;object-fit:contain;object-position:center bottom}
.about-content{position:relative;padding-bottom:clamp(24px,2.6vw,42px);display:flex;flex-direction:column;gap:clamp(14px,1.35vw,22px)}
.about-split{display:grid;grid-template-columns:42% 1fr;gap:clamp(20px,3vw,44px);align-items:center;min-width:0}
.about-detail-photo{background-color:#2a2119;background-repeat:no-repeat;overflow:hidden;position:relative;border-radius:12px}
.about-split-photo{aspect-ratio:2.1;border:1px solid #d4b26a26;box-shadow:inset 0 0 45px #09080950}
.about-split-copy{min-width:0}
 .about-split-copy h2{margin-bottom:9px;font-size:clamp(27px,2.8vw,42px)}
.about-icon-row{display:flex;align-items:stretch;gap:0;margin-top:15px}
.about-icon-row>span,.about-icon-row>a{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 11px;color:var(--bone-dim);font-size:12px;line-height:1.4;border-right:1px solid #d4b26a30;min-width:0}
.about-icon-row>span:first-child,.about-icon-row>a:first-child{padding-left:0;justify-content:flex-start}
.about-icon-row>span:last-child,.about-icon-row>a:last-child{padding-right:0;border:0}
.about-icon-row svg{width:26px;height:26px;flex-shrink:0;color:var(--gold-warm);stroke-width:1.25}
.about-icon-row a:hover{color:var(--gold-warm)}
.about-panel{border:1px solid #d4b26a45;border-radius:15px;background:linear-gradient(120deg,#1c1813b3,#111012);box-shadow:0 15px 40px #00000020}
.about-materials{display:grid;grid-template-columns:34% 1fr;align-items:center;gap:clamp(15px,2vw,28px);padding:clamp(16px,1.55vw,24px)}
.about-material-intro{padding-right:clamp(15px,2vw,28px);border-right:1px solid #d4b26a55}
.about-material-intro h2{font-size:clamp(27px,3.05vw,42px);margin-bottom:10px}
.about-samples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,1.7vw,25px);text-align:center;align-items:start}
.about-sample{width:min(100%,116px);aspect-ratio:1;border-radius:50%;margin:0 auto 9px;border:1px solid #d4b26a80;box-shadow:inset 0 0 20px #0002,0 6px 18px #0004}
.about-sample-silver{background-color:#23252a}
.about-sample-black{background-color:#141414}
.about-samples h3,.about-audience-copy h3{font-weight:600;text-transform:uppercase;color:#e7c786;font-size:10px;letter-spacing:.14em;line-height:1.4;margin:0 0 7px}
.about-samples p{font-size:12px;line-height:1.45}
.about-feya .about-help{font-size:12px;line-height:1.5;margin-top:11px}
.about-help a,.about-note-link{color:var(--gold-warm);text-decoration:underline;text-underline-offset:3px}
.about-audience h2,.about-journal h2{margin-bottom:10px}
.about-audience-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin-top:13px}
.about-audience-card{border:1px solid #d4b26a40;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;min-width:0;transition:border-color .25s,box-shadow .25s}
.about-audience-card:hover,.about-audience-card:focus-visible{border-color:#d4b26a9c;box-shadow:0 6px 23px #d4b26a20}
 .about-audience-image{position:relative;aspect-ratio:1.26;overflow:hidden}
.about-audience-image img{object-fit:cover;object-position:50% 6%;transition:transform .35s ease}
.about-audience-card:hover img{transform:scale(1.035)}
.about-audience-image:after{content:'';position:absolute;inset:0;background:linear-gradient(to bottom,transparent 58%,#100e0d 100%);pointer-events:none}
.about-audience-copy{flex:1;padding:3px 11px 11px;text-align:center;background:linear-gradient(#100e0d,#171411)}
.about-audience-copy svg{display:block;color:var(--gold-warm);margin:0 auto 5px;stroke-width:1.3}
.about-audience-copy h3{color:#f7f3ec;font-size:10px;letter-spacing:.1em}
.about-audience-copy p{font-size:12px;line-height:1.4}
 .about-journal{padding-top:2px}
.about-journal-heading{display:flex;align-items:end;justify-content:space-between;gap:14px;margin-bottom:12px}
.about-journal-heading .about-action{flex-shrink:0;margin-bottom:6px}
.about-journal-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;align-items:start}
.about-note-image{aspect-ratio:1.9;margin-bottom:9px;border:1px solid #d4b26a26}
.about-note{min-width:0}
.about-note .about-kicker{margin:0 0 5px;font-size:9px}
.about-note h3{font-size:clamp(17px,1.5vw,23px)}
.about-note summary{list-style:none;cursor:pointer;display:flex;align-items:start;gap:8px;justify-content:space-between}
.about-note summary::-webkit-details-marker{display:none}
.about-note summary svg{flex-shrink:0;color:var(--gold-warm);margin-top:3px}
.about-note details[open] summary svg{transform:rotate(180deg)}
.about-note details p{font-size:13px;margin:12px 0}
.about-note .about-note-intro{font-size:12px;margin-top:7px;line-height:1.45}
.about-note-link{display:inline-flex;align-items:center;gap:5px;font-size:12px}
.about-feya a:focus-visible,.about-note summary:focus-visible{outline:2px solid #e6c886;outline-offset:3px}
@media(max-width:1100px){.about-audience-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.about-audience-image{aspect-ratio:1.6}.about-icon-row>span,.about-icon-row>a{font-size:11px;gap:6px;padding:0 8px}.about-icon-row svg{width:22px;height:22px}}
@media(max-width:760px){.about-hero{padding-top:92px}.about-hero-inner{display:flex;flex-direction:column;align-items:stretch;min-height:0}.about-hero-copy{padding:16px 0 0}.about-feya h1{font-size:clamp(43px,9vw,66px)}.about-feya .about-tagline{margin:5px 0 15px}.about-hero-portrait{height:auto;aspect-ratio:646/346;margin-top:8px}.about-hero-portrait img{right:0;bottom:0;width:100%;height:auto;max-width:100%}.about-content{gap:18px}.about-split{grid-template-columns:1fr;gap:12px}.about-split-photo{aspect-ratio:1.9}.about-materials{grid-template-columns:1fr;gap:16px;padding:17px}.about-material-intro{padding:0 0 14px;border-right:0;border-bottom:1px solid #d4b26a45}.about-samples{gap:10px}.about-samples p{font-size:11px}.about-samples h3{font-size:9px;letter-spacing:.07em}.about-journal-heading{align-items:flex-start;flex-wrap:wrap}.about-journal-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}.about-action{font-size:10px;letter-spacing:.09em;padding:8px 13px;min-height:42px}}
@media(max-width:480px){.about-audience-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.about-audience-image{aspect-ratio:1.13}.about-icon-row>span,.about-icon-row>a{flex-wrap:wrap;justify-content:center;text-align:center}.about-icon-row>span:first-child,.about-icon-row>a:first-child{justify-content:center}.about-icon-row svg{width:21px;height:21px}.about-samples{gap:8px}.about-samples p{font-size:10.5px}.about-hero-portrait{height:auto}.about-journal-heading .about-action{margin:0}}
@media(prefers-reduced-motion:reduce){.about-feya *{transition:none!important}}
`;
