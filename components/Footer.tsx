import Link from 'next/link';
import {AboutNavigationLink} from './AboutNavigationLink';
import {isArchivedCollectionPath} from '@/config/collectionArchive';
import {SocialProfileLinks} from '@/components/SocialProfileLinks';
import { Mail } from 'lucide-react';
import { FeyaMark } from '@/components/FeyaMark';

const FOOTER_COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['Shop all', '/shop'],
      ['All Collections', '/collections'],
      ['Bodysuits', '/collections/bodysuits'],
      ['Shoulders', '/collections/shoulder-armor'],
      ['Masks', '/collections/costume-masks'],
      ['Headpieces', '/collections/costume-headpieces'],
      ['Belts', '/collections/costume-belts'],
    ],
  },
  {
    title: 'Events & performance',
    links: [
      ['Festival', '/collections/festival-outfits'],
      ['Rave', '/collections/rave-outfits'],
      ['Burning Man', '/collections/burning-man-outfits'],
      ['Stage & Fashion', '/collections/performance-costumes'],
      ['Carnival & Mardi Gras', '/collections/carnival-costumes'],
      ['Cosplay', '/collections/cosplay-costumes'],
    ],
  },
  {
    title: 'Help & studio',
    links: [
      ['Measurements & sizing', '/size-guide'],
      ['Shipping & payment', '/shipping'],
      ['Care & storage', '/care'],
      ['Returns & exchanges', '/returns'],
      ['About TheFEYA', '/about'],
      ['Contact', '/contact'],
      ['Saved pieces', '/account'],
    ],
  },
];

export function Footer() {
  return (
    <footer id="site-footer" className="relative border-t border-[rgba(216,214,211,0.12)] bg-[rgba(7,7,10,0.72)] overflow-hidden">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_10%_0%,rgba(212,178,106,0.12),transparent_32%),radial-gradient(circle_at_90%_70%,rgba(216,214,211,0.10),transparent_35%)]" />
      <div className="container-feya relative z-10 py-5 sm:py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-10">
        <div className="lg:col-span-4">
          <Link href="/" aria-label="FEYA home" className="inline-flex">
            <FeyaMark variant="chrome" width={96} />
          </Link>
          <p className="editorial-italic mt-2 sm:mt-4 max-w-sm text-[17px] leading-relaxed text-[var(--bone-dim)]">
            Handmade stage, festival and performance pieces in mirror acrylic and vegan leather, with product-specific materials shown on each design.
          </p>
          <div className="mt-3 sm:mt-5 flex flex-wrap items-center gap-4">
            <Link
              href="mailto:manager.feya@gmail.com"
              aria-label="Email"
              className="w-11 h-11 rounded-full border border-[rgba(216,214,211,0.18)] flex items-center justify-center text-[var(--bone-dim)] hover:text-white hover:border-[rgba(216,214,211,0.45)] transition-all"
            >
              <Mail size={17} strokeWidth={1.4} />
            </Link>
            <SocialProfileLinks compact/>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-[minmax(0,1fr)_minmax(9rem,1fr)] gap-x-4 gap-y-3 sm:grid-cols-3 sm:gap-10">
          {FOOTER_COLUMNS.map((column, index) => (
            <div key={column.title} className={index === 2 ? "col-span-2 min-w-0 sm:col-span-1" : "min-w-0"}>
              <h2 className={`eyebrow-gold footer-column-title mb-1 leading-snug sm:mb-4 ${index < 2 ? 'min-h-[2.8em] sm:min-h-0' : ''}`}>{column.title}</h2>
              <div className={index === 2 ? "grid grid-cols-[minmax(0,1fr)_minmax(9rem,1fr)] gap-x-4 max-sm:!gap-y-0 sm:block sm:space-y-3" : "sm:space-y-3"}>
                {column.links.filter(([,href])=>!isArchivedCollectionPath(href)).map(([label, href]) => {
                  const NavLink = href === '/about' ? AboutNavigationLink : Link;
                  return <NavLink key={label} href={href} className="flex min-h-[30px] items-center py-0.5 text-[14px] leading-snug sm:block sm:min-h-0 sm:py-0 sm:text-[15px] text-[var(--bone-dim)] hover:text-white transition-colors">
                    {label}
                  </NavLink>;
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 border-t border-[rgba(216,214,211,0.10)] bg-[rgba(7,7,10,0.65)]">
        <div className="container-feya py-2.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-[10px] tracking-[0.34em] uppercase text-[rgba(200,194,181,0.58)]">
          <span>© TheFEYA Atelier · Made to order</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
