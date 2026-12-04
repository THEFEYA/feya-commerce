import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {DIRECTORY_BY_PATH} from '@/config/collectionDirectoryEdits';
import {RELATED_COLLECTION_FEATURES} from '@/config/collectionDiscoveryPaths';

type Props = {
  links: readonly {href: string; anchor: string}[];
  collectionPath?: string;
  compact?: boolean;
};

export function CollectionRelatedLinks({links, collectionPath, compact}: Props) {
  const featured = (RELATED_COLLECTION_FEATURES[collectionPath || ''] || []).flatMap(href => DIRECTORY_BY_PATH.get(href) || []);
  const remaining = links.filter(link => !featured.some(card => card.href === link.href));
  return <section className="container-feya pb-3 sm:pb-8 lg:pb-10" style={compact ? {paddingBottom: 20} : undefined}>
    <div className={`rounded-xl border border-[rgba(216,214,211,.12)] bg-[rgba(255,255,255,.015)] px-4 py-3.5 sm:px-6 sm:py-4 ${featured.length ? '' : 'lg:flex lg:items-center lg:gap-8'}`}>
      <div className="eyebrow-gold shrink-0">Explore related collections</div>
      <nav aria-label="Related collections" data-testid="collection-related-links" className={featured.length ? 'mt-3' : 'mt-2 lg:mt-0'}>
        {featured.length > 0 && <div className="mb-3 grid max-w-3xl gap-2 sm:grid-cols-2">
          {featured.map(card => <Link key={card.href} href={card.href} prefetch={false} data-related-collection={card.slug}
            className="group flex min-h-16 overflow-hidden rounded-lg border border-[#776244] bg-[#191614] text-[#f6e8d4] transition-colors hover:border-[#d6b17c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6b17c]">
            <span className="relative block w-20 shrink-0 bg-[#31281f]">
              <Image src={card.hero} alt="" fill sizes="80px" style={{objectFit:'cover',objectPosition:card.position}}/>
            </span>
            <span className="flex flex-1 items-center justify-between gap-2 px-4 text-[1.05rem]">
              {card.label} <ArrowUpRight size={15} aria-hidden="true" className="shrink-0 text-[var(--gold-warm)]"/>
            </span>
          </Link>)}
        </div>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-0.5">
          {remaining.map(link => <Link key={link.href} href={link.href} className="group inline-flex min-h-[32px] items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--bone-dim)] transition-colors hover:text-[var(--gold-warm)]">
            <span aria-hidden="true" className="h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--gold)] opacity-70 transition-opacity group-hover:opacity-100"/>
            {link.anchor}
          </Link>)}
        </div>
      </nav>
    </div>
  </section>;
}
