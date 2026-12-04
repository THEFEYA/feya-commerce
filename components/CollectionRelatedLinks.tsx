import Link from 'next/link';

type Props = {
  links: readonly {href: string; anchor: string}[];
  compact?: boolean;
};

export function CollectionRelatedLinks({links, compact}: Props) {
  return <section className="container-feya pb-3 sm:pb-8 lg:pb-10" style={compact ? {paddingBottom: 20} : undefined}>
    <div className="rounded-xl border border-[rgba(216,214,211,.12)] bg-[rgba(255,255,255,.015)] px-4 py-3.5 sm:px-6 sm:py-4 lg:flex lg:items-center lg:gap-8">
      <div className="eyebrow-gold shrink-0">Explore related collections</div>
      <nav aria-label="Related collections" data-testid="collection-related-links" className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-0.5 lg:mt-0">
        {links.map(link => <Link key={link.href} href={link.href} className="group inline-flex min-h-[32px] items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--bone-dim)] transition-colors hover:text-[var(--gold-warm)]">
          <span aria-hidden="true" className="h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--gold)] opacity-70 transition-opacity group-hover:opacity-100"/>
          {link.anchor}
        </Link>)}
      </nav>
    </div>
  </section>;
}
