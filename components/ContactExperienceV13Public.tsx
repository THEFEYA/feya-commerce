import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,Mail,MessageCircle,Phone,MapPinned,Send,HeartHandshake} from 'lucide-react';
import {SocialProfileLinks} from '@/components/SocialProfileLinks';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {CopySupportEmailButton} from '@/components/CopySupportEmailButton';
import {OwnerLocationMapPreview} from '@/components/OwnerLocationMapPreview';
import {OwnerContactFormPreview} from '@/components/OwnerContactFormPreview';
import {STUDIO_EMAIL} from '@/lib/studioEnquiry';
import {OwnerNewsletterSignupPreview} from '@/components/OwnerNewsletterSignupPreview';
import s from './ContactCompact.module.css';

const supportPhone='+380636556288';

export function ContactExperienceV13Public(){
  return <main data-testid="owner-contact-preview" className={`visual-commerce-shell relative min-h-screen ${s.page}`}>
    <Header/>
    <section className={`container-feya ${s.intro}`}>
      <p className="eyebrow-gold">TheFEYA · Get in touch</p>
      <h1>Contact</h1>
      <p>Questions about a design, your size or your order? We would love to hear from you.</p>
    </section>

    <section className={`container-feya ${s.supportSection}`} aria-label="Contact TheFEYA">
      <div className={s.supportGrid}>
        <article className={`${s.panel} ${s.supportPanel}`}>
          <div className={s.panelHeading}>
            <span className={s.iconFrame}><HeartHandshake size={22} strokeWidth={1.5} aria-hidden="true"/></span>
            <div><p className="eyebrow-gold">TheFEYA support</p><h2>We are here to help</h2></div>
          </div>
          <p className={s.supportIntro}>Let’s find the right design, fit or answer for your order.</p>
          <div className={s.channels}>
            <div className={s.channel}>
              <p className={s.channelLabel}><Mail size={15} aria-hidden="true"/> Email the studio</p>
              <div className={s.channelValue}>
                <a href={`mailto:${STUDIO_EMAIL}`}>{STUDIO_EMAIL}</a>
                <CopySupportEmailButton email={STUDIO_EMAIL}/>
              </div>
            </div>
            <div className={s.channel}>
              <p className={s.channelLabel}><Phone size={15} aria-hidden="true"/> Phone & messaging</p>
              <div className={s.channelValue}>
                <a href={`tel:${supportPhone}`}>+380 63 655 62 88</a>
                <CopySupportEmailButton email={supportPhone} label="phone number"/>
              </div>
            </div>
          </div>
          <div className={s.contactActions}>
            <a href="https://wa.me/380636556288" target="_blank" rel="noopener noreferrer" className={s.outlineButton}>
              <MessageCircle size={16} aria-hidden="true"/> WhatsApp <ArrowUpRight size={13} aria-hidden="true"/>
            </a>
            <div className={s.social} aria-label="Contact and social media">
              <span>Follow TheFEYA</span>
              <SocialProfileLinks compact/>
            </div>
          </div>
          <Link href="/about" className={s.atelier}>
            <Image src="/editorial/about/showroom.webp" alt="TheFEYA showroom rails with gold and silver costumes" fill sizes="(max-width: 700px) 90vw, (max-width: 1023px) 85vw, 600px" loading="lazy"/>
            <span className={s.atelierShade}/>
            <span className={s.atelierCopy}><span className="eyebrow-gold">Behind the designs</span><strong>Inside the atelier</strong><span>About TheFEYA <ArrowUpRight size={13} aria-hidden="true"/></span></span>
          </Link>
        </article>

        <article id="order-help" className={`${s.panel} ${s.messagePanel}`} aria-labelledby="contact-message-heading">
          <div className={s.panelHeading}>
            <span className={s.iconFrame}><Send size={22} strokeWidth={1.5} aria-hidden="true"/></span>
            <div><p className="eyebrow-gold">Your message</p><h2 id="contact-message-heading">Ask us a question</h2></div>
          </div>
          <OwnerContactFormPreview/>
        </article>
      </div>
    </section>

    <section className={`container-feya ${s.locationsSection}`} aria-label="Where we work">
      <div className={s.sectionHeading}>
        <h2>Explore our locations</h2>
      </div>
      <div className={s.locationsGrid}>
        <article className={`${s.location} ${s.kyiv}`}>
          <div className={s.locationCopy}>
            <p className={s.channelLabel}><MapPinned size={17} aria-hidden="true"/> Ukraine · showroom reference</p>
            <h3>Feya Portupeya</h3>
            <p className={s.address}>19 Kharkivske Highway, Kyiv, Ukraine</p>
            <p className={s.muted}>Please contact TheFEYA before planning a visit. The current public listing and visiting hours still require confirmation.</p>
          </div>
          <OwnerLocationMapPreview location="kyiv" compact/>
        </article>
        <article className={`${s.location} ${s.us}`}>
          <div className={s.locationCopy}>
            <p className={s.channelLabel}><MapPinned size={17} aria-hidden="true"/> United States · partner warehouse</p>
            <h3>US fulfillment partner</h3>
            <p className={s.address}>635 Somers Ave, Feasterville-Trevose, PA 19053, USA</p>
            <p className={s.muted}>Partner fulfillment address, not a TheFEYA showroom. Any US-based dispatch depends on exact verified product availability.</p>
          </div>
          <OwnerLocationMapPreview location="us-warehouse" compact/>
        </article>
      </div>
    </section>

    <section className={`container-feya ${s.newsletterSection}`} aria-labelledby="newsletter-title">
      <OwnerNewsletterSignupPreview/>
    </section>
    <Footer/>
  </main>;
}
