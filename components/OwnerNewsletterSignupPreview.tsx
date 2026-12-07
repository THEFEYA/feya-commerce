'use client';
import Link from 'next/link';
import {useState} from 'react';
import {Mail,ArrowRight} from 'lucide-react';
import s from './ContactCompact.module.css';

/** Subscriber transport is intentionally not active before a consented CRM exists.
 * Never pretend to save consent, issue a coupon, or send an email.
 */
export function OwnerNewsletterSignupPreview(){
  const [notice,setNotice]=useState(false);
  return <div data-testid="owner-newsletter-panel" className={s.newsletterPanel}>
    <div className={s.newsletterGrid}>
      <div>
        <div className={s.panelHeading}>
          <span className={s.iconFrame}><Mail size={20} strokeWidth={1.5} aria-hidden="true"/></span>
          <div><p className="eyebrow-gold">From the studio</p><h2 id="newsletter-title" className={s.newsletterTitle}>Be first to discover what’s next</h2></div>
        </div>
        <p className={s.supportIntro}>New collections, special offers and creative updates from TheFEYA.</p>
        <p role="status" className={s.muted}>Newsletter subscriptions are coming soon. No email addresses are being collected or stored here yet.</p>
      </div>
      <form aria-disabled="true" className={s.newsletterForm} onSubmit={e=>{e.preventDefault();setNotice(true);}}>
        <label htmlFor="feya-newsletter-email" className={s.label}>Your email address</label>
        <div className={s.newsletterInputs}>
          <input id="feya-newsletter-email" type="email" disabled placeholder="you@example.com" className={s.field}/>
          <button type="submit" disabled className={s.outlineButton}>Coming soon <ArrowRight size={14} aria-hidden="true"/></button>
        </div>
        <label className={s.consent}><input disabled type="checkbox"/>
          <span>I agree to receive TheFEYA emails and can unsubscribe at any time. <Link href="/privacy">Privacy Policy</Link>.</span>
        </label>
        {notice&&<p role="status" className={s.muted}>Email subscriptions are being prepared. Nothing has been stored or sent yet.</p>}
      </form>
    </div>
  </div>;
}
